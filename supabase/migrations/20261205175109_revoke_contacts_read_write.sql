/*
# Tighten contacts privileges to insert-only

1. Modified Tables
- `contacts`: revoke SELECT, UPDATE, DELETE from anon and authenticated so the
  only possible client operation is INSERT on the four form columns.
2. Security
- INSERT grant already restricted to (first_name, email, phone, marketing_consent);
  id, source, popup_text_version and created_at stay server-managed.
- RLS insert policy unchanged (validation stays enforced server-side).
*/

REVOKE SELECT, UPDATE, DELETE ON contacts FROM anon;
REVOKE SELECT, UPDATE, DELETE ON contacts FROM authenticated;