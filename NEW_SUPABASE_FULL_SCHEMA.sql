-- ============================================================
-- FRIENDSHIP-HUB: schema kamili kwa Supabase project mpya
-- Imetengenezwa kutoka migrations zote za repo, kwa mpangilio.
-- Inajumuisha: base schema, students, tracking, leaders, ministry,
-- stationery, na department leader workspace.
-- Endesha kwa mkupuo mmoja kwenye SQL Editor au Management API.
-- ============================================================

BEGIN;

-- Storage buckets zinazotumiwa na app
INSERT INTO storage.buckets (id, name, public) VALUES
  ('hero-images', 'hero-images', true),
  ('site-assets', 'site-assets', true),
  ('submissions', 'submissions', false),
  ('request-replies', 'request-replies', false)
ON CONFLICT (id) DO NOTHING;

-- ===== supabase/migrations/20260908091605_347ba388-a0d8-4ad9-bc52-cf20c6d1f7ce.sql =====
-- Roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'leader', 'student');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  course TEXT NOT NULL,
  phone TEXT NOT NULL,
  challenge_type TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.challenges TO authenticated;
GRANT INSERT ON public.challenges TO anon;
GRANT ALL ON public.challenges TO service_role;

CREATE TABLE public.loan_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  form_four_index TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  course TEXT NOT NULL,
  year_of_study TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  problem_type TEXT NOT NULL,
  problem_description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loan_requests TO authenticated;
GRANT INSERT ON public.loan_requests TO anon;
GRANT ALL ON public.loan_requests TO service_role;

CREATE TABLE public.deaths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deceased_name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  student_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  death_date DATE NOT NULL,
  location TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.deaths TO authenticated;
GRANT SELECT, INSERT ON public.deaths TO anon;
GRANT ALL ON public.deaths TO service_role;

CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT SELECT ON public.announcements TO anon;
GRANT ALL ON public.announcements TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deaths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can submit challenges" ON public.challenges FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins view challenges" ON public.challenges FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins update challenges" ON public.challenges FOR UPDATE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins delete challenges" ON public.challenges FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can submit loans" ON public.loan_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins view loans" ON public.loan_requests FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins update loans" ON public.loan_requests FOR UPDATE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins delete loans" ON public.loan_requests FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can submit deaths" ON public.deaths FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view deaths" ON public.deaths FOR SELECT USING (true);
CREATE POLICY "Admins update deaths" ON public.deaths FOR UPDATE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins delete deaths" ON public.deaths FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone views announcements" ON public.announcements FOR SELECT USING (published = true);
CREATE POLICY "Admins view all announcements" ON public.announcements FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins create announcements" ON public.announcements FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins update announcements" ON public.announcements FOR UPDATE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'leader'));
CREATE POLICY "Admins delete announcements" ON public.announcements FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'phone');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.hero_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hero_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hero_images TO authenticated;
GRANT ALL ON public.hero_images TO service_role;
ALTER TABLE public.hero_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone views hero images" ON public.hero_images FOR SELECT USING (true);
CREATE POLICY "Admins manage hero images" ON public.hero_images FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role));

CREATE POLICY "Public read hero-images" ON storage.objects FOR SELECT USING (bucket_id = 'hero-images');
CREATE POLICY "Admins upload hero-images" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'hero-images' AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role)));
CREATE POLICY "Admins update hero-images" ON storage.objects FOR UPDATE
  USING (bucket_id = 'hero-images' AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role)));
CREATE POLICY "Admins delete hero-images" ON storage.objects FOR DELETE
  USING (bucket_id = 'hero-images' AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role)));

CREATE OR REPLACE FUNCTION public.promote_first_user_to_admin()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_promote_first
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.promote_first_user_to_admin();

CREATE TABLE public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  logo_url text,
  phone text,
  email text,
  address text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads site settings" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage site settings" ON public.site_settings FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role));
INSERT INTO public.site_settings (phone, email, address)
  VALUES ('+255 700 000 000', 'mumso@chuo.ac.tz', 'Ofisi ya MUMSO, Chuo');

CREATE TABLE public.service_status (
  key text PRIMARY KEY,
  label text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.service_status TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_status TO authenticated;
GRANT ALL ON public.service_status TO service_role;
ALTER TABLE public.service_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads service status" ON public.service_status FOR SELECT USING (true);
CREATE POLICY "Admins manage service status" ON public.service_status FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role));
INSERT INTO public.service_status (key,label) VALUES
  ('huduma','Huduma za Wanafunzi'),
  ('mikopo','Huduma ya Mikopo'),
  ('misiba','Taarifa za Misiba'),
  ('matangazo','Matangazo');

CREATE TABLE public.form_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_key text NOT NULL,
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.form_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.form_categories TO authenticated;
GRANT ALL ON public.form_categories TO service_role;
ALTER TABLE public.form_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads categories" ON public.form_categories FOR SELECT USING (true);
CREATE POLICY "Admins manage categories" ON public.form_categories FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role));
INSERT INTO public.form_categories (service_key,label,sort_order) VALUES
  ('huduma','Kitaaluma',1),('huduma','Kifedha',2),('huduma','Afya',3),('huduma','Ushauri',4),('huduma','Nyingine',5),
  ('mikopo','Disbursement Problem',1),('mikopo','Allocation Problem',2),('mikopo','Appealed Loan Issue',3),('mikopo','No Loan Received',4),('mikopo','Other Loan Challenges',5);

CREATE POLICY "Public read site-assets" ON storage.objects FOR SELECT USING (bucket_id='site-assets');
CREATE POLICY "Admins upload site-assets" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id='site-assets' AND has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins update site-assets" ON storage.objects FOR UPDATE
  USING (bucket_id='site-assets' AND has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins delete site-assets" ON storage.objects FOR DELETE
  USING (bucket_id='site-assets' AND has_role(auth.uid(),'admin'::app_role));

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS mum_logo_url text;

CREATE TABLE IF NOT EXISTS public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  leader_name text,
  leader_contact text,
  icon text,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT ON public.departments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read active departments" ON public.departments FOR SELECT
  USING (active = true OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage departments" ON public.departments FOR ALL
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.graduations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text,
  event_date date,
  image_url text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT ON public.graduations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.graduations TO authenticated;
GRANT ALL ON public.graduations TO service_role;
ALTER TABLE public.graduations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read published graduations" ON public.graduations FOR SELECT
  USING (published = true OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage graduations" ON public.graduations FOR ALL
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.departments (name, slug, description, sort_order) VALUES
  ('Idara ya Mkopo na Fedha', 'mkopo-na-fedha', 'Huduma zote za mikopo ya HESLB, disbursement, allocation, na masuala ya kifedha ya wanafunzi.', 1),
  ('Idara ya Taaluma', 'taaluma', 'Changamoto za kitaaluma, mitihani, results, na registration.', 2),
  ('Idara ya Afya na Ustawi', 'afya-na-ustawi', 'Huduma za afya, ushauri, na ustawi wa mwanafunzi.', 3),
  ('Idara ya Mahusiano na Malalamiko', 'mahusiano', 'Malalamiko ya jumla, mahusiano ya wanafunzi na chuo.', 4)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS system_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS maintenance_message TEXT;

CREATE TABLE public.department_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  form_four_index text,
  registration_number text NOT NULL,
  course text,
  year_of_study text,
  phone text NOT NULL,
  category text,
  description text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.department_submissions TO authenticated;
GRANT INSERT ON public.department_submissions TO anon;
GRANT ALL ON public.department_submissions TO service_role;
ALTER TABLE public.department_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit" ON public.department_submissions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins and leaders view" ON public.department_submissions FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'leader'::app_role));
CREATE POLICY "Admins and leaders update" ON public.department_submissions FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'leader'::app_role));
CREATE POLICY "Admins delete" ON public.department_submissions FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.leader_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number text NOT NULL,
  full_name text NOT NULL,
  position text NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  phone text,
  password_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  approved_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leader_applications TO authenticated;
GRANT INSERT ON public.leader_applications TO anon;
GRANT ALL ON public.leader_applications TO service_role;
ALTER TABLE public.leader_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can apply" ON public.leader_applications FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins view applications" ON public.leader_applications FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update applications" ON public.leader_applications FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete applications" ON public.leader_applications FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.form_categories ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL;

CREATE TABLE public.official_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.official_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.official_links TO authenticated;
GRANT ALL ON public.official_links TO service_role;
ALTER TABLE public.official_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read active links" ON public.official_links FOR SELECT USING (active = true);
CREATE POLICY "admin manage links" ON public.official_links FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.official_links (label, url, sort_order) VALUES
  ('MUM Official Website', 'https://mum.ac.tz', 1),
  ('MUM Admission', 'https://mum.ac.tz/admission', 2),
  ('HESLB (Bodi ya Mikopo)', 'https://www.heslb.go.tz', 3),
  ('TCU', 'https://www.tcu.go.tz', 4);

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS theme_primary text,
  ADD COLUMN IF NOT EXISTS theme_accent text;

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS theme_background text;

DROP POLICY IF EXISTS "Leaders manage own department categories" ON public.form_categories;
CREATE POLICY "Leaders manage own department categories"
ON public.form_categories FOR ALL
USING (
  has_role(auth.uid(), 'leader'::app_role)
  AND department_id IN (SELECT department_id FROM public.user_roles WHERE user_id = auth.uid() AND role = 'leader'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'leader'::app_role)
  AND department_id IN (SELECT department_id FROM public.user_roles WHERE user_id = auth.uid() AND role = 'leader'::app_role)
);

ALTER TABLE public.department_submissions
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS attachment_url text,
  ADD COLUMN IF NOT EXISTS attachment_name text;

CREATE POLICY "Anyone can upload submission attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'submissions');

CREATE POLICY "Admins and leaders read submission attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'submissions' AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'leader'::app_role)));

