# Our Wedding Registry — setup guide

This starter is designed for a free GitHub Pages website and a Supabase database.
The public reservation form collects **no email address**. The guest name is optional, so anonymous reservations are supported.

## What is included
- Elegant English-language registry page
- Gift categories, product cards, product images and external shop links
- Optional guest name on reservations; no email field
- One reservation per gift (database-enforced)
- Admin sign-in, gift create/edit/delete, reservation list and release action
- Guest names and reservation records are not publicly readable
- Shared admin account (one Supabase Auth user)

## Important before publishing
The files are a starter project, not a live website yet. You must create the Supabase project and GitHub repository and add your own project URL and public anon key. Never put a Supabase `service_role` key in browser code.

## Step 1 — Create Supabase project
1. Create a free project at https://supabase.com/.
2. Open **SQL Editor → New query**.
3. Copy all contents of `supabase-schema.sql`, paste, and run it.
4. Open **Project Settings → API** (or **Data API**) and copy the Project URL and the `anon` / publishable public key.
5. In `app.js`, replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_PUBLIC_KEY`

## Step 2 — Create the shared admin login
1. In Supabase, open **Authentication → Users → Add user**.
2. Create one email/password account for the two of you. Use a dedicated email address you both control.
3. Open that user and edit their **App Metadata** to add this JSON:
   ```json
   {"role":"registry_admin"}
   ```
   Use App Metadata, not User Metadata. App Metadata is not user-editable by the account holder.
4. Sign in once through the website's Admin button. Do not share the password in chat or commit it to files.

If the Supabase dashboard does not show an App Metadata editor, use the SQL Editor:
```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"registry_admin"}'::jsonb
where email = 'YOUR_ADMIN_EMAIL';
```
Replace the email with the exact admin email. Sign out and sign back in after changing the role so the refreshed token includes it.

## Step 3 — Test before sharing
- Open the site in a private/incognito window.
- Try reserving one demo gift anonymously.
- Try reserving another gift with a name.
- Refresh the page: reserved gifts should remain marked as reserved.
- Open Admin, sign in, and verify that the reservation list shows the guest name or “Reserved anonymously”.
- Release a test reservation from Admin and verify the gift becomes available again.
- Confirm that a logged-out visitor cannot see the reservation list or guest names.

## Step 4 — Publish for free with GitHub Pages
1. Create a GitHub account and a new **public** repository, e.g. `our-wedding-registry`.
2. Upload `index.html`, `styles.css`, and `app.js` to the repository root.
3. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. GitHub will show the public URL after deployment.

The public Supabase anon/publishable key is expected in frontend apps when RLS and policies are correctly configured. Never add a service role key. Keep admin credentials private.

## Privacy note
The guest name is optional. No guest email is collected. Only the authenticated registry admin can read reservation names. The public can see whether a gift is already reserved, but cannot see who reserved it.

This starter does not send confirmation emails. Guests receive an on-screen confirmation only. Since no email is collected, there is no automatic follow-up contact.

## Costs
GitHub Pages and Supabase have free tiers, subject to their current limits and terms. Supabase free projects may pause after inactivity. A custom domain is optional and usually costs extra.
