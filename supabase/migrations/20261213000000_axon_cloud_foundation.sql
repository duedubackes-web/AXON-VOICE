-- AXON VOICE cloud foundation
-- Safe to apply only after the target Supabase project is confirmed and active.
-- No billing, paid extensions, or external provider credentials are created here.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public, anon, authenticated;

create table if not exists public.axon_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  format text not null default '9:16' check (format in ('9:16', '16:9', '1:1')),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table if not exists public.axon_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.axon_projects(id) on delete set null,
  kind text not null check (kind in ('image', 'audio', 'video', 'subtitle', 'other')),
  storage_bucket text not null default 'axon-private',
  storage_path text not null unique check (storage_path like owner_id::text || '/%'),
  original_filename text not null check (char_length(original_filename) between 1 and 255),
  content_type text not null check (char_length(content_type) <= 120),
  size_bytes bigint not null check (size_bytes between 1 and 20971520),
  sha256 text check (sha256 is null or sha256 ~ '^[a-f0-9]{64}$'),
  rights_basis text not null check (rights_basis in ('owner-created', 'licensed', 'public-domain', 'permission-granted')),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  foreign key (project_id, owner_id) references public.axon_projects(id, owner_id) on delete set null (project_id)
);

create table if not exists public.axon_render_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.axon_projects(id) on delete set null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 100),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  input jsonb not null check (jsonb_typeof(input) = 'object'),
  output jsonb not null default '{}'::jsonb check (jsonb_typeof(output) = 'object'),
  error_code text check (error_code is null or char_length(error_code) <= 80),
  attempts integer not null default 0 check (attempts between 0 and 20),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  unique (owner_id, idempotency_key),
  foreign key (project_id, owner_id) references public.axon_projects(id, owner_id) on delete set null (project_id)
);

create table if not exists public.axon_campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.axon_projects(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'archived')),
  brand_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(brand_snapshot) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (project_id, owner_id) references public.axon_projects(id, owner_id) on delete set null (project_id)
);

create table if not exists public.axon_campaign_revisions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null references public.axon_campaigns(id) on delete cascade,
  revision integer not null check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  approval_status text not null default 'draft' check (approval_status in ('draft', 'approved', 'rejected')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign_id, revision),
  foreign key (campaign_id, owner_id) references public.axon_campaigns(id, owner_id) on delete cascade
);

create index if not exists axon_projects_owner_updated_idx
  on public.axon_projects (owner_id, updated_at desc);
create index if not exists axon_assets_owner_created_idx
  on public.axon_assets (owner_id, created_at desc);
create index if not exists axon_assets_project_idx
  on public.axon_assets (project_id);
create index if not exists axon_render_jobs_owner_created_idx
  on public.axon_render_jobs (owner_id, created_at desc);
create index if not exists axon_render_jobs_status_created_idx
  on public.axon_render_jobs (status, created_at);
create index if not exists axon_campaigns_owner_updated_idx
  on public.axon_campaigns (owner_id, updated_at desc);
create index if not exists axon_campaign_revisions_owner_created_idx
  on public.axon_campaign_revisions (owner_id, created_at desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'axon_projects',
    'axon_assets',
    'axon_campaigns',
    'axon_campaign_revisions'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', table_name);
    execute format('grant all on table public.%I to service_role', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = owner_id)',
      table_name || '_owner_select', table_name
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = owner_id)',
      table_name || '_owner_insert', table_name
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)',
      table_name || '_owner_update', table_name
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = owner_id)',
      table_name || '_owner_delete', table_name
    );
  end loop;
end;
$;

-- Render jobs are created as queued by the client; only a trusted server-side
-- worker (service_role, never shipped to the browser) may change their status.
alter table public.axon_render_jobs enable row level security;
revoke all on table public.axon_render_jobs from anon, authenticated;
grant select, insert, delete on table public.axon_render_jobs to authenticated;
grant all on table public.axon_render_jobs to service_role;
create policy axon_render_jobs_owner_select
  on public.axon_render_jobs for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy axon_render_jobs_owner_insert
  on public.axon_render_jobs for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and status = 'queued'
    and attempts = 0
    and started_at is null
    and finished_at is null
  );
create policy axon_render_jobs_owner_delete
  on public.axon_render_jobs for delete to authenticated
  using ((select auth.uid()) = owner_id);

create trigger axon_projects_set_updated_at
before update on public.axon_projects
for each row execute function private.set_updated_at();

create trigger axon_campaigns_set_updated_at
before update on public.axon_campaigns
for each row execute function private.set_updated_at();

-- Private object storage. Every object path must start with the authenticated user's UUID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'axon-private',
  'axon-private',
  false,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'audio/wav', 'audio/mpeg', 'audio/mp4', 'video/mp4', 'video/webm', 'text/vtt', 'application/json']
)
on conflict (id) do nothing;

create policy "axon_private_objects_select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'axon-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "axon_private_objects_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'axon-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "axon_private_objects_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'axon-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'axon-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "axon_private_objects_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'axon-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
