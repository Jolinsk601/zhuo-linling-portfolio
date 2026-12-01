begin;

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  excerpt text,
  body_html text not null,
  cover_url text,
  category text,
  tags text[] not null default '{}',
  status text not null default 'draft',
  published_at timestamptz,
  author_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_status_check check (status in ('draft', 'published')),
  constraint articles_slug_check check (
    char_length(slug) between 1 and 100
    and slug = lower(slug)
    and slug !~ '[[:space:]/?#]'
  ),
  constraint articles_title_check check (char_length(trim(title)) between 1 and 180),
  constraint articles_excerpt_check check (excerpt is null or char_length(excerpt) <= 360),
  constraint articles_body_check check (char_length(trim(body_html)) > 0),
  constraint articles_publish_date_check check (
    status <> 'published' or published_at is not null
  )
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at
before update on public.articles
for each row execute function public.set_updated_at();

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.site_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to authenticated;

alter table public.site_admins enable row level security;
alter table public.site_admins force row level security;
alter table public.articles enable row level security;
alter table public.articles force row level security;

drop policy if exists site_admins_read_own on public.site_admins;
create policy site_admins_read_own
on public.site_admins
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists articles_public_read on public.articles;
create policy articles_public_read
on public.articles
for select
to anon, authenticated
using (
  status = 'published'
  and published_at <= now()
);

drop policy if exists articles_admin_all on public.articles;
create policy articles_admin_all
on public.articles
for all
to authenticated
using ((select public.is_site_admin()))
with check (
  (select public.is_site_admin())
  and author_id = (select auth.uid())
);

create index if not exists articles_published_at_idx
on public.articles (published_at desc, id desc)
where status = 'published';

create index if not exists articles_admin_status_updated_idx
on public.articles (status, updated_at desc);

revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;

revoke all on public.articles from anon, authenticated;
grant select (
  id, slug, title, excerpt, body_html, cover_url,
  category, tags, status, published_at, created_at, updated_at
) on public.articles to anon;
grant select, insert, update on public.articles to authenticated;
grant usage, select on sequence public.articles_id_seq to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'article-images',
  'article-images',
  true,
  8388608,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

drop policy if exists article_images_public_read on storage.objects;
create policy article_images_public_read
on storage.objects
for select
to public
using (bucket_id = 'article-images');

drop policy if exists article_images_admin_insert on storage.objects;
create policy article_images_admin_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'article-images'
  and (select public.is_site_admin())
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists article_images_admin_update on storage.objects;
create policy article_images_admin_update
on storage.objects
for update
to authenticated
using (
  bucket_id = 'article-images'
  and (select public.is_site_admin())
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'article-images'
  and (select public.is_site_admin())
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

commit;
