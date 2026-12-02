-- Paneli mpya ya kiongozi: kila idara ijitegemee.
--
-- Malengo:
--  * Kiongozi anaona maombi ya wanafunzi wa idara yake pekee (huduma + changamoto).
--  * Kiongozi hujibu ombi kwa ujumbe, barua au fomu; jibu huonekana kwenye
--    ukurasa wa ufuatiliaji (/fuatilia -> /matokeo) wa mwanafunzi.
--  * Kiongozi hutuma barua kwa mwanafunzi kwa kuchagua ombi lake.
--  * Historia ya hatua inaonekana kwa kiongozi wa idara husika.
--
-- Faili hii ni idempotent: inaweza kuendeshwa mara nyingi bila kosa.

-- ===== 1) Nani anaweza kusimamia ombi? =====
-- Admin: kila ombi. Kiongozi: maombi ya idara yake pekee.
CREATE OR REPLACE FUNCTION public.can_manage_request(p_kind text, p_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dep uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN CASE p_kind
      WHEN 'changamoto' THEN EXISTS (SELECT 1 FROM public.challenges WHERE id = p_id)
      WHEN 'idara' THEN EXISTS (SELECT 1 FROM public.department_submissions WHERE id = p_id)
      WHEN 'mikopo' THEN EXISTS (SELECT 1 FROM public.loan_requests WHERE id = p_id)
      WHEN 'misiba' THEN EXISTS (SELECT 1 FROM public.deaths WHERE id = p_id)
      ELSE false
    END;
  END IF;

  IF p_kind = 'changamoto' THEN
    SELECT department_id INTO dep FROM public.challenges WHERE id = p_id;
  ELSIF p_kind = 'idara' THEN
    SELECT department_id INTO dep FROM public.department_submissions WHERE id = p_id;
  ELSE
    RETURN false;
  END IF;

  RETURN dep IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'leader'
      AND ur.department_id = dep
  );
END;
$$;

REVOKE ALL ON FUNCTION public.can_manage_request(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_request(text, uuid) TO authenticated;

-- ===== 2) Maombi ya idara: RLS ya idara pekee =====
DROP POLICY IF EXISTS "Admins view challenges" ON public.challenges;
CREATE POLICY "Admins view challenges"
ON public.challenges FOR SELECT TO authenticated
USING (public.can_manage_request('changamoto', id));

DROP POLICY IF EXISTS "Admins update challenges" ON public.challenges;
CREATE POLICY "Admins update challenges"
ON public.challenges FOR UPDATE TO authenticated
USING (public.can_manage_request('changamoto', id))
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'leader'
      AND ur.department_id = challenges.department_id
  )
);

DROP POLICY IF EXISTS "Admins and leaders view" ON public.department_submissions;
CREATE POLICY "Admins and leaders view"
ON public.department_submissions FOR SELECT TO authenticated
USING (public.can_manage_request('idara', id));

DROP POLICY IF EXISTS "Admins and leaders update" ON public.department_submissions;
CREATE POLICY "Admins and leaders update"
ON public.department_submissions FOR UPDATE TO authenticated
USING (public.can_manage_request('idara', id))
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'leader'
      AND ur.department_id = department_submissions.department_id
  )
);

-- ===== 3) Majibu, barua na fomu kwa ombi =====
CREATE TABLE IF NOT EXISTS public.request_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('changamoto', 'idara', 'mikopo', 'misiba')),
  author_id uuid NOT NULL DEFAULT auth.uid(),
  reply_type text NOT NULL DEFAULT 'message' CHECK (reply_type IN ('message', 'letter', 'form')),
  subject text NOT NULL,
  body text NOT NULL,
  attachment_path text,
  attachment_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_request_replies_request
  ON public.request_replies (kind, request_id, created_at);

