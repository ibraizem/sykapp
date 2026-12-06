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

The migrations create and secure `contacts`, `admin_users`, `site_content`, and
the public `site-media` bucket. They also insert the initial empty site-content
payload so the editor can be saved immediately.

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
set the Site URL to the deployed site and allow its `/admin` URL for password
recovery redirects.
