/*
# Create contacts table (insert-only, no auth)

1. New Tables
- `contacts`
- `id` (uuid, primary key)
- `first_name` (text, not null) — prénom saisi dans le pop-up
- `email` (text, not null) — adresse e-mail validée côté base
- `phone` (text, nullable) — numéro de téléphone facultatif
- `marketing_consent` (boolean, not null) — case distincte et facultative
- `source` (text, not null, default 'qr_thankyou_card') — origine du contact
- `popup_text_version` (text, not null, default 'v1') — version du texte du pop-up affiché (traçabilité)
- `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `contacts`.
- Grant INSERT only (first_name, email, phone, marketing_consent) to anon + authenticated.
- No SELECT / UPDATE / DELETE for anyone except service_role: visitors can only add, never read or modify.
- INSERT policy validates server-side: non-empty strings, valid email format, consent is boolean.
*/

CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  email text NOT NULL,
  phone text,
  marketing_consent boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'qr_thankyou_card',
  popup_text_version text NOT NULL DEFAULT 'v1',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

GRANT INSERT (first_name, email, phone, marketing_consent) ON contacts TO anon, authenticated;

DROP POLICY IF EXISTS "anon_can_insert_contacts" ON contacts;
CREATE POLICY "anon_can_insert_contacts"
ON contacts FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(trim(first_name)) BETWEEN 1 AND 80
  AND email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  AND (phone IS NULL OR (length(trim(phone)) BETWEEN 6 AND 25))
  AND marketing_consent IN (true, false)
);