GRANT SELECT, INSERT ON public.request_replies TO authenticated;
GRANT ALL ON public.request_replies TO service_role;
ALTER TABLE public.request_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Department reply read" ON public.request_replies;
CREATE POLICY "Department reply read"
ON public.request_replies FOR SELECT TO authenticated
USING (public.can_manage_request(kind, request_id));

DROP POLICY IF EXISTS "Department reply send" ON public.request_replies;
CREATE POLICY "Department reply send"
ON public.request_replies FOR INSERT TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND public.can_manage_request(kind, request_id)
  AND (
    attachment_path IS NULL
    OR attachment_path LIKE auth.uid()::text || '/' || kind || '/' || request_id::text || '/%'
  )
);

-- ===== 4) Hifadhi ya nyaraka za majibu =====
INSERT INTO storage.buckets (id, name, public)
VALUES ('request-replies', 'request-replies', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Reply attachment upload" ON storage.objects;
CREATE POLICY "Reply attachment upload"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'request-replies'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_request(
    (storage.foldername(name))[2],
    ((storage.foldername(name))[3])::uuid
  )
);

DROP POLICY IF EXISTS "Reply attachment read" ON storage.objects;
CREATE POLICY "Reply attachment read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'request-replies'
  AND public.can_manage_request(
    (storage.foldername(name))[2],
    ((storage.foldername(name))[3])::uuid
  )
);

DROP POLICY IF EXISTS "Reply attachment cleanup" ON storage.objects;
CREATE POLICY "Reply attachment cleanup"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'request-replies'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_request(
    (storage.foldername(name))[2],
    ((storage.foldername(name))[3])::uuid
  )
);

-- ===== 5) Historia ya hatua: kiongozi wa idara husoma historia yake =====
CREATE OR REPLACE FUNCTION public.can_read_request_history(_kind text, _request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dep uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN true;
  END IF;

  IF _kind = 'changamoto' THEN
    SELECT department_id INTO dep FROM public.challenges WHERE id = _request_id;
  ELSIF _kind = 'idara' THEN
    SELECT department_id INTO dep FROM public.department_submissions WHERE id = _request_id;
  ELSE
    RETURN false;
  END IF;

  RETURN dep IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'leader'
      AND ur.department_id = dep
  );
END;
$$;

REVOKE ALL ON FUNCTION public.can_read_request_history(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_request_history(text, uuid) TO authenticated;

DO $$
BEGIN
  IF to_regclass('public.request_stage_history') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Ministry reads own stage history" ON public.request_stage_history;
    CREATE POLICY "Ministry reads own stage history"
    ON public.request_stage_history FOR SELECT TO authenticated
    USING (
      public.has_role(auth.uid(), 'admin')
      OR actor_id = auth.uid()
      OR public.can_read_request_history(kind, request_id)
      OR (
        actor_department_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = auth.uid()
            AND ur.role = 'leader'
            AND ur.department_id = actor_department_id
        )
      )
    );
  END IF;
END;
$$;

