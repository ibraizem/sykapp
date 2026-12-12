CREATE TABLE IF NOT EXISTS public.customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  first_name text NOT NULL DEFAULT '',
  phone text,
  marketing_consent boolean NOT NULL DEFAULT false,
  signup_source text NOT NULL DEFAULT 'qr_thankyou_card',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_profiles_signup_source CHECK (signup_source = 'qr_thankyou_card')
);

ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customer_profiles FROM anon, authenticated;
GRANT SELECT ON public.customer_profiles TO authenticated;
GRANT UPDATE (first_name, phone, marketing_consent) ON public.customer_profiles TO authenticated;

DROP POLICY IF EXISTS "Customers and admins can read customer profiles" ON public.customer_profiles;
CREATE POLICY "Customers and admins can read customer profiles"
ON public.customer_profiles FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Customers can update their own profile" ON public.customer_profiles;
CREATE POLICY "Customers can update their own profile"
ON public.customer_profiles FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.create_customer_profile_for_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.raw_user_meta_data ->> 'account_type' = 'customer' THEN
    INSERT INTO public.customer_profiles (
      user_id,
      email,
      first_name,
      phone,
      marketing_consent,
      signup_source
    )
    VALUES (
      NEW.id,
      COALESCE(NEW.email, ''),
      COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
      NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
      COALESCE(NEW.raw_user_meta_data ->> 'marketing_consent', 'false') = 'true',
      'qr_thankyou_card'
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS create_customer_profile_after_auth_signup ON auth.users;
CREATE TRIGGER create_customer_profile_after_auth_signup
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.create_customer_profile_for_auth_user();

REVOKE EXECUTE ON FUNCTION public.create_customer_profile_for_auth_user() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_customer_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.customer_profiles
  SET email = COALESCE(NEW.email, '')
  WHERE user_id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_customer_profile_email_after_auth_update ON auth.users;
CREATE TRIGGER sync_customer_profile_email_after_auth_update
AFTER UPDATE OF email ON auth.users
FOR EACH ROW
WHEN (OLD.email IS DISTINCT FROM NEW.email)
EXECUTE FUNCTION public.sync_customer_profile_email();

REVOKE EXECUTE ON FUNCTION public.sync_customer_profile_email() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_customer_profile_updated_at()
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

DROP TRIGGER IF EXISTS customer_profile_updated_at ON public.customer_profiles;
CREATE TRIGGER customer_profile_updated_at
BEFORE UPDATE ON public.customer_profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_customer_profile_updated_at();

REVOKE EXECUTE ON FUNCTION public.set_customer_profile_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.qr_scan_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign text NOT NULL DEFAULT 'qr_thankyou_card',
  scanned_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT qr_scan_events_campaign CHECK (campaign = 'qr_thankyou_card')
);

ALTER TABLE public.qr_scan_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.qr_scan_events FROM anon, authenticated;
GRANT INSERT (campaign) ON public.qr_scan_events TO anon, authenticated;
GRANT SELECT ON public.qr_scan_events TO authenticated;

DROP POLICY IF EXISTS "Visitors can record thank-you QR visits" ON public.qr_scan_events;
CREATE POLICY "Visitors can record thank-you QR visits"
ON public.qr_scan_events FOR INSERT
TO anon, authenticated
WITH CHECK (campaign = 'qr_thankyou_card');

DROP POLICY IF EXISTS "Admins can read QR visit analytics" ON public.qr_scan_events;
CREATE POLICY "Admins can read QR visit analytics"
ON public.qr_scan_events FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));
