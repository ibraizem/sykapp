/*
# Create secure administration and editable site content

1. New Tables
- `admin_users`
- `user_id` (uuid, primary key) — an authenticated Supabase user explicitly activated as an administrator
- `created_at` (timestamptz) — activation timestamp
- `site_content`
- `id` (text, primary key) — singleton key for the public site configuration
- `payload` (jsonb) — editable texts, links and image URLs used by the landing page
- `updated_at` (timestamptz) — last save timestamp

2. Modified Tables
- `contacts`: authenticated administrators can read contact rows for the dashboard and CSV export. Anonymous visitors remain insert-only.

3. Storage
- Create or update the public `site-media` bucket for published site images.
- Limit uploads to common image formats and 5 MB.
- Only activated administrators can upload, replace or remove files.

4. Security
- Enable RLS on both new tables.
- `admin_users` is readable only by the signed-in user matching the row. It has no client insert policy: activation is deliberately controlled outside the public application.
- Public visitors can read only the published `site_content` row; only activated administrators can create or update it.
- Only activated administrators can read contacts.
- No contact update or delete policy is added, preserving the insert-only collection history.
*/

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.admin_users TO authenticated;

DROP POLICY IF EXISTS "Admins can verify their own access" ON public.admin_users;
CREATE POLICY "Admins can verify their own access"
ON public.admin_users FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.site_content (
  id text PRIMARY KEY DEFAULT 'default',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_content_singleton CHECK (id = 'default')
);

INSERT INTO public.site_content (id, payload)
VALUES ('default', '{}'::jsonb)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_content TO authenticated;

DROP POLICY IF EXISTS "Anyone can read published site content" ON public.site_content;
CREATE POLICY "Anyone can read published site content"
ON public.site_content FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can create site content" ON public.site_content;
CREATE POLICY "Admins can create site content"
ON public.site_content FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update site content" ON public.site_content;
CREATE POLICY "Admins can update site content"
ON public.site_content FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

GRANT SELECT ON public.contacts TO authenticated;

DROP POLICY IF EXISTS "Admins can read contacts" ON public.contacts;
CREATE POLICY "Admins can read contacts"
ON public.contacts FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-media',
  'site-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[];

DROP POLICY IF EXISTS "Anyone can view published site media" ON storage.objects;
CREATE POLICY "Anyone can view published site media"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'site-media');

DROP POLICY IF EXISTS "Admins can upload site media" ON storage.objects;
CREATE POLICY "Admins can upload site media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'site-media'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can update site media" ON storage.objects;
CREATE POLICY "Admins can update site media"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'site-media'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
)
WITH CHECK (
  bucket_id = 'site-media'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can delete site media" ON storage.objects;
CREATE POLICY "Admins can delete site media"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'site-media'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);