-- ===== 6) Ufuatiliaji wa mwanafunzi: kiongozi anaona idara yake pekee =====
CREATE OR REPLACE FUNCTION public.student_overview(_registration_number text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  reg text := upper(trim(_registration_number));
  result jsonb;
  is_admin boolean := public.has_role(auth.uid(), 'admin');
  my_dept uuid;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'leader') OR is_admin) THEN
    RAISE EXCEPTION 'Ufuatiliaji wa wanafunzi ni kazi ya viongozi.'
      USING ERRCODE = '42501';
  END IF;

  IF reg IS NULL OR length(reg) < 3 THEN
    RETURN NULL;
  END IF;

  SELECT ur.department_id INTO my_dept
  FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.role = 'leader'
  LIMIT 1;

  SELECT jsonb_build_object(
    'student', (
      SELECT to_jsonb(s) FROM public.students s
      WHERE upper(s.registration_number) = reg
      LIMIT 1
    ),
    'requests', COALESCE((
      SELECT jsonb_agg(entry ORDER BY entry->>'created_at' DESC)
      FROM (
        SELECT jsonb_build_object(
          'kind', 'idara',
          'id', r.id,
          'title', COALESCE(r.category, 'Huduma ya idara'),
          'status', COALESCE(r.status, 'pending'),
          'description', r.description,
          'created_at', r.created_at,
          'department_id', r.department_id
        ) AS entry
        FROM public.department_submissions r
        WHERE upper(r.registration_number) = reg
          AND (is_admin OR (my_dept IS NOT NULL AND r.department_id = my_dept))

        UNION ALL

        SELECT jsonb_build_object(
          'kind', 'changamoto',
          'id', r.id,
          'title', COALESCE(r.challenge_type, 'Changamoto'),
          'status', COALESCE(r.status, 'pending'),
          'description', r.description,
          'created_at', r.created_at,
          'department_id', r.department_id
        )
        FROM public.challenges r
        WHERE upper(r.registration_number) = reg
          AND (is_admin OR (my_dept IS NOT NULL AND r.department_id = my_dept))

        UNION ALL

        SELECT jsonb_build_object(
          'kind', 'mikopo',
          'id', r.id,
          'title', COALESCE(r.problem_type, 'Ombi la mkopo'),
          'status', COALESCE(r.status, 'pending'),
          'description', r.problem_description,
          'created_at', r.created_at,
          'department_id', NULL
        )
        FROM public.loan_requests r
        WHERE upper(r.registration_number) = reg
          AND is_admin
      ) all_requests
    ), '[]'::jsonb),
    'history', COALESCE((
      SELECT jsonb_agg(to_jsonb(h) ORDER BY h.created_at)
      FROM public.request_stage_history h
      WHERE h.request_id IN (
        SELECT r.id FROM public.department_submissions r
        WHERE upper(r.registration_number) = reg
          AND (is_admin OR (my_dept IS NOT NULL AND r.department_id = my_dept))
        UNION ALL
        SELECT r.id FROM public.challenges r
        WHERE upper(r.registration_number) = reg
          AND (is_admin OR (my_dept IS NOT NULL AND r.department_id = my_dept))
        UNION ALL
        SELECT r.id FROM public.loan_requests r
        WHERE upper(r.registration_number) = reg
          AND is_admin
      )
    ), '[]'::jsonb),
    'approvals', COALESCE((
      SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC)
      FROM public.request_approvals a
      WHERE upper(COALESCE(a.registration_number, '')) = reg
        AND (is_admin OR (my_dept IS NOT NULL AND a.submitted_department_id = my_dept))
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.student_overview(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_overview(text) TO authenticated;

-- ===== 7) Ufuatiliaji: majibu ya idara huonekana kwa mwanafunzi =====
CREATE OR REPLACE FUNCTION public.track_request_replies(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  matches jsonb;
BEGIN
  matches := public.track_lookup(p_query);
  RETURN COALESCE((
    SELECT jsonb_agg(to_jsonb(r) - 'author_id' ORDER BY r.created_at)
    FROM public.request_replies r
    WHERE EXISTS (
      SELECT 1
      FROM jsonb_each(matches) g
      CROSS JOIN LATERAL jsonb_array_elements(g.value) item
      WHERE g.key = r.kind
        AND item ->> 'id' = r.request_id::text
    )
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.track_request_replies(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_request_replies(text) TO anon, authenticated, service_role;

COMMENT ON TABLE public.request_replies IS
  'Majibu ya viongozi kwa maombi: ujumbe, barua au fomu. Huonekana kwenye ufuatiliaji wa mwanafunzi.';
COMMENT ON FUNCTION public.can_manage_request(text, uuid) IS
  'Je, mtumiaji anaweza kusimamia ombi hili? Admin: yote; kiongozi: idara yake pekee.';
COMMENT ON FUNCTION public.can_read_request_history(text, uuid) IS
  'Je, mtumiaji anaweza kusoma historia ya hatua za ombi hili?';
