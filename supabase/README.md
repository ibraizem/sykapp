# Supabase setup

The browser app only uses the project's public URL and publishable key. Applying
database migrations requires an authenticated Supabase CLI session and the
project's database password; neither can be derived from the browser key.

## Apply migrations to the hosted project

From the repository root, run these commands in a terminal and complete the
Supabase CLI prompts locally:

```sh
npx supabase login
npx supabase link --project-ref yjjesmfzmmzxwlrynmwr
npx supabase db push --linked
```

Apply the migrations in timestamp order. In particular, the CRM and client
account migrations depend on the initial tables and admin policies:

1. `20261205174720_create_contacts_table.sql`
2. `20261205175109_revoke_contacts_read_write.sql`
3. `20261205180907_create_admin_content_access.sql`
4. `20261205181017_protect_site_content_audit_fields.sql`
5. `20261206170000_create_contact_crm.sql`
6. `20261206180000_create_customer_accounts_and_qr_analytics.sql`

The first four migrations create and secure `contacts`, `admin_users`,
`site_content`, and the public `site-media` bucket, and insert the initial empty
site-content payload. The CRM migration adds admin-only notes, tags, status and
follow-up metadata without changing the original, append-only contact records.
The last migration adds client profiles and aggregate QR campaign visit counts.
It does not collect purchases or associate products with a customer.

## Client magic-link access

The `/compte` page creates and signs in **customer** accounts with an emailed
magic link. In the hosted project's **Authentication → Settings**, enable
email sign-in and allow new sign-ups for this client flow. Add the deployed
site's `/compte` URL to the redirect URL allow-list. The local
`auth.enable_signup` setting in `config.jsonc` only affects a local Supabase
stack.

This does not grant administrator access: admin permissions still require an
explicit row in `public.admin_users`, and the `/admin` page has no sign-up
flow. Do not insert customer IDs into `admin_users`. Use a production SMTP
provider in the hosted project for reliable magic-link delivery.

The QR campaign number counts page loads, including direct visits and reloads;
it is not a verified unique-scan count. Purchase/article attribution requires a
future integration with the shop's order data.

## Create and activate the administrator

1. In Supabase Dashboard, go to **Authentication → Users** and create the user
   `ibrahimizem2@gmail.com`. Mark the email as confirmed there so login does not
   depend on an email confirmation link.
2. In the Supabase SQL Editor, run:

```sql
INSERT INTO public.admin_users (user_id)
SELECT id
FROM auth.users
WHERE lower(email) = lower('ibrahimizem2@gmail.com')
ON CONFLICT (user_id) DO NOTHING;
```

The SQL grants admin access only if the Auth user already exists; it does not
create an Auth user or set a password. The application has no public sign-up
flow. Disable **Allow new users to sign up** in the hosted project's
Authentication settings as well; `enable_signup = false` in `config.jsonc`
applies only to a local Supabase stack.

After confirming the SQL inserted one row, sign in at `/admin`.

## Redirect URLs

For local development, allow `http://localhost:5173/**` and
`http://127.0.0.1:5173/**` in Supabase Auth URL Configuration. For production,
set the Site URL to the deployed site and allow its `/admin` and `/compte`
URLs for authentication redirects.
