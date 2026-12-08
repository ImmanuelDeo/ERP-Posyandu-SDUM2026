-- Additive after single_arca_cloud.sql. Operator-reviewed; no accounts seeded.
-- Existing users fail closed until explicitly approved by trusted operator.
begin;
create table private.operator_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  approved_at timestamptz not null default now(),
  enabled boolean not null default true
);
revoke all on private.operator_accounts from public, anon, authenticated;
-- Historical name retained for RLS compatibility. Means operator approval, NOT mailbox ownership.
create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.operator_accounts a join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and a.enabled
      and u.email = a.username || '@accounts.posyandupintar.invalid'
      and u.email_confirmed_at is not null
  )
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_verified() and exists (
    select 1 from private.admins where user_id = auth.uid()
  )
$$;
revoke all on function public.is_verified(), public.is_admin() from public, anon;
grant execute on function public.is_verified(), public.is_admin() to authenticated;
-- Guardian policies continue relying on guardian_own_links plus operator approval.
-- Explicit checks ensure no access even if link policies change later.
alter policy guardian_children_read on public.children using (
  public.is_verified() and exists (
    select 1 from public.guardian_children g where g.child_id = children.id and g.guardian_id = auth.uid()
  )
);
alter policy guardian_measurements_read on public.measurements using (
  public.is_verified() and exists (
    select 1 from public.guardian_children g where g.child_id = measurements.child_id and g.guardian_id = auth.uid()
  )
);
commit;
