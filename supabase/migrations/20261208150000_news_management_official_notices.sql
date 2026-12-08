-- Management Mkuu: Wizara ya Habari na Mawasiliano.
--
-- * Wizara ya Habari ndiyo management kuu: hupitisha maombi ya viongozi,
--   huchapisha matangazo ya wizara nyingine, na hurekebisha kazi zao.
-- * Matangazo rasmi yanapata reference number, subject (YAH), na wizara
--   iliyoomba ili tangazo liweze kuchapishwa kama barua rasmi.
--
-- Faili hii ni idempotent.

-- ===== 1) Safu za tangazo rasmi =====
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS reference_no text,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS requesting_department_id uuid
    REFERENCES public.departments(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_announcements_reference_no
  ON public.announcements (reference_no)
  WHERE reference_no IS NOT NULL;

COMMENT ON COLUMN public.announcements.reference_no IS
  'Namba ya kumbukumbu ya tangazo rasmi, mf. MUMSO/WH/2026/001.';
COMMENT ON COLUMN public.announcements.subject IS
  'Kichwa cha habari cha barua rasmi (YAH).';
COMMENT ON COLUMN public.announcements.requesting_department_id IS
  'Wizara iliyoomba au kutoa tangazo rasmi.';

-- ===== 2) Management Mkuu = admin au Wizara ya Habari =====
CREATE OR REPLACE FUNCTION public.is_management(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin')
      OR public.is_news_ministry(_user_id);
$$;

REVOKE ALL ON FUNCTION public.is_management(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_management(uuid) TO authenticated;

-- ===== 3) Maombi ya viongozi: management inaweza kuona na kuamua =====
DROP POLICY IF EXISTS "Admins view applications" ON public.leader_applications;
DROP POLICY IF EXISTS "Management view applications" ON public.leader_applications;
CREATE POLICY "Management view applications"
ON public.leader_applications FOR SELECT TO authenticated
USING (public.is_management(auth.uid()));

DROP POLICY IF EXISTS "Admins update applications" ON public.leader_applications;
DROP POLICY IF EXISTS "Management update applications" ON public.leader_applications;
CREATE POLICY "Management update applications"
ON public.leader_applications FOR UPDATE TO authenticated
USING (public.is_management(auth.uid()))
WITH CHECK (public.is_management(auth.uid()));

DROP POLICY IF EXISTS "Admins delete applications" ON public.leader_applications;
DROP POLICY IF EXISTS "Management delete applications" ON public.leader_applications;
CREATE POLICY "Management delete applications"
ON public.leader_applications FOR DELETE TO authenticated
USING (public.is_management(auth.uid()));

-- ===== 4) Viongozi: management inaweza kuhariri kazi/wasifu =====
DROP POLICY IF EXISTS "Management updates leaders" ON public.leaders;
CREATE POLICY "Management updates leaders"
ON public.leaders FOR UPDATE TO authenticated
USING (public.is_management(auth.uid()))
WITH CHECK (public.is_management(auth.uid()));

DROP POLICY IF EXISTS "Management inserts leaders" ON public.leaders;
CREATE POLICY "Management inserts leaders"
ON public.leaders FOR INSERT TO authenticated
WITH CHECK (public.is_management(auth.uid()));

-- ===== 5) Matangazo: management inaweza kuona yote =====
DROP POLICY IF EXISTS "Management views announcements" ON public.announcements;
CREATE POLICY "Management views announcements"
ON public.announcements FOR SELECT TO authenticated
USING (public.is_management(auth.uid()));

COMMENT ON FUNCTION public.is_management(uuid) IS
  'Admin au kiongozi wa Wizara ya Habari na Mawasiliano (Management Mkuu).';
