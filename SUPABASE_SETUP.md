# Supabase article system setup

The article system is intentionally disconnected until a Supabase project and the single administrator account are created.

## 1. Create the project

Create a Supabase project for `jolinai.com`. In Authentication settings:

- Disable public user sign-ups.
- Keep email/password login enabled.
- Create exactly one administrator user from the Supabase dashboard.

Do not put the service-role key in this repository or any browser file.

## 2. Create the database objects

Run `supabase/migrations/202612010001_articles.sql` in the Supabase SQL editor.

The migration creates:

- `articles` with draft/published state;
- `site_admins` as the write-access allowlist;
- RLS policies for public published reads and administrator-only writes;
- indexes for public article order and the admin list;
- the public `article-images` bucket with administrator-only uploads.

## 3. Register the administrator

Copy the administrator user's UUID from Authentication → Users and run:

```sql
insert into public.site_admins (user_id)
values ('ADMIN_USER_UUID');
```

## 4. Connect the website

In Project Settings → API, copy the project URL and anon/public key into:

`js/supabase-config.js`

```js
export const SUPABASE_URL = "https://PROJECT_REF.supabase.co";
export const SUPABASE_ANON_KEY = "PUBLIC_ANON_KEY";
```

The anon key is designed for browser use. Security is enforced by RLS. Never use the service-role key in the website.

## 5. Verify before production

1. Open `/admin/` and sign in with the administrator account.
2. Save one draft and confirm it does not appear publicly.
3. Publish it and confirm it appears on `/writing/` and the home page.
4. Open the article detail page in a signed-out browser.
5. Confirm a non-admin authenticated user cannot insert or update articles.

Do not change the production deployment until these checks pass on the feature branch.

## 6. Enable AI-generated article metadata

The admin editor can generate a category, 3–5 tags, and a short excerpt from the article title and body. The request runs through the authenticated `article-metadata` Edge Function so the model key is never exposed in browser code.

Set the DeepSeek secret and deploy the function with the Supabase CLI:

```bash
supabase secrets set DEEPSEEK_API_KEY=YOUR_DEEPSEEK_API_KEY
supabase functions deploy article-metadata
```

The function verifies that the caller is signed in and listed in `site_admins` before making a model request.
