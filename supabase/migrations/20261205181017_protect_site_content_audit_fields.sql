/*
# Protect site content audit timestamp

1. Modified Tables
- `site_content`: authenticated administrators may write only `id` and `payload`.
- `updated_at` is now maintained automatically by the database on every update.

2. Security
- Revoke broad INSERT and UPDATE table privileges from authenticated users.
- Grant only INSERT (id, payload) and UPDATE (payload).
- The trigger function is not remotely executable.
*/

CREATE OR REPLACE FUNCTION public.set_site_content_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS site_content_updated_at ON public.site_content;
CREATE TRIGGER site_content_updated_at
BEFORE UPDATE ON public.site_content
FOR EACH ROW
EXECUTE FUNCTION public.set_site_content_updated_at();

REVOKE INSERT, UPDATE ON public.site_content FROM authenticated;
GRANT INSERT (id, payload) ON public.site_content TO authenticated;
GRANT UPDATE (payload) ON public.site_content TO authenticated;
REVOKE EXECUTE ON FUNCTION public.set_site_content_updated_at() FROM PUBLIC, anon, authenticated;