CREATE POLICY "Admins delete submission attachments"
ON storage.objects FOR DELETE
USING (bucket_id = 'submissions' AND public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS president_name text,
  ADD COLUMN IF NOT EXISTS president_title text,
  ADD COLUMN IF NOT EXISTS president_message text,
  ADD COLUMN IF NOT EXISTS president_photo_url text;

CREATE TABLE public.leaders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  full_name text NOT NULL,
  position text NOT NULL,
  short_message text,
  bio text,
  photo_url text,
  phone text,
  email text,
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.leaders TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leaders TO authenticated;
GRANT ALL ON public.leaders TO service_role;

ALTER TABLE public.leaders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published leaders"
ON public.leaders FOR SELECT TO anon, authenticated
USING (published = true);

CREATE POLICY "Admins can view all leaders"
ON public.leaders FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert leaders"
ON public.leaders FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update leaders"
ON public.leaders FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete leaders"
ON public.leaders FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_leaders_updated_at
BEFORE UPDATE ON public.leaders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_loan_requests_created_at ON public.loan_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_loan_requests_reg ON public.loan_requests (registration_number);
CREATE INDEX IF NOT EXISTS idx_loan_requests_status ON public.loan_requests (status);
CREATE INDEX IF NOT EXISTS idx_dept_sub_created_at ON public.department_submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dept_sub_dept ON public.department_submissions (department_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dept_sub_reg ON public.department_submissions (registration_number);
CREATE INDEX IF NOT EXISTS idx_deaths_created_at ON public.deaths (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_challenges_created_at ON public.challenges (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_pub_created ON public.announcements (published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leaders_pub_sort ON public.leaders (published, sort_order);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles (user_id);

ALTER TABLE public.loan_requests ADD COLUMN IF NOT EXISTS admin_note text, ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS admin_note text, ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.department_submissions ADD COLUMN IF NOT EXISTS admin_note text;

DROP TRIGGER IF EXISTS set_loan_requests_updated_at ON public.loan_requests;
CREATE TRIGGER set_loan_requests_updated_at BEFORE UPDATE ON public.loan_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_challenges_updated_at ON public.challenges;
CREATE TRIGGER set_challenges_updated_at BEFORE UPDATE ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_department_submissions_updated_at ON public.department_submissions;
CREATE TRIGGER set_department_submissions_updated_at BEFORE UPDATE ON public.department_submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS loan_requests_phone_idx ON public.loan_requests (phone);
CREATE INDEX IF NOT EXISTS challenges_phone_idx ON public.challenges (phone);
CREATE INDEX IF NOT EXISTS department_submissions_phone_idx ON public.department_submissions (phone);

-- ===== supabase/migrations/20260908091629_d2a9b0d7-26e9-4d7b-8afb-0dfafc1b10ae.sql =====
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.promote_first_user_to_admin() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- ===== supabase/migrations/20260908091640_16241b0c-9a43-472a-9c37-1b4471e0d6bb.sql =====
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.promote_first_user_to_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- ===== supabase/migrations/20260908094223_8d58ec10-5c10-4a63-bc08-afc695b2a60f.sql =====
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS excerpt text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS deadline_at timestamptz,
  ADD COLUMN IF NOT EXISTS deadline_note text;

ALTER TABLE public.service_status
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS deadline_at timestamptz,
  ADD COLUMN IF NOT EXISTS deadline_note text;

ALTER TABLE public.official_links
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS description text;

DROP TRIGGER IF EXISTS update_announcements_updated_at ON public.announcements;
CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.ai_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  kind text NOT NULL DEFAULT 'general',
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.ai_knowledge TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_knowledge TO authenticated;
GRANT ALL ON public.ai_knowledge TO service_role;

ALTER TABLE public.ai_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published knowledge"
  ON public.ai_knowledge FOR SELECT
  USING (published = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage knowledge"
  ON public.ai_knowledge FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_ai_knowledge_updated_at ON public.ai_knowledge;
CREATE TRIGGER update_ai_knowledge_updated_at
  BEFORE UPDATE ON public.ai_knowledge
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.ai_knowledge (title, content, kind) VALUES
('MUMSO ni nini', 'MUMSO (Mount Meru University Muslim Students Organization / Serikali ya Wanafunzi) ni chombo rasmi cha wanafunzi kinachowaunganisha wanafunzi na uongozi wa chuo. Mfumo huu wa mtandao unaruhusu wanafunzi kutuma huduma, kuripoti matatizo ya mikopo, kutoa taarifa za misiba, kufuatilia maombi yao, na kupata matangazo rasmi.', 'general'),
('Huduma zinazopatikana', 'Huduma kuu: (1) Huduma za Wanafunzi — maombi ya kitaaluma, kifedha, afya na ushauri; (2) Huduma ya Mikopo (HESLB) — disbursement, allocation, appeal, marekebisho ya taarifa; (3) Taarifa za Misiba — kutoa taarifa ya msiba; (4) Changamoto — kuripoti changamoto yoyote; (5) Mahafali; (6) Matangazo. Kila huduma ina fomu yake ya kujaza na baada ya kutuma unapata namba ya kumbukumbu ya kufuatilia kwenye ukurasa wa Fuatilia.', 'services'),
('Jinsi ya kufuatilia ombi', 'Baada ya kutuma fomu yoyote, unapata namba ya kumbukumbu (tracking code). Nenda ukurasa wa "Fuatilia", weka namba hiyo au namba yako ya usajili (REG NO) ili kuona hali ya ombi: Imepokelewa, Inafanyiwa kazi, au Imekamilika.', 'tracking'),
('Mikopo ya HESLB', 'Matatizo ya mikopo yanayoshughulikiwa: kutopata disbursement, kupata kiasi kidogo (allocation), appeal ya kutokupata mkopo, makosa ya taarifa binafsi, matatizo ya akaunti ya benki, na kutolewa kwenye mfumo. Weka taarifa sahihi za jina, REG NO, mwaka wa masomo na maelezo ya tatizo ili kiongozi wa mikopo aweze kufuatilia HESLB.', 'loans'),
('Muda wa mwisho wa huduma', 'Kila huduma inaweza kuwa na muda wa mwisho (deadline) uliowekwa na kiongozi wa idara au menejimenti. Muda uliobaki huoneshwa kwenye ukurasa wa huduma kwa siku, masaa na dakika. Baada ya muda kuisha, tuma taarifa mapema au wasiliana na kiongozi wa idara.', 'deadlines'),
('Uongozi na paneli za viongozi', 'Kila kiongozi aliyeidhinishwa na menejimenti anapata paneli yake ya kushughulikia maombi ya idara yake. Wanafunzi hawajisajili kwenye mfumo — menejimenti pekee inathibitisha na kuidhinisha akaunti za viongozi. Barua pepe haitumiki kuthibitisha akaunti.', 'leadership'),
('Mawasiliano', 'Kwa msaada wa haraka tumia fomu ya huduma inayohusiana na tatizo lako, au wasiliana na uongozi kwa namba na barua pepe zilizoonyeshwa chini ya ukurasa. Ukurasa wa Viongozi unaonyesha kila kiongozi, wadhifa wake na mawasiliano yake.', 'contact')
ON CONFLICT DO NOTHING;

-- ===== supabase/migrations/20260909051834_b6543e72-18de-426f-9585-3ce944810836.sql =====
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;

-- ===== supabase/migrations/20260909051859_95ce788f-5faa-4d25-93ed-843262fcc2f0.sql =====
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;

DROP POLICY IF EXISTS "Admins view loans" ON public.loan_requests;
CREATE POLICY "Admins view loans" ON public.loan_requests FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins update loans" ON public.loan_requests;
CREATE POLICY "Admins update loans" ON public.loan_requests FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins delete loans" ON public.loan_requests;
CREATE POLICY "Admins delete loans" ON public.loan_requests FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins view challenges" ON public.challenges;
CREATE POLICY "Admins view challenges" ON public.challenges FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins update challenges" ON public.challenges;
CREATE POLICY "Admins update challenges" ON public.challenges FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins delete challenges" ON public.challenges;
CREATE POLICY "Admins delete challenges" ON public.challenges FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins and leaders view" ON public.department_submissions;
CREATE POLICY "Admins and leaders view" ON public.department_submissions FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins and leaders update" ON public.department_submissions;
CREATE POLICY "Admins and leaders update" ON public.department_submissions FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins delete" ON public.department_submissions;
CREATE POLICY "Admins delete" ON public.department_submissions FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins update deaths" ON public.deaths;
CREATE POLICY "Admins update deaths" ON public.deaths FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));
DROP POLICY IF EXISTS "Admins delete deaths" ON public.deaths;
CREATE POLICY "Admins delete deaths" ON public.deaths FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

-- ===== supabase/migrations/20260910082236_7e155d82-2fda-4429-8d41-bf226ff503f3.sql =====
DROP POLICY IF EXISTS "Anyone can read published knowledge" ON public.ai_knowledge;
CREATE POLICY "Public read published knowledge" ON public.ai_knowledge FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Admins read all knowledge" ON public.ai_knowledge FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "read active departments" ON public.departments;
CREATE POLICY "Public read active departments" ON public.departments FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Admins read all departments" ON public.departments FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "read published graduations" ON public.graduations;
CREATE POLICY "Public read published graduations" ON public.graduations FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Admins read all graduations" ON public.graduations FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins view all announcements" ON public.announcements;
CREATE POLICY "Admins view all announcements" ON public.announcements FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'leader'));

DROP POLICY IF EXISTS "Admins view applications" ON public.leader_applications;
CREATE POLICY "Admins view applications" ON public.leader_applications FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins view all profiles" ON public.profiles;
CREATE POLICY "Admins view all profiles" ON public.profiles FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Admins view all roles" ON public.user_roles;
CREATE POLICY "Admins view all roles" ON public.user_roles FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

-- ===== supabase/migrations/20260916120849_598461d8-96a5-4e64-b4f8-2b20fc043895.sql =====

CREATE OR REPLACE FUNCTION public.track_norm_phone(v text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT right(regexp_replace(coalesce(v,''), '[^0-9]', '', 'g'), 9)
$$;

CREATE OR REPLACE FUNCTION public.track_norm_reg(v text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT lower(regexp_replace(coalesce(v,''), '[^a-zA-Z0-9]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.track_lookup(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  byphone boolean;
  res jsonb;
BEGIN
  IF length(coalesce(btrim(p_query), '')) < 3 THEN
    RETURN jsonb_build_object('mikopo','[]'::jsonb,'changamoto','[]'::jsonb,'idara','[]'::jsonb,'misiba','[]'::jsonb);
  END IF;
  byphone := length(tail) >= 7;

  SELECT jsonb_build_object(
    'mikopo', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.loan_requests t
      WHERE (byphone AND public.track_norm_phone(t.phone) = tail)
         OR ((NOT byphone) AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'changamoto', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.challenges t
      WHERE (byphone AND public.track_norm_phone(t.phone) = tail)
         OR ((NOT byphone) AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'idara', coalesce((
      SELECT jsonb_agg(to_jsonb(t) || jsonb_build_object('department_name', d.name) ORDER BY t.created_at DESC)
      FROM public.department_submissions t
      LEFT JOIN public.departments d ON d.id = t.department_id
      WHERE (byphone AND public.track_norm_phone(t.phone) = tail)
         OR ((NOT byphone) AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'misiba', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.deaths t
      WHERE (byphone AND public.track_norm_phone(t.phone) = tail)
         OR ((NOT byphone) AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb)
  ) INTO res;

  RETURN res;
END
$$;

CREATE OR REPLACE FUNCTION public.track_table_for_kind(p_kind text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE p_kind
    WHEN 'mikopo' THEN 'loan_requests'
    WHEN 'changamoto' THEN 'challenges'
    WHEN 'idara' THEN 'department_submissions'
    WHEN 'misiba' THEN 'deaths'
  END
$$;

CREATE OR REPLACE FUNCTION public.track_update(p_id uuid, p_kind text, p_query text, p_values jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tbl text := public.track_table_for_kind(p_kind);
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  row_phone text;
  row_reg text;
  row_status text;
  has_status boolean;
  allowed text[] := ARRAY['full_name','form_four_index','registration_number','course','year_of_study','gender','phone','email','problem_type','problem_description','challenge_type','category','description','deceased_name','relationship','student_name','death_date','location'];
  sets text[] := ARRAY[]::text[];
  k text;
  v text;
  n int;
BEGIN
  IF tbl IS NULL THEN RAISE EXCEPTION 'Aina ya ombi si sahihi.'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name=tbl AND column_name='status'
  ) INTO has_status;

  EXECUTE format(
    'SELECT phone, registration_number, %s FROM public.%I WHERE id = $1',
    CASE WHEN has_status THEN 'status::text' ELSE 'NULL::text' END, tbl)
  INTO row_phone, row_reg, row_status USING p_id;

  IF row_phone IS NULL AND row_reg IS NULL THEN
    RAISE EXCEPTION 'Ombi hili halipatikani.';
  END IF;

  IF NOT ((length(tail) >= 7 AND public.track_norm_phone(row_phone) = tail)
       OR (reg <> '' AND public.track_norm_reg(row_reg) = reg)) THEN
    RAISE EXCEPTION 'Taarifa hizi hazilingani na ombi lako.';
  END IF;

  IF row_status IN ('approved','rejected') THEN
    RAISE EXCEPTION 'Ombi hili limekamilika, haliwezi kubadilishwa.';
  END IF;

  FOR k, v IN SELECT key, value FROM jsonb_each_text(p_values) LOOP
    IF k = ANY(allowed) AND btrim(coalesce(v,'')) <> '' AND EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=tbl AND column_name=k
    ) THEN
      sets := sets || format('%I = %L', k, btrim(v));
    END IF;
  END LOOP;

  IF array_length(sets, 1) IS NULL THEN
    RAISE EXCEPTION 'Hakuna taarifa mpya iliyowekwa.';
  END IF;

  IF has_status THEN
    sets := sets || 'status = ''pending''' || 'admin_note = NULL';
  END IF;

  EXECUTE format('UPDATE public.%I SET %s WHERE id = $1', tbl, array_to_string(sets, ', ')) USING p_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('ok', n > 0);
END
$$;

CREATE OR REPLACE FUNCTION public.track_delete(p_id uuid, p_kind text, p_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tbl text := public.track_table_for_kind(p_kind);
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  row_phone text;
  row_reg text;
  row_status text;
  has_status boolean;
  n int;
BEGIN
  IF tbl IS NULL THEN RAISE EXCEPTION 'Aina ya ombi si sahihi.'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name=tbl AND column_name='status'
  ) INTO has_status;

  EXECUTE format(
    'SELECT phone, registration_number, %s FROM public.%I WHERE id = $1',
    CASE WHEN has_status THEN 'status::text' ELSE 'NULL::text' END, tbl)
  INTO row_phone, row_reg, row_status USING p_id;

  IF row_phone IS NULL AND row_reg IS NULL THEN
    RAISE EXCEPTION 'Ombi hili halipatikani.';
  END IF;

  IF NOT ((length(tail) >= 7 AND public.track_norm_phone(row_phone) = tail)
       OR (reg <> '' AND public.track_norm_reg(row_reg) = reg)) THEN
    RAISE EXCEPTION 'Taarifa hizi hazilingani na ombi lako.';
  END IF;

  IF row_status = 'approved' THEN
    RAISE EXCEPTION 'Ombi lililokamilika haliwezi kufutwa.';
  END IF;

  EXECUTE format('DELETE FROM public.%I WHERE id = $1', tbl) USING p_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('ok', n > 0);
END
$$;

REVOKE ALL ON FUNCTION public.track_lookup(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_update(uuid, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_delete(uuid, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.track_lookup(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_update(uuid, text, text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_delete(uuid, text, text) TO anon, authenticated, service_role;

-- ===== supabase/migrations/20260916121108_032d3ae0-19e2-4915-a9c1-c72df0d76924.sql =====

CREATE OR REPLACE FUNCTION public.track_update(p_id uuid, p_kind text, p_query text, p_values jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tbl text := public.track_table_for_kind(p_kind);
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  row_phone text;
  row_reg text;
  row_status text;
  has_status boolean;
  allowed text[] := ARRAY['full_name','form_four_index','registration_number','course','year_of_study','gender','phone','email','problem_type','problem_description','challenge_type','category','description','deceased_name','relationship','student_name','death_date','location'];
  sets text[] := ARRAY[]::text[];
  k text;
  v text;
  n int;
BEGIN
  IF tbl IS NULL THEN RAISE EXCEPTION 'Aina ya ombi si sahihi.'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name=tbl AND column_name='status'
  ) INTO has_status;

  EXECUTE format(
    'SELECT phone, registration_number, %s FROM public.%I WHERE id = $1',
    CASE WHEN has_status THEN 'status::text' ELSE 'NULL::text' END, tbl)
  INTO row_phone, row_reg, row_status USING p_id;

  IF row_phone IS NULL AND row_reg IS NULL THEN
    RAISE EXCEPTION 'Ombi hili halipatikani.';
  END IF;

  IF NOT ((length(tail) >= 7 AND public.track_norm_phone(row_phone) = tail)
       OR (reg <> '' AND public.track_norm_reg(row_reg) = reg)) THEN
    RAISE EXCEPTION 'Taarifa hizi hazilingani na ombi lako.';
  END IF;

  IF row_status IN ('approved','rejected') THEN
    RAISE EXCEPTION 'Ombi hili limekamilika, haliwezi kubadilishwa.';
  END IF;

  FOR k, v IN SELECT key, value FROM jsonb_each_text(p_values) LOOP
    IF k = ANY(allowed) AND btrim(coalesce(v,'')) <> '' AND EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=tbl AND column_name=k
    ) THEN
      sets := array_append(sets, format('%I = %L', k, btrim(v)));
    END IF;
  END LOOP;

  IF array_length(sets, 1) IS NULL THEN
    RAISE EXCEPTION 'Hakuna taarifa mpya iliyowekwa.';
  END IF;

  IF has_status THEN
    sets := array_append(sets, 'status = ''pending''');
    sets := array_append(sets, 'admin_note = NULL');
  END IF;

  EXECUTE format('UPDATE public.%I SET %s WHERE id = $1', tbl, array_to_string(sets, ', ')) USING p_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('ok', n > 0);
END
$$;

REVOKE ALL ON FUNCTION public.track_update(uuid, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_update(uuid, text, text, jsonb) TO anon, authenticated, service_role;

-- ===== supabase/migrations/20260916121147_9819d29a-fe65-4ebb-b284-d33c282d0351.sql =====

CREATE OR REPLACE FUNCTION public.track_lookup(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  usephone boolean;
  usereg boolean;
  res jsonb;
BEGIN
  IF length(coalesce(btrim(p_query), '')) < 3 THEN
    RETURN jsonb_build_object('mikopo','[]'::jsonb,'changamoto','[]'::jsonb,'idara','[]'::jsonb,'misiba','[]'::jsonb);
  END IF;
  usephone := length(tail) >= 7;
  usereg := length(reg) >= 3;

  SELECT jsonb_build_object(
    'mikopo', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.loan_requests t
      WHERE (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'changamoto', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.challenges t
      WHERE (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'idara', coalesce((
      SELECT jsonb_agg(to_jsonb(t) || jsonb_build_object('department_name', d.name) ORDER BY t.created_at DESC)
      FROM public.department_submissions t
      LEFT JOIN public.departments d ON d.id = t.department_id
      WHERE (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'misiba', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.deaths t
      WHERE (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb)
  ) INTO res;

  RETURN res;
END
$$;

REVOKE ALL ON FUNCTION public.track_lookup(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_lookup(text) TO anon, authenticated, service_role;

-- ===== supabase/migrations/20260918004943_247f8b47-6bbf-40ba-aaf9-328ef0568078.sql =====
ALTER TABLE public.loan_requests ADD COLUMN IF NOT EXISTS track_code text;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS track_code text;
ALTER TABLE public.department_submissions ADD COLUMN IF NOT EXISTS track_code text;
ALTER TABLE public.deaths ADD COLUMN IF NOT EXISTS track_code text;

CREATE OR REPLACE FUNCTION public.track_set_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  c text;
  taken boolean;
  i int := 0;
BEGIN
  IF NEW.track_code IS NOT NULL AND NEW.track_code ~ '^[0-9]{6}$' THEN
    EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE track_code = $1)', TG_TABLE_NAME)
      INTO taken USING NEW.track_code;
    IF NOT taken THEN RETURN NEW; END IF;
  END IF;
  LOOP
    i := i + 1;
    c := lpad(((floor(random() * 900000))::int + 100000)::text, 6, '0');
    EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE track_code = $1)', TG_TABLE_NAME)
      INTO taken USING c;
    EXIT WHEN NOT taken OR i > 50;
  END LOOP;
  NEW.track_code := c;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS set_track_code ON public.loan_requests;
CREATE TRIGGER set_track_code BEFORE INSERT ON public.loan_requests FOR EACH ROW EXECUTE FUNCTION public.track_set_code();
DROP TRIGGER IF EXISTS set_track_code ON public.challenges;
CREATE TRIGGER set_track_code BEFORE INSERT ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.track_set_code();
DROP TRIGGER IF EXISTS set_track_code ON public.department_submissions;
CREATE TRIGGER set_track_code BEFORE INSERT ON public.department_submissions FOR EACH ROW EXECUTE FUNCTION public.track_set_code();
DROP TRIGGER IF EXISTS set_track_code ON public.deaths;
CREATE TRIGGER set_track_code BEFORE INSERT ON public.deaths FOR EACH ROW EXECUTE FUNCTION public.track_set_code();

UPDATE public.loan_requests SET track_code = lpad(((floor(random()*900000))::int + 100000)::text,6,'0') WHERE track_code IS NULL;
UPDATE public.challenges SET track_code = lpad(((floor(random()*900000))::int + 100000)::text,6,'0') WHERE track_code IS NULL;
UPDATE public.department_submissions SET track_code = lpad(((floor(random()*900000))::int + 100000)::text,6,'0') WHERE track_code IS NULL;
UPDATE public.deaths SET track_code = lpad(((floor(random()*900000))::int + 100000)::text,6,'0') WHERE track_code IS NULL;

CREATE INDEX IF NOT EXISTS loan_requests_track_code_idx ON public.loan_requests (track_code);
CREATE INDEX IF NOT EXISTS challenges_track_code_idx ON public.challenges (track_code);
CREATE INDEX IF NOT EXISTS department_submissions_track_code_idx ON public.department_submissions (track_code);
CREATE INDEX IF NOT EXISTS deaths_track_code_idx ON public.deaths (track_code);

CREATE OR REPLACE FUNCTION public.track_code_of(p_query text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE WHEN regexp_replace(coalesce(p_query,''), '[^0-9]', '', 'g') ~ '^[0-9]{6}$'
              THEN regexp_replace(coalesce(p_query,''), '[^0-9]', '', 'g') END
$$;

CREATE OR REPLACE FUNCTION public.track_lookup(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  code text := public.track_code_of(p_query);
  usephone boolean;
  usereg boolean;
  usecode boolean;
  res jsonb;
BEGIN
  IF length(coalesce(btrim(p_query), '')) < 3 THEN
    RETURN jsonb_build_object('mikopo','[]'::jsonb,'changamoto','[]'::jsonb,'idara','[]'::jsonb,'misiba','[]'::jsonb);
  END IF;
  usecode := code IS NOT NULL;
  usephone := (NOT usecode) AND length(tail) >= 7;
  usereg := (NOT usecode) AND length(reg) >= 3;

  SELECT jsonb_build_object(
    'mikopo', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.loan_requests t
      WHERE (usecode AND t.track_code = code)
         OR (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'changamoto', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.challenges t
      WHERE (usecode AND t.track_code = code)
         OR (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'idara', coalesce((
      SELECT jsonb_agg(to_jsonb(t) || jsonb_build_object('department_name', d.name) ORDER BY t.created_at DESC)
      FROM public.department_submissions t
      LEFT JOIN public.departments d ON d.id = t.department_id
      WHERE (usecode AND t.track_code = code)
         OR (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb),
    'misiba', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.deaths t
      WHERE (usecode AND t.track_code = code)
         OR (usephone AND public.track_norm_phone(t.phone) = tail)
         OR (usereg AND public.track_norm_reg(t.registration_number) = reg)
    ), '[]'::jsonb)
  ) INTO res;

  RETURN res;
END
$$;

CREATE OR REPLACE FUNCTION public.track_recover_code(p_phone text, p_last_name text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  tail text := public.track_norm_phone(p_phone);
  ln text := lower(btrim(coalesce(p_last_name,'')));
  res jsonb;
BEGIN
  IF length(tail) < 7 OR length(ln) < 2 THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT coalesce(jsonb_agg(x ORDER BY x->>'created_at' DESC), '[]'::jsonb) INTO res FROM (
    SELECT jsonb_build_object('kind','mikopo','kindLabel','Mikopo (HESLB)','code',t.track_code,'name',t.full_name,'created_at',t.created_at) AS x
    FROM public.loan_requests t
    WHERE public.track_norm_phone(t.phone) = tail AND lower(coalesce(t.full_name,'')) LIKE '%' || ln
    UNION ALL
    SELECT jsonb_build_object('kind','changamoto','kindLabel','Changamoto za Wanafunzi','code',t.track_code,'name',t.full_name,'created_at',t.created_at)
    FROM public.challenges t
    WHERE public.track_norm_phone(t.phone) = tail AND lower(coalesce(t.full_name,'')) LIKE '%' || ln
    UNION ALL
    SELECT jsonb_build_object('kind','idara','kindLabel','Huduma ya Idara','code',t.track_code,'name',t.full_name,'created_at',t.created_at)
    FROM public.department_submissions t
    WHERE public.track_norm_phone(t.phone) = tail AND lower(coalesce(t.full_name,'')) LIKE '%' || ln
    UNION ALL
    SELECT jsonb_build_object('kind','misiba','kindLabel','Taarifa ya Msiba','code',t.track_code,'name',t.student_name,'created_at',t.created_at)
    FROM public.deaths t
    WHERE public.track_norm_phone(t.phone) = tail AND lower(coalesce(t.student_name,'')) LIKE '%' || ln
  ) s;

  RETURN res;
END
$$;

CREATE OR REPLACE FUNCTION public.track_update(p_id uuid, p_kind text, p_query text, p_values jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  tbl text := public.track_table_for_kind(p_kind);
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  code text := public.track_code_of(p_query);
  row_phone text;
  row_reg text;
  row_code text;
  row_status text;
  has_status boolean;
  sets text[] := '{}';
  k text;
  v text;
  okcol boolean;
  n int;
BEGIN
  IF tbl IS NULL THEN RAISE EXCEPTION 'Aina ya ombi si sahihi.'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name=tbl AND column_name='status'
  ) INTO has_status;

  EXECUTE format(
    'SELECT phone, registration_number, track_code, %s FROM public.%I WHERE id = $1',
    CASE WHEN has_status THEN 'status::text' ELSE 'NULL::text' END, tbl)
  INTO row_phone, row_reg, row_code, row_status USING p_id;

  IF row_phone IS NULL AND row_reg IS NULL AND row_code IS NULL THEN
    RAISE EXCEPTION 'Ombi hili halipatikani.';
  END IF;

  IF NOT ((code IS NOT NULL AND row_code = code)
       OR (length(tail) >= 7 AND public.track_norm_phone(row_phone) = tail)
       OR (reg <> '' AND public.track_norm_reg(row_reg) = reg)) THEN
    RAISE EXCEPTION 'Taarifa hizi hazilingani na ombi lako.';
  END IF;

  IF row_status IN ('approved','rejected') THEN
    RAISE EXCEPTION 'Ombi hili haliwezi kubadilishwa tena.';
  END IF;

  FOR k, v IN SELECT key, value FROM jsonb_each_text(p_values) LOOP
    IF k IN ('id','created_at','updated_at','status','admin_note','track_code','user_id','department_id') THEN
      CONTINUE;
    END IF;
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=tbl AND column_name=k
    ) INTO okcol;
    IF okcol THEN
      sets := array_append(sets, format('%I = %L', k, btrim(v)));
    END IF;
  END LOOP;

  IF array_length(sets, 1) IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  IF has_status THEN
    sets := array_append(sets, 'status = ''pending''');
    sets := array_append(sets, 'admin_note = NULL');
  END IF;

  EXECUTE format('UPDATE public.%I SET %s WHERE id = $1', tbl, array_to_string(sets, ', ')) USING p_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('ok', n > 0);
END
$$;

CREATE OR REPLACE FUNCTION public.track_delete(p_id uuid, p_kind text, p_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  tbl text := public.track_table_for_kind(p_kind);
  tail text := public.track_norm_phone(p_query);
  reg  text := public.track_norm_reg(p_query);
  code text := public.track_code_of(p_query);
  row_phone text;
  row_reg text;
  row_code text;
  row_status text;
  has_status boolean;
  n int;
BEGIN
  IF tbl IS NULL THEN RAISE EXCEPTION 'Aina ya ombi si sahihi.'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name=tbl AND column_name='status'
  ) INTO has_status;

  EXECUTE format(
    'SELECT phone, registration_number, track_code, %s FROM public.%I WHERE id = $1',
    CASE WHEN has_status THEN 'status::text' ELSE 'NULL::text' END, tbl)
  INTO row_phone, row_reg, row_code, row_status USING p_id;

  IF row_phone IS NULL AND row_reg IS NULL AND row_code IS NULL THEN
    RAISE EXCEPTION 'Ombi hili halipatikani.';
  END IF;

  IF NOT ((code IS NOT NULL AND row_code = code)
       OR (length(tail) >= 7 AND public.track_norm_phone(row_phone) = tail)
       OR (reg <> '' AND public.track_norm_reg(row_reg) = reg)) THEN
    RAISE EXCEPTION 'Taarifa hizi hazilingani na ombi lako.';
  END IF;

  IF row_status = 'approved' THEN
    RAISE EXCEPTION 'Ombi lililokamilika haliwezi kufutwa.';
  END IF;

  EXECUTE format('DELETE FROM public.%I WHERE id = $1', tbl) USING p_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('ok', n > 0);
END
$$;

REVOKE ALL ON FUNCTION public.track_lookup(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_recover_code(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_update(uuid, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_delete(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.track_code_of(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_lookup(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_recover_code(text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_update(uuid, text, text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_delete(uuid, text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.track_code_of(text) TO anon, authenticated, service_role;

INSERT INTO public.service_status (key, label, enabled)
VALUES ('ai', 'MUM AI (msaidizi wa mfumo)', true)
ON CONFLICT (key) DO NOTHING;

-- ===== supabase/migrations/20260926201458_bbab3ede-cde4-4c81-b673-2211cad6dadf.sql =====
ALTER TABLE public.site_settings
ADD COLUMN IF NOT EXISTS maintenance_ends_at timestamptz;

-- ===== supabase/migrations/20261006053057_3969b85d-d7c1-4ec4-a7e7-cf3d91d6f66b.sql =====
CREATE TABLE public.students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  registration_number TEXT NOT NULL UNIQUE,
  year_of_study TEXT NOT NULL,
  course TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
GRANT INSERT ON public.students TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can register as a student" ON public.students FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Signed-in users can view students" ON public.students FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can update students" ON public.students FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete students" ON public.students FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.leader_applications ADD COLUMN IF NOT EXISTS course TEXT;
ALTER TABLE public.leader_applications ADD COLUMN IF NOT EXISTS year_of_study TEXT;

-- ===== drizzle/migrations/0000_student_lookup_rpc.sql =====
CREATE OR REPLACE FUNCTION public.student_lookup(_reg text)
RETURNS TABLE(full_name text, phone text, course text, year_of_study text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.full_name, s.phone, s.course, s.year_of_study
  FROM public.students s
  WHERE upper(trim(s.registration_number)) = upper(trim(_reg))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.student_lookup(text) TO anon;
GRANT EXECUTE ON FUNCTION public.student_lookup(text) TO authenticated;

-- ===== drizzle/migrations/0001_grant_departments_read.sql =====
GRANT SELECT ON public.departments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;

-- ===== drizzle/migrations/0002_grant_has_role_execute.sql =====
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- ===== drizzle/migrations/0003_registered_student_forms_daily_visitors.sql =====
CREATE INDEX IF NOT EXISTS students_registration_normalized_idx ON public.students (upper(btrim(registration_number)));
CREATE OR REPLACE FUNCTION public.validate_student_registration() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 NEW.registration_number := upper(btrim(NEW.registration_number));
 IF NEW.registration_number !~ '^[A-Z0-9][A-Z0-9/._ -]{3,59}$' THEN RAISE EXCEPTION 'REG namba si sahihi'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.registration_number, 0));
 IF EXISTS (SELECT 1 FROM public.students WHERE upper(btrim(registration_number)) = NEW.registration_number AND id <> NEW.id) THEN RAISE EXCEPTION 'REG namba hii imeshasajiliwa tayari' USING ERRCODE = '23505'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_student_registration_before_write BEFORE INSERT OR UPDATE OF registration_number ON public.students FOR EACH ROW EXECUTE FUNCTION public.validate_student_registration();
CREATE OR REPLACE FUNCTION public.fill_registered_student_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.students%ROWTYPE;
BEGIN
 SELECT * INTO s FROM public.students WHERE upper(btrim(registration_number)) = upper(btrim(NEW.registration_number)) LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'REG namba haijasajiliwa. Jisajili kwanza.'; END IF;
 NEW.registration_number := s.registration_number;
 NEW.phone := s.phone;
 IF TG_TABLE_NAME = 'deaths' THEN NEW.student_name := s.full_name;
 ELSE NEW.full_name := s.full_name; NEW.course := s.course;
 END IF;
 IF TG_TABLE_NAME = 'loan_requests' THEN NEW.year_of_study := s.year_of_study; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER registered_student_challenge BEFORE INSERT ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.fill_registered_student_request();
CREATE TRIGGER registered_student_loan BEFORE INSERT ON public.loan_requests FOR EACH ROW EXECUTE FUNCTION public.fill_registered_student_request();
CREATE TRIGGER registered_student_death BEFORE INSERT ON public.deaths FOR EACH ROW EXECUTE FUNCTION public.fill_registered_student_request();
CREATE TRIGGER registered_student_department BEFORE INSERT ON public.department_submissions FOR EACH ROW EXECUTE FUNCTION public.fill_registered_student_request();
REVOKE ALL ON FUNCTION public.validate_student_registration() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fill_registered_student_request() FROM PUBLIC;
CREATE TABLE public.daily_visitor_events (visit_day date NOT NULL DEFAULT (now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date, visitor_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (visit_day, visitor_id));
GRANT ALL ON public.daily_visitor_events TO service_role;
ALTER TABLE public.daily_visitor_events ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.record_daily_visit(_visitor uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 INSERT INTO public.daily_visitor_events (visitor_id) VALUES (_visitor) ON CONFLICT DO NOTHING;
$$;
REVOKE ALL ON FUNCTION public.record_daily_visit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_daily_visit(uuid) TO anon, authenticated;
CREATE OR REPLACE FUNCTION public.daily_visitor_stats() RETURNS TABLE(day date, visitors bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT d::date, count(e.visitor_id) FROM generate_series((now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date - 6, (now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date, interval '1 day') d LEFT JOIN public.daily_visitor_events e ON e.visit_day = d::date GROUP BY d ORDER BY d;
$$;
REVOKE ALL ON FUNCTION public.daily_visitor_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.daily_visitor_stats() TO anon, authenticated;
COMMENT ON TABLE public.daily_visitor_events IS 'Unique browser visitors per EAT calendar day, measured from rollout; no fabricated historical counts or personal student data.';

-- ===== drizzle/migrations/0004_department_scoped_request_replies.sql =====
CREATE OR REPLACE FUNCTION public.can_manage_request(p_kind text,p_id uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE dep uuid; BEGIN IF auth.uid() IS NULL THEN RETURN false; END IF; IF public.has_role(auth.uid(),'admin') THEN RETURN CASE p_kind WHEN 'changamoto' THEN EXISTS(SELECT 1 FROM public.challenges WHERE id=p_id) WHEN 'idara' THEN EXISTS(SELECT 1 FROM public.department_submissions WHERE id=p_id) WHEN 'mikopo' THEN EXISTS(SELECT 1 FROM public.loan_requests WHERE id=p_id) WHEN 'misiba' THEN EXISTS(SELECT 1 FROM public.deaths WHERE id=p_id) ELSE false END; END IF; IF p_kind='changamoto' THEN SELECT department_id INTO dep FROM public.challenges WHERE id=p_id; ELSIF p_kind='idara' THEN SELECT department_id INTO dep FROM public.department_submissions WHERE id=p_id; ELSE RETURN false; END IF; RETURN EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='leader' AND department_id=dep AND dep IS NOT NULL); END $$;
REVOKE ALL ON FUNCTION public.can_manage_request(text,uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.can_manage_request(text,uuid) TO authenticated;
ALTER POLICY "Admins view challenges" ON public.challenges USING(public.can_manage_request('changamoto',id));
ALTER POLICY "Admins update challenges" ON public.challenges USING(public.can_manage_request('changamoto',id)) WITH CHECK(public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='leader' AND department_id=challenges.department_id));
ALTER POLICY "Admins and leaders view" ON public.department_submissions USING(public.can_manage_request('idara',id));
ALTER POLICY "Admins and leaders update" ON public.department_submissions USING(public.can_manage_request('idara',id)) WITH CHECK(public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='leader' AND department_id=department_submissions.department_id));
ALTER POLICY "Admins view loans" ON public.loan_requests USING(public.has_role(auth.uid(),'admin'));
ALTER POLICY "Admins update loans" ON public.loan_requests USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
ALTER POLICY "Anyone can view deaths" ON public.deaths USING(public.has_role(auth.uid(),'admin'));
ALTER POLICY "Admins update deaths" ON public.deaths USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.request_replies(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),request_id uuid NOT NULL,kind text NOT NULL CHECK(kind IN ('changamoto','idara','mikopo','misiba')),author_id uuid NOT NULL DEFAULT auth.uid(),reply_type text NOT NULL DEFAULT 'message' CHECK(reply_type IN ('message','letter','form')),subject text NOT NULL,body text NOT NULL,attachment_path text,attachment_name text,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT ON public.request_replies TO authenticated; GRANT ALL ON public.request_replies TO service_role;
ALTER TABLE public.request_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Department reply read" ON public.request_replies FOR SELECT TO authenticated USING(public.can_manage_request(kind,request_id));
CREATE POLICY "Department reply send" ON public.request_replies FOR INSERT TO authenticated WITH CHECK(author_id=auth.uid() AND public.can_manage_request(kind,request_id) AND (attachment_path IS NULL OR attachment_path LIKE auth.uid()::text||'/'||kind||'/'||request_id::text||'/%'));
CREATE POLICY "Reply attachment upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='request-replies' AND (storage.foldername(name))[1]=auth.uid()::text AND public.can_manage_request((storage.foldername(name))[2],((storage.foldername(name))[3])::uuid));
CREATE POLICY "Reply attachment read" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='request-replies' AND public.can_manage_request((storage.foldername(name))[2],((storage.foldername(name))[3])::uuid));
CREATE POLICY "Reply attachment cleanup" ON storage.objects FOR DELETE TO authenticated USING(bucket_id='request-replies' AND (storage.foldername(name))[1]=auth.uid()::text AND public.can_manage_request((storage.foldername(name))[2],((storage.foldername(name))[3])::uuid));
CREATE OR REPLACE FUNCTION public.track_request_replies(p_query text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE matches jsonb; BEGIN matches:=public.track_lookup(p_query); RETURN COALESCE((SELECT jsonb_agg(to_jsonb(r)-'author_id') FROM public.request_replies r WHERE EXISTS(SELECT 1 FROM jsonb_each(matches) g CROSS JOIN LATERAL jsonb_array_elements(g.value) item WHERE g.key=r.kind AND item->>'id'=r.request_id::text)),'[]'::jsonb); END $$;
REVOKE ALL ON FUNCTION public.track_request_replies(text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.track_request_replies(text) TO anon,authenticated,service_role;

-- ===== drizzle/migrations/0005_students_gps_geofence.sql =====
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS longitude double precision;

CREATE OR REPLACE FUNCTION public.validate_student_location()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  campus_lat constant double precision := -6.8278;
  campus_lng constant double precision := 37.6591;
  radius_m constant double precision := 800;
  dist double precision;
BEGIN
  IF NEW.latitude IS NULL OR NEW.longitude IS NULL THEN
    RAISE EXCEPTION 'GPS haijawashwa au hairuhusiwi. Washa GPS kisha ujaribu tena.';
  END IF;
  dist := 6371000 * 2 * asin(sqrt(
    power(sin(radians(NEW.latitude - campus_lat) / 2), 2) +
    cos(radians(campus_lat)) * cos(radians(NEW.latitude)) *
    power(sin(radians(NEW.longitude - campus_lng) / 2), 2)
  ));
  IF dist > radius_m THEN
    RAISE EXCEPTION 'Uko nje ya eneo la chuo (mita %). Usajili unafanyika ndani ya chuo tu.', round(dist)::int;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_student_location ON public.students;
CREATE TRIGGER check_student_location
BEFORE INSERT ON public.students
FOR EACH ROW EXECUTE FUNCTION public.validate_student_location();

-- ===== supabase/migrations/20261021090000_announcement_newsroom.sql =====
-- Matangazo: wizara ya Habari na Mawasiliano ndiyo inayochapisha.
--
-- Sheria kuu:
--  * Wizara nyingine hutuma tangazo kwenye mfumo (status 'pending') likiwa na
--    picha au PDF; Wizara ya Habari na Mawasiliano huhariri na kuchapisha.
--  * Kiongozi wa kawaida hawezi kuchapisha wala kubadili wizara ya tangazo.
--  * `published` hubaki sawa na (status = 'published') ili maswali ya umma
--    yanayotumia `.eq('published', true)` yasiendelee kubadilika.

-- Wizara ya Habari na Mawasiliano.
INSERT INTO public.departments (name, slug, description, sort_order)
VALUES (
  'Idara ya Habari na Mawasiliano',
  'habari',
  'Uratibu wa matangazo, habari na mawasiliano rasmi ya MUMSO. Wizara hii ndiyo inachapisha matangazo yote.',
  90
)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS author_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS announcement_date timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS attachment_url text,
  ADD COLUMN IF NOT EXISTS attachment_name text,
  ADD COLUMN IF NOT EXISTS review_note text,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

DO $$
BEGIN
  ALTER TABLE public.announcements
    ADD CONSTRAINT announcements_status_check
    CHECK (status IN ('draft', 'pending', 'published', 'rejected'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Safu za zamani zilizopo zilikuwa zimechapishwa.
UPDATE public.announcements
SET status = CASE WHEN published THEN 'published' ELSE 'draft' END
WHERE status IS NULL OR status = 'published';

-- Kutuma huanza kama 'pending'; kuchapisha ni uamuzi wa waziwazi wa wizara ya habari.
ALTER TABLE public.announcements ALTER COLUMN status SET DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_announcements_status_created
  ON public.announcements (status, created_at DESC);

/** Je, mtumiaji ni kiongozi wa Wizara ya Habari na Mawasiliano? */
CREATE OR REPLACE FUNCTION public.is_news_ministry(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.departments d ON d.id = ur.department_id
    WHERE ur.user_id = _user_id
      AND ur.role = 'leader'
      AND d.slug = 'habari'
  );
$$;

REVOKE ALL ON FUNCTION public.is_news_ministry(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_news_ministry(uuid) TO authenticated;

/** Wizara ya kiongozi aliyeingia. */
CREATE OR REPLACE FUNCTION public.my_department_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT department_id
  FROM public.user_roles
  WHERE user_id = auth.uid()
    AND role = 'leader'
    AND department_id IS NOT NULL
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.my_department_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_department_id() TO authenticated;

-- ===== RLS: kuona =====
-- Umma unaona yaliyochapishwa pekee.
DROP POLICY IF EXISTS "Anyone views announcements" ON public.announcements;
CREATE POLICY "Anyone views announcements"
ON public.announcements FOR SELECT
USING (published = true AND status = 'published');

-- Wizara ya Habari, menejimenti, mwandishi na wizara yake wanaona yote.
DROP POLICY IF EXISTS "Newsroom views announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins view all announcements" ON public.announcements;
CREATE POLICY "Newsroom views announcements"
ON public.announcements FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.is_news_ministry(auth.uid())
  OR author_id = auth.uid()
  OR (author_department_id IS NOT NULL AND author_department_id = public.my_department_id())
);

-- ===== RLS: kutuma =====
DROP POLICY IF EXISTS "Submit announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins create announcements" ON public.announcements;
CREATE POLICY "Submit announcements"
ON public.announcements FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.is_news_ministry(auth.uid())
  OR (
    author_id = auth.uid()
    AND author_department_id = public.my_department_id()
    AND author_department_id IS NOT NULL
    AND status IN ('draft', 'pending')
  )
);

-- ===== RLS: kuhariri =====
DROP POLICY IF EXISTS "Newsroom updates announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins update announcements" ON public.announcements;
CREATE POLICY "Newsroom updates announcements"
ON public.announcements FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.is_news_ministry(auth.uid()))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.is_news_ministry(auth.uid()));

DROP POLICY IF EXISTS "Authors update own drafts" ON public.announcements;
CREATE POLICY "Authors update own drafts"
ON public.announcements FOR UPDATE TO authenticated
USING (author_id = auth.uid() AND status IN ('draft', 'pending'))
WITH CHECK (
  author_id = auth.uid()
  AND author_department_id = public.my_department_id()
  AND status IN ('draft', 'pending')
);

-- ===== RLS: kufuta =====
DROP POLICY IF EXISTS "Newsroom deletes announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins delete announcements" ON public.announcements;
CREATE POLICY "Newsroom deletes announcements"
ON public.announcements FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.is_news_ministry(auth.uid()));

-- ===== Trigger: mipaka ya kiongozi wa kawaida =====
CREATE OR REPLACE FUNCTION public.guard_announcement_workflow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- service_role / migrasheni / console hazina JWT: zina uhuru kamili.
  IF auth.uid() IS NULL THEN
    NEW.published := (NEW.status = 'published');
    RETURN NEW;
  END IF;

  -- Menejimenti na Wizara ya Habari zinaweza kuchapisha na kuhariri vyote.
  IF public.has_role(auth.uid(), 'admin') OR public.is_news_ministry(auth.uid()) THEN
    NEW.published := (NEW.status = 'published');
    RETURN NEW;
  END IF;

  -- Kiongozi wa kawaida: anaweza kutuma tu, si kuchapisha.
  NEW.author_id := auth.uid();
  NEW.author_department_id := public.my_department_id();
  IF NEW.status NOT IN ('draft', 'pending') THEN
    RAISE EXCEPTION 'Kuchapisha matangazo ni kazi ya Wizara ya Habari na Mawasiliano.'
      USING ERRCODE = '42501';
  END IF;
  NEW.published := false;
  NEW.review_note := NULL;
  NEW.reviewed_at := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_announcement_workflow ON public.announcements;
CREATE TRIGGER guard_announcement_workflow
BEFORE INSERT OR UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.guard_announcement_workflow();

REVOKE ALL ON FUNCTION public.guard_announcement_workflow() FROM PUBLIC;

-- ===== Hifadhi: picha na PDF za matangazo =====
-- Viongozi hupakia chini ya announcements/<user_id>/ kwenye bucket iliyopo.
DROP POLICY IF EXISTS "Leaders upload announcement assets" ON storage.objects;
CREATE POLICY "Leaders upload announcement assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'site-assets'
  AND public.has_role(auth.uid(), 'leader')
  AND (storage.foldername(name))[1] = 'announcements'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

COMMENT ON COLUMN public.announcements.author_department_id IS
  'Wizara iliyotuma tangazo; Wizara ya Habari na Mawasiliano ndiyo inayochapisha.';
COMMENT ON COLUMN public.announcements.status IS
  'draft | pending | published | rejected. `published` husawazishwa na hii.';
COMMENT ON COLUMN public.announcements.announcement_date IS
  'Tarehe rasmi ya tangazo inayoonyeshwa kwa umma.';

-- ===== supabase/migrations/20261021110000_leader_page_ownership.sql =====
-- Umiliki wa ukurasa wa kiongozi.
--
-- Kila kiongozi aliyeidhinishwa huhusishwa na wasifu wake wa umma
-- (`leaders.user_id`) na wizara yake (`leaders.department_id`), ili aone na
-- kuhariri ukurasa wake mwenyewe.
--
-- MUHIMU: migrasheni hii LAZIMA itumike kabla ya
-- `20261021120000_ministry_workspace.sql`, ambayo `is_cabinet()` na
-- `my_position()` hutegemea `leaders.user_id`. Bila safu hiyo migrasheni ile
-- hushindwa na meza zake zote hukosekana.

ALTER TABLE public.leaders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES public.departments (id) ON DELETE SET NULL;

-- Akaunti moja = wasifu mmoja. Sehemu ya kipekee huruhusu `user_id` kuwa NULL
-- kwa wasifu wa zamani wasio na mmiliki.
CREATE UNIQUE INDEX IF NOT EXISTS leaders_user_id_key
  ON public.leaders (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leaders_department ON public.leaders (department_id);

-- Kiongozi husoma wasifu wake hata kabla ya kuchapishwa.
DROP POLICY IF EXISTS "Leaders view own page" ON public.leaders;
CREATE POLICY "Leaders view own page"
ON public.leaders FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Kiongozi huhariri wasifu wake mwenyewe.
DROP POLICY IF EXISTS "Leaders update own page" ON public.leaders;
CREATE POLICY "Leaders update own page"
ON public.leaders FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Kiongozi aliyeidhinishwa huunda ukurasa wake mwenyewe, ukiwa umefungwa
-- (`published = false`) hadi menejimenti iuchapishe. Hii huruhusu ukurasa wake
-- kuonekana bila kuhitaji ufunguo wa seva.
-- Wizara huthibitishwa kwa `user_roles` badala ya `my_department_id()`, ambayo
-- hufafanuliwa kwenye migrasheni inayofuata.
DROP POLICY IF EXISTS "Leaders create own page" ON public.leaders;
CREATE POLICY "Leaders create own page"
ON public.leaders FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND published = false
  AND department_id IS NOT NULL
  AND department_id = (
    SELECT r.department_id FROM public.user_roles r
    WHERE r.user_id = auth.uid() AND r.role = 'leader'
    LIMIT 1
  )
);

-- Safu nyeti hubaki kwa menejimenti: kiongozi hawezi kujipa cheo kipya,
-- kubadilisha wizara, au kujichapisha bila idhini.
CREATE OR REPLACE FUNCTION public.leaders_guard_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- `auth.uid()` ni NULL kwa service_role (seva) na anon. Anon hawezi kuandika
  -- `leaders` hata hivyo (hakuna sera), hivyo hii huruhusu seva pekee.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.department_id IS DISTINCT FROM OLD.department_id
     OR NEW.slug IS DISTINCT FROM OLD.slug
     OR NEW.position IS DISTINCT FROM OLD.position
     OR NEW.published IS DISTINCT FROM OLD.published
     OR NEW.sort_order IS DISTINCT FROM OLD.sort_order THEN
    RAISE EXCEPTION 'Safu hizi zinahifadhiwa na menejimenti.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leaders_guard_columns ON public.leaders;
CREATE TRIGGER leaders_guard_columns
BEFORE UPDATE ON public.leaders
FOR EACH ROW EXECUTE FUNCTION public.leaders_guard_columns();

-- Kiongozi hawezi kujipa cheo anachokitaka: cheo huchukuliwa kutoka ombi lake
-- lililoidhinishwa. Hii hufunga ughushi wa `position` kwenye uundaji wa ukurasa.
-- `SECURITY DEFINER` ni muhimu: RLS ya `leader_applications` huzuia kiongozi
-- kusoma maombi yote, hivyo bila hii utafutaji hurudisha tupu na kiongozi
-- hushindwa kuunda ukurasa wake.
CREATE OR REPLACE FUNCTION public.leaders_force_position()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  approved_position text;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  SELECT a.position INTO approved_position
  FROM public.leader_applications a
  WHERE a.approved_user_id = NEW.user_id AND a.status = 'approved'
  LIMIT 1;
  IF approved_position IS NULL THEN
    RAISE EXCEPTION 'Hakuna ombi lililoidhinishwa kwa akaunti hii.';
  END IF;
  NEW.position := approved_position;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leaders_force_position ON public.leaders;
CREATE TRIGGER leaders_force_position
BEFORE INSERT ON public.leaders
FOR EACH ROW EXECUTE FUNCTION public.leaders_force_position();

-- Kiongozi husoma ombi lake mwenyewe ili mfumo umpatie ukurasa wake hata kama
-- safu `user_id` haijawekwa (mfano kabla ya uthibitisho kukamilika).
-- SECURITY DEFINER huhakikisha mstari wake pekee hurudishwa.
CREATE OR REPLACE FUNCTION public.my_leader_application()
RETURNS TABLE (
  full_name text,
  "position" text,
  phone text,
  department_id uuid,
  status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.full_name, a.position, a.phone, a.department_id, a.status
  FROM public.leader_applications a
  WHERE a.approved_user_id = auth.uid()
  ORDER BY a.updated_at DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.my_leader_application() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_leader_application() TO authenticated;

-- Ombi jipya lazima lielekee wizara inayofanya kazi, na lianze kama `pending`.
-- Uthibitisho huu hufanyika hapa, sio kwenye kienyeji (browser) pekee.
CREATE OR REPLACE FUNCTION public.validate_leader_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.departments d WHERE d.id = NEW.department_id AND d.active
  ) THEN
    RAISE EXCEPTION 'Wizara uliyochagua haipatikani.';
  END IF;
  IF NEW.status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'Ombi jipya huanza kama linasubiri idhini.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_leader_application ON public.leader_applications;
CREATE TRIGGER validate_leader_application
BEFORE INSERT ON public.leader_applications
FOR EACH ROW EXECUTE FUNCTION public.validate_leader_application();

-- Kiongozi hupakia picha yake mwenyewe chini ya `leaders/<user_id>/`. Bila hii,
-- RLS ya bucket ya `site-assets` (admin pekee) humzuia kupakia picha.
DROP POLICY IF EXISTS "Leaders upload own photo" ON storage.objects;
CREATE POLICY "Leaders upload own photo"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'site-assets'
  AND (storage.foldername(name))[1] = 'leaders'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

DROP POLICY IF EXISTS "Leaders update own photo" ON storage.objects;
CREATE POLICY "Leaders update own photo"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'site-assets'
  AND (storage.foldername(name))[1] = 'leaders'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

DROP POLICY IF EXISTS "Leaders delete own photo" ON storage.objects;
CREATE POLICY "Leaders delete own photo"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'site-assets'
  AND (storage.foldername(name))[1] = 'leaders'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- ===== supabase/migrations/20261021120000_ministry_workspace.sql =====
-- Paneli ya wizara: ripoti za wiki, mawasiliano ya ndani, na historia ya hatua.
--
-- Sheria kuu:
--  * Kila wizara huwasilisha ripoti ya wiki kwa menejimenti; Rais na Waziri Mkuu
--    (Katibu Mkuu) huona ripoti za wizara zote.
--  * Viongozi huwasiliana kwa mfumo: waziri -> waziri mkuu, na waziri -> wizara
--    ya habari kuhusu matangazo.
--  * Kila mabadiliko ya hatua (status) huhifadhiwa ili mwanafunzi aone hatua
--    zote, na kiongozi aone historia ya ombi la wizara yake.

-- ===== Nyadhifa =====
-- Nyadhifa za kitaifa zinazohusika na ufuatiliaji wa wizara zote.
CREATE OR REPLACE FUNCTION public.is_cabinet(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.leaders l
    WHERE l.user_id = _user_id
      AND l.position IN ('Rais', 'Makamu wa Rais', 'Katibu Mkuu', 'Naibu Katibu Mkuu')
  );
$$;

REVOKE ALL ON FUNCTION public.is_cabinet(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_cabinet(uuid) TO authenticated;

-- Nyadhifa ya mtumiaji aliyeingia (kutoka wasifu wake).
CREATE OR REPLACE FUNCTION public.my_position()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.position FROM public.leaders l
  WHERE l.user_id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.my_position() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_position() TO authenticated;

-- ===== Historia ya hatua za maombi =====
CREATE TABLE IF NOT EXISTS public.request_stage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('mikopo', 'changamoto', 'idara', 'misiba')),
  status text NOT NULL,
  note text,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stage_history_request
  ON public.request_stage_history (request_id, created_at DESC);

GRANT SELECT, INSERT ON public.request_stage_history TO authenticated;
GRANT ALL ON public.request_stage_history TO service_role;
ALTER TABLE public.request_stage_history ENABLE ROW LEVEL SECURITY;

-- Wizara husoma historia ya maombi ya wizara yake; menejimenti husoma yote.
DROP POLICY IF EXISTS "Ministry reads own stage history" ON public.request_stage_history;
CREATE POLICY "Ministry reads own stage history"
ON public.request_stage_history FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR actor_id = auth.uid()
  OR public.is_cabinet(auth.uid())
  OR (
    actor_department_id IS NOT NULL
    AND actor_department_id = public.my_department_id()
  )
);

DROP POLICY IF EXISTS "Staff records stage history" ON public.request_stage_history;
CREATE POLICY "Staff records stage history"
ON public.request_stage_history FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'leader')
);

-- ===== Ripoti za wiki za wizara =====
CREATE TABLE IF NOT EXISTS public.ministry_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  week_start date NOT NULL,
  summary text NOT NULL,
  challenges text,
  next_week text,
  requests_handled int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_ministry_report_week
  ON public.ministry_reports (department_id, week_start);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ministry_reports TO authenticated;
GRANT ALL ON public.ministry_reports TO service_role;
ALTER TABLE public.ministry_reports ENABLE ROW LEVEL SECURITY;

-- Wizara husoma ripoti zake; Rais/Waziri Mkuu/menejimenti husoma zote.
DROP POLICY IF EXISTS "Ministry reads reports" ON public.ministry_reports;
CREATE POLICY "Ministry reads reports"
ON public.ministry_reports FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.is_cabinet(auth.uid())
  OR department_id = public.my_department_id()
);

DROP POLICY IF EXISTS "Ministry writes own reports" ON public.ministry_reports;
CREATE POLICY "Ministry writes own reports"
ON public.ministry_reports FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR department_id = public.my_department_id()
);

DROP POLICY IF EXISTS "Ministry updates own reports" ON public.ministry_reports;
CREATE POLICY "Ministry updates own reports"
ON public.ministry_reports FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR department_id = public.my_department_id()
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR department_id = public.my_department_id()
);

-- Wizara haiwezi kubadili wizara ya ripoti yake.
CREATE OR REPLACE FUNCTION public.guard_ministry_report()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  -- Kiongozi huripoti kwa niaba ya wizara yake pekee.
  NEW.department_id := public.my_department_id();
  NEW.author_id := auth.uid();
  IF NEW.department_id IS NULL THEN
    RAISE EXCEPTION 'Akaunti yako haijaunganishwa na wizara.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_ministry_report ON public.ministry_reports;
CREATE TRIGGER guard_ministry_report
BEFORE INSERT OR UPDATE ON public.ministry_reports
FOR EACH ROW EXECUTE FUNCTION public.guard_ministry_report();

REVOKE ALL ON FUNCTION public.guard_ministry_report() FROM PUBLIC;

-- ===== Mawasiliano ya ndani (viongozi kwa viongozi) =====
CREATE TABLE IF NOT EXISTS public.internal_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  recipient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  channel text NOT NULL DEFAULT 'direct' CHECK (channel IN ('direct', 'news', 'cabinet')),
  subject text NOT NULL,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_internal_messages_recipient
  ON public.internal_messages (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_internal_messages_news
  ON public.internal_messages (channel, recipient_department_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.internal_messages TO authenticated;
GRANT ALL ON public.internal_messages TO service_role;
ALTER TABLE public.internal_messages ENABLE ROW LEVEL SECURITY;

-- Mtumaji na mpokeaji huona ujumbe; wizara ya habari huona channel ya 'news';
-- Rais/Waziri Mkuu/menejimenti huona channel ya 'cabinet'.
DROP POLICY IF EXISTS "Participants read messages" ON public.internal_messages;
CREATE POLICY "Participants read messages"
ON public.internal_messages FOR SELECT TO authenticated
USING (
  sender_id = auth.uid()
  OR recipient_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR (channel = 'news' AND public.is_news_ministry(auth.uid()))
  OR (
    channel = 'news'
    AND recipient_department_id IS NOT NULL
    AND recipient_department_id = public.my_department_id()
  )
  OR (channel = 'cabinet' AND public.is_cabinet(auth.uid()))
);

DROP POLICY IF EXISTS "Staff send messages" ON public.internal_messages;
CREATE POLICY "Staff send messages"
ON public.internal_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND (public.has_role(auth.uid(), 'leader') OR public.has_role(auth.uid(), 'admin'))
);

-- Mpokeaji pekee anaweza kuweka alama ya kusomwa.
DROP POLICY IF EXISTS "Recipient marks read" ON public.internal_messages;
CREATE POLICY "Recipient marks read"
ON public.internal_messages FOR UPDATE TO authenticated
USING (recipient_id = auth.uid())
WITH CHECK (recipient_id = auth.uid());

-- Mtumaji na wizara yake huhifadhiwa kutoka akaunti, si kutoka browser.
CREATE OR REPLACE FUNCTION public.guard_internal_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.sender_id := auth.uid();
  NEW.sender_department_id := public.my_department_id();
  -- Wizara ya habari huhifadhi ujumbe wa matangazo kwenye kikasha chake.
  IF NEW.channel = 'news' THEN
    SELECT d.id INTO NEW.recipient_department_id
    FROM public.departments d WHERE d.slug = 'habari' LIMIT 1;
    NEW.recipient_id := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_internal_message ON public.internal_messages;
CREATE TRIGGER guard_internal_message
BEFORE INSERT ON public.internal_messages
FOR EACH ROW EXECUTE FUNCTION public.guard_internal_message();

REVOKE ALL ON FUNCTION public.guard_internal_message() FROM PUBLIC;

-- ===== Historia ya hatua: rekodi kila mabadiliko ya status =====
CREATE OR REPLACE FUNCTION public.log_request_stage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  kind_name text;
BEGIN
  kind_name := CASE TG_TABLE_NAME
    WHEN 'loan_requests' THEN 'mikopo'
    WHEN 'challenges' THEN 'changamoto'
    WHEN 'department_submissions' THEN 'idara'
    WHEN 'deaths' THEN 'misiba'
    ELSE NULL
  END;
  IF kind_name IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.request_stage_history (request_id, kind, status, note, actor_id, actor_department_id)
    VALUES (NEW.id, kind_name, COALESCE(NEW.status, 'pending'), NULL, auth.uid(), public.my_department_id());
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.request_stage_history (request_id, kind, status, note, actor_id, actor_department_id)
    VALUES (NEW.id, kind_name, NEW.status, NULL, auth.uid(), public.my_department_id());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS log_loan_stage ON public.loan_requests;
CREATE TRIGGER log_loan_stage
AFTER INSERT OR UPDATE ON public.loan_requests
FOR EACH ROW EXECUTE FUNCTION public.log_request_stage();

DROP TRIGGER IF EXISTS log_challenge_stage ON public.challenges;
CREATE TRIGGER log_challenge_stage
AFTER INSERT OR UPDATE ON public.challenges
FOR EACH ROW EXECUTE FUNCTION public.log_request_stage();

DROP TRIGGER IF EXISTS log_submission_stage ON public.department_submissions;
CREATE TRIGGER log_submission_stage
AFTER INSERT OR UPDATE ON public.department_submissions
FOR EACH ROW EXECUTE FUNCTION public.log_request_stage();

REVOKE ALL ON FUNCTION public.log_request_stage() FROM PUBLIC;

COMMENT ON TABLE public.ministry_reports IS
  'Ripoti ya wiki ya wizara; Rais na Waziri Mkuu huona za wizara zote.';
COMMENT ON TABLE public.internal_messages IS
  'Mawasiliano ya ndani ya viongozi: waziri -> waziri mkuu, na waziri -> wizara ya habari.';
COMMENT ON TABLE public.request_stage_history IS
  'Historia ya hatua za ombi; mwanafunzi na kiongozi huona hatua zote.';

-- ===== supabase/migrations/20261021140000_enable_mum_ai.sql =====
-- Washa MUMSO AI. Widget hufanya kazi bila ufunguo wowote (Pollinations),
-- kwa hivyo huduma hii inapaswa kuwa washwa kwa default.
UPDATE public.service_status SET enabled = true WHERE key = 'ai';

-- ===== supabase/migrations/20261021160000_leader_stationery_workspace.sql =====
-- Kituo cha kazi cha viongozi: kufuatilia wanafunzi, ujumbe, nyaraka na idhini.
--
-- Sheria kuu:
--  * Kiongozi hufuatilia wanafunzi na maombi yao kwa namba ya usajili.
--  * Viongozi huwasiliana wenyewe kwa wenyewe na Wizara ya Habari.
--  * Nyaraka (PDF/picha) huambatanishwa na ujumbe na huhifadhiwa kwenye historia.
--  * Ombi la mwanafunzi huwasilishwa kwa Wizara ya Habari kwa idhini, na hali
--    yake (submitted/pending/approved/rejected) hubaki wazi kwa wote.
--  * Kila hatua hurekodiwa kwenye request_stage_history; hakuna kinachofutwa.

-- ===== Wizara ya Habari na Mawasiliano =====
-- Kiongozi wa wizara hii ndiye anayechapisha matangazo na kuidhinisha maombi.
INSERT INTO public.departments (name, slug, description, sort_order)
VALUES (
  'Idara ya Habari na Mawasiliano',
  'habari',
  'Uratibu wa matangazo, habari na mawasiliano rasmi ya MUMSO.',
  90
)
ON CONFLICT (slug) DO NOTHING;

-- ===== Nyaraka zinazoambatana na ujumbe =====
CREATE TABLE IF NOT EXISTS public.message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.internal_messages(id) ON DELETE CASCADE,
  file_url text NOT NULL,
  file_name text NOT NULL,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_message_attachments_message
  ON public.message_attachments (message_id, created_at);

GRANT SELECT, INSERT ON public.message_attachments TO authenticated;
GRANT ALL ON public.message_attachments TO service_role;
ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;

/**
 * Je, mtumiaji aliyeingia anaweza kuona ujumbe huu?
 * Hurudisha true kwa mtumaji, mpokeaji, menejimenti, wizara ya habari na baraza.
 */
CREATE OR REPLACE FUNCTION public.can_read_message(_message_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.internal_messages m
    WHERE m.id = _message_id
      AND (
        m.sender_id = auth.uid()
        OR m.recipient_id = auth.uid()
        OR public.has_role(auth.uid(), 'admin')
        OR (m.channel = 'news' AND public.is_news_ministry(auth.uid()))
        OR (m.channel = 'news' AND m.recipient_department_id = public.my_department_id())
        OR (m.channel = 'cabinet' AND public.is_cabinet(auth.uid()))
      )
  );
$$;

REVOKE ALL ON FUNCTION public.can_read_message(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_message(uuid) TO authenticated;

DROP POLICY IF EXISTS "Participants read attachments" ON public.message_attachments;
CREATE POLICY "Participants read attachments"
ON public.message_attachments FOR SELECT TO authenticated
USING (public.can_read_message(message_id));

DROP POLICY IF EXISTS "Senders attach files" ON public.message_attachments;
CREATE POLICY "Senders attach files"
ON public.message_attachments FOR INSERT TO authenticated
WITH CHECK (
  uploaded_by = auth.uid()
  AND (public.has_role(auth.uid(), 'leader') OR public.has_role(auth.uid(), 'admin'))
);

-- Mmiliki huhifadhiwa kutoka akaunti, si kutoka browser.
CREATE OR REPLACE FUNCTION public.guard_message_attachment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.uploaded_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_message_attachment ON public.message_attachments;
CREATE TRIGGER guard_message_attachment
BEFORE INSERT ON public.message_attachments
FOR EACH ROW EXECUTE FUNCTION public.guard_message_attachment();

REVOKE ALL ON FUNCTION public.guard_message_attachment() FROM PUBLIC;

-- ===== Maombi ya idhini (kiongozi -> Wizara ya Habari) =====
CREATE TABLE IF NOT EXISTS public.request_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'mengine'
    CHECK (kind IN ('mikopo', 'changamoto', 'idara', 'misiba', 'mengine')),
  request_id uuid,
  registration_number text,
  student_name text,
  title text NOT NULL,
  summary text,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'pending', 'approved', 'rejected')),
  submitted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  submitted_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  target_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_request_approvals_status
  ON public.request_approvals (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_request_approvals_submitter
  ON public.request_approvals (submitted_by, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.request_approvals TO authenticated;
GRANT ALL ON public.request_approvals TO service_role;
ALTER TABLE public.request_approvals ENABLE ROW LEVEL SECURITY;

-- Mwombaji, wizara inayohusika, Wizara ya Habari na menejimenti huona ombi.
DROP POLICY IF EXISTS "Parties read approval requests" ON public.request_approvals;
CREATE POLICY "Parties read approval requests"
ON public.request_approvals FOR SELECT TO authenticated
USING (
  submitted_by = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.is_news_ministry(auth.uid())
  OR public.is_cabinet(auth.uid())
  OR submitted_department_id = public.my_department_id()
  OR target_department_id = public.my_department_id()
);

DROP POLICY IF EXISTS "Leaders submit approval requests" ON public.request_approvals;
CREATE POLICY "Leaders submit approval requests"
ON public.request_approvals FOR INSERT TO authenticated
WITH CHECK (
  submitted_by = auth.uid()
  AND (public.has_role(auth.uid(), 'leader') OR public.has_role(auth.uid(), 'admin'))
);

-- Mwombaji huhariri ombi lake tu; mwisho wa idhini ni wa Wizara ya Habari.
DROP POLICY IF EXISTS "Owners update approval requests" ON public.request_approvals;
CREATE POLICY "Owners update approval requests"
ON public.request_approvals FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.is_news_ministry(auth.uid())
  OR submitted_by = auth.uid()
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.is_news_ministry(auth.uid())
  OR submitted_by = auth.uid()
);

-- Mwombaji huhifadhiwa kutoka akaunti, na hali hurudi nyuma kwa idhini pekee.
CREATE OR REPLACE FUNCTION public.guard_request_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.submitted_by := auth.uid();
    NEW.submitted_department_id := public.my_department_id();
    NEW.status := 'submitted';
    NEW.decided_by := NULL;
    NEW.decided_at := NULL;
    RETURN NEW;
  END IF;

  -- Menejimenti na Wizara ya Habari huruhusiwa kuamua.
  IF public.has_role(auth.uid(), 'admin') OR public.is_news_ministry(auth.uid()) THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status IN ('approved', 'rejected') THEN
      NEW.decided_by := auth.uid();
      NEW.decided_at := now();
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  -- Mwombaji hawezi kuidhinisha ombi lake wala kubadili mmiliki.
  NEW.submitted_by := OLD.submitted_by;
  NEW.submitted_department_id := OLD.submitted_department_id;
  NEW.decided_by := OLD.decided_by;
  NEW.decided_at := OLD.decided_at;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('submitted', 'pending') THEN
    RAISE EXCEPTION 'Kuidhinisha ombi ni kazi ya Wizara ya Habari na Mawasiliano.'
      USING ERRCODE = '42501';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_request_approval ON public.request_approvals;
CREATE TRIGGER guard_request_approval
BEFORE INSERT OR UPDATE ON public.request_approvals
FOR EACH ROW EXECUTE FUNCTION public.guard_request_approval();

REVOKE ALL ON FUNCTION public.guard_request_approval() FROM PUBLIC;

-- ===== Hifadhi: nyaraka za ujumbe na maombi =====
-- Kila mtumiaji hupakia chini ya messages/<user_id>/ pekee.
DROP POLICY IF EXISTS "Leaders upload message files" ON storage.objects;
CREATE POLICY "Leaders upload message files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'site-assets'
  AND public.has_role(auth.uid(), 'leader')
  AND (storage.foldername(name))[1] = 'messages'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- ===== Ufuatiliaji wa mwanafunzi kwa kiongozi =====
/**
 * Taarifa za mwanafunzi, maombi yake yote na hatua iliyofikiwa.
 * Hurudisha JSON moja; hupatikana kwa viongozi na menejimenti pekee.
 */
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
BEGIN
  IF NOT (public.has_role(auth.uid(), 'leader') OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Ufuatiliaji wa wanafunzi ni kazi ya viongozi.'
      USING ERRCODE = '42501';
  END IF;

  IF reg IS NULL OR length(reg) < 3 THEN
    RETURN NULL;
  END IF;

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

        UNION ALL

        SELECT jsonb_build_object(
          'kind', 'changamoto',
          'id', r.id,
          'title', COALESCE(r.challenge_type, 'Changamoto'),
          'status', COALESCE(r.status, 'pending'),
          'description', r.description,
          'created_at', r.created_at,
          'department_id', NULL
        )
        FROM public.challenges r
        WHERE upper(r.registration_number) = reg
      ) all_requests
    ), '[]'::jsonb),
    'history', COALESCE((
      SELECT jsonb_agg(to_jsonb(h) ORDER BY h.created_at)
      FROM public.request_stage_history h
      WHERE h.request_id IN (
        SELECT r.id FROM public.department_submissions r
        WHERE upper(r.registration_number) = reg
        UNION ALL
        SELECT r.id FROM public.loan_requests r
        WHERE upper(r.registration_number) = reg
        UNION ALL
        SELECT r.id FROM public.challenges r
        WHERE upper(r.registration_number) = reg
      )
    ), '[]'::jsonb),
    'approvals', COALESCE((
      SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC)
      FROM public.request_approvals a
      WHERE upper(COALESCE(a.registration_number, '')) = reg
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.student_overview(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_overview(text) TO authenticated;

/**
 * Orodha ya viongozi wengine kwa mawasiliano ya moja kwa moja.
 * Haionyeshi barua pepe wala namba za simu za faragha.
 */
CREATE OR REPLACE FUNCTION public.leader_directory()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  "position" text,
  department_id uuid,
  department_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.user_id, l.full_name, l.position, l.department_id, d.name
  FROM public.leaders l
  LEFT JOIN public.departments d ON d.id = l.department_id
  WHERE l.user_id IS NOT NULL
    AND l.user_id <> COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    AND (public.has_role(auth.uid(), 'leader') OR public.has_role(auth.uid(), 'admin'))
  ORDER BY d.name NULLS LAST, l.full_name;
$$;

REVOKE ALL ON FUNCTION public.leader_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.leader_directory() TO authenticated;

-- ===== Historia: rekodi maombi ya idhini pia =====
CREATE OR REPLACE FUNCTION public.log_approval_stage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- request_stage_history huruhusu aina nne pekee; 'mengine' huchukuliwa kama 'idara'.
  history_kind text := CASE WHEN NEW.kind = 'mengine' THEN 'idara' ELSE NEW.kind END;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.request_stage_history
      (request_id, kind, status, note, actor_id, actor_department_id)
    VALUES (NEW.id, history_kind, NEW.status, NEW.title, auth.uid(), public.my_department_id());
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.request_stage_history
      (request_id, kind, status, note, actor_id, actor_department_id)
    VALUES (NEW.id, history_kind, NEW.status, COALESCE(NEW.decision_note, NEW.title),
            auth.uid(), public.my_department_id());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS log_approval_stage ON public.request_approvals;
CREATE TRIGGER log_approval_stage
AFTER INSERT OR UPDATE ON public.request_approvals
FOR EACH ROW EXECUTE FUNCTION public.log_approval_stage();

REVOKE ALL ON FUNCTION public.log_approval_stage() FROM PUBLIC;

COMMENT ON TABLE public.request_approvals IS
  'Ombi la mwanafunzi lililowasilishwa na kiongozi kwa Wizara ya Habari kwa idhini.';
COMMENT ON TABLE public.message_attachments IS
  'Nyaraka (PDF/picha) zinazoambatana na ujumbe wa viongozi.';
COMMENT ON FUNCTION public.student_overview(text) IS
  'Taarifa za mwanafunzi, maombi yake na historia ya hatua kwa viongozi.';

-- ===== supabase/migrations/20261202130000_department_leader_workspace.sql =====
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

COMMIT;
