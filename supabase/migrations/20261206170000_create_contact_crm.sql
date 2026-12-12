CREATE TABLE IF NOT EXISTS public.contact_crm (
  contact_id uuid PRIMARY KEY REFERENCES public.contacts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'to_contact', 'contacted', 'customer', 'archived')),
  tags text[] NOT NULL DEFAULT ARRAY[]::text[],
  notes text NOT NULL DEFAULT '',
  follow_up_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.contact_crm ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.contact_crm FROM anon, authenticated;
GRANT SELECT ON public.contact_crm TO authenticated;
GRANT INSERT (contact_id, status, tags, notes, follow_up_at) ON public.contact_crm TO authenticated;
GRANT UPDATE (status, tags, notes, follow_up_at) ON public.contact_crm TO authenticated;

DROP POLICY IF EXISTS "Admins can read contact CRM details" ON public.contact_crm;
CREATE POLICY "Admins can read contact CRM details"
ON public.contact_crm FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can create contact CRM details" ON public.contact_crm;
CREATE POLICY "Admins can create contact CRM details"
ON public.contact_crm FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update contact CRM details" ON public.contact_crm;
CREATE POLICY "Admins can update contact CRM details"
ON public.contact_crm FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_contact_crm_audit_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS contact_crm_audit_fields ON public.contact_crm;
CREATE TRIGGER contact_crm_audit_fields
BEFORE INSERT OR UPDATE ON public.contact_crm
FOR EACH ROW
EXECUTE FUNCTION public.set_contact_crm_audit_fields();

REVOKE EXECUTE ON FUNCTION public.set_contact_crm_audit_fields() FROM PUBLIC, anon, authenticated;

INSERT INTO public.contact_crm (contact_id)
SELECT id FROM public.contacts
ON CONFLICT (contact_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.initialize_contact_crm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.contact_crm (contact_id)
  VALUES (NEW.id)
  ON CONFLICT (contact_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS initialize_contact_crm_after_insert ON public.contacts;
CREATE TRIGGER initialize_contact_crm_after_insert
AFTER INSERT ON public.contacts
FOR EACH ROW
EXECUTE FUNCTION public.initialize_contact_crm();

REVOKE EXECUTE ON FUNCTION public.initialize_contact_crm() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE VIEW public.contact_crm_list
WITH (security_invoker = true)
AS
SELECT
  c.id,
  c.first_name,
  c.email,
  c.phone,
  c.marketing_consent,
  c.source,
  c.popup_text_version,
  c.created_at,
  COALESCE(crm.status, 'new') AS crm_status,
  COALESCE(crm.tags, ARRAY[]::text[]) AS crm_tags,
  COALESCE(crm.notes, '') AS crm_notes,
  crm.follow_up_at AS crm_follow_up_at,
  crm.updated_at AS crm_updated_at
FROM public.contacts AS c
LEFT JOIN public.contact_crm AS crm ON crm.contact_id = c.id;

GRANT SELECT ON public.contact_crm_list TO authenticated;
