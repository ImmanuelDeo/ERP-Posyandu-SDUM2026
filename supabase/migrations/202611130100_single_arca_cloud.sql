-- ONLY cloud migration. Fresh empty Supabase project. No seeds. Run as postgres in SQL Editor.
-- Fails rather than replacing existing tables. Entire migration atomic.
begin;
create schema private;
revoke all on schema private from public, anon, authenticated;
create table private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table private.quota (
  singleton boolean primary key default true check (singleton),
  children integer not null default 0 check (children between 0 and 1000),
  measurements integer not null default 0 check (measurements between 0 and 20000)
);
insert into private.quota(singleton) values (true);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins a join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and u.email_confirmed_at is not null)
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table public.children (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(btrim(nama)) between 2 and 120),
  "namaOrtu" text not null check (char_length(btrim("namaOrtu")) between 2 and 120),
  "tglLahir" date not null check ("tglLahir" between date '2000-01-01' and current_date),
  gender text not null check (gender in ('L','P')),
  nik text not null default '' check (nik = '' or nik ~ '^[0-9]{16}$'),
  telp text not null default '' check (telp = '' or telp ~ '^\+?[0-9 -]{8,20}$'),
  alamat text not null default '' check (char_length(alamat) <= 500)
);
create unique index children_nik_unique on public.children(nik) where nik <> '';
create unique index children_identity_unique on public.children(lower(btrim(nama)), "tglLahir", lower(btrim("namaOrtu")));
create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  tgl date not null check (tgl <= current_date),
  usia integer not null check (usia between 0 and 360),
  bb numeric not null check (bb between 1 and 40),
  tb numeric not null check (tb between 30 and 150),
  lk numeric not null check (lk between 20 and 65),
  lila numeric not null check (lila between 5 and 35),
  unique(child_id, tgl)
);
create table public.guardian_children (
  guardian_id uuid not null references auth.users(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  primary key(guardian_id, child_id)
);
create index guardian_children_child_idx on public.guardian_children(child_id);

-- Counter row updates serialize concurrent inserts. CHECK rejects limit+1; rollback
-- restores counters, including failed imports and child cascade deletes.
create function private.enforce_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'children' then
    update private.quota set children = children + case when tg_op = 'INSERT' then 1 else -1 end where singleton;
  else
    update private.quota set measurements = measurements + case when tg_op = 'INSERT' then 1 else -1 end where singleton;
  end if;
  if not found then raise exception 'Quota state missing; writes blocked'; end if;
  return coalesce(new, old);
end $$;
create trigger children_quota after insert or delete on public.children for each row execute function private.enforce_quota();
create trigger measurements_quota after insert or delete on public.measurements for each row execute function private.enforce_quota();

create function private.validate_measurement() returns trigger
language plpgsql set search_path = '' as $$
declare birth date;
begin
  select "tglLahir" into birth from public.children where id = new.child_id for share;
  if birth is null or new.tgl < birth then raise exception 'Child missing or measurement before birth'; end if;
  new.usia := extract(year from age(new.tgl, birth))::integer * 12 + extract(month from age(new.tgl, birth))::integer;
  return new;
end $$;
create trigger measurement_dates before insert or update on public.measurements for each row execute function private.validate_measurement();
create function private.protect_birth_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new."tglLahir" <> old."tglLahir" and exists(select 1 from public.measurements where child_id = old.id) then
    raise exception 'Birth date correction requires operator review while measurements exist';
  end if;
  return new;
end $$;
create trigger child_birth_date before update on public.children for each row execute function private.protect_birth_date();

alter table public.children enable row level security;
alter table public.measurements enable row level security;
alter table public.guardian_children enable row level security;
create policy admin_children on public.children for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy guardian_children_read on public.children for select to authenticated using (
  exists(select 1 from public.guardian_children g where g.child_id = children.id and g.guardian_id = auth.uid())
);
create policy admin_measurements on public.measurements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy guardian_measurements_read on public.measurements for select to authenticated using (
  exists(select 1 from public.guardian_children g where g.child_id = measurements.child_id and g.guardian_id = auth.uid())
);
create function public.is_verified() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null)
$$;
revoke all on function public.is_verified() from public, anon;
grant execute on function public.is_verified() to authenticated;
create policy guardian_own_links on public.guardian_children for select to authenticated using (guardian_id = auth.uid() and public.is_verified());
revoke all on public.children, public.measurements, public.guardian_children from public, anon, authenticated;
grant select, insert, update, delete on public.children, public.measurements to authenticated;
grant select on public.guardian_children to authenticated;
grant all on public.children, public.measurements, public.guardian_children to service_role;

create function public.import_children(records jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare c jsonb; m jsonb; child_uuid uuid; total integer;
begin
  if not public.is_admin() then raise exception 'Admin required' using errcode = '42501'; end if;
  if records is null or jsonb_typeof(records) <> 'array' then raise exception 'Records must be array'; end if;
  total := jsonb_array_length(records);
  if total < 1 or total > 1000 or octet_length(records::text) > 5000000 then raise exception 'Batch size exceeds limit'; end if;
  for c in select value from jsonb_array_elements(records) loop
    insert into public.children(nama, "namaOrtu", "tglLahir", gender, nik, telp, alamat)
      values(c->>'nama', c->>'namaOrtu', (c->>'tglLahir')::date, c->>'gender', coalesce(c->>'nik',''), coalesce(c->>'telp',''), coalesce(c->>'alamat','')) returning id into child_uuid;
    if c ? 'history' then
      if jsonb_typeof(c->'history') <> 'array' or jsonb_array_length(c->'history') > 20000 then raise exception 'Invalid history'; end if;
      for m in select value from jsonb_array_elements(c->'history') loop
        insert into public.measurements(child_id,tgl,usia,bb,tb,lk,lila) values(child_uuid,(m->>'tgl')::date,0,(m->>'bb')::numeric,(m->>'tb')::numeric,(m->>'lk')::numeric,(m->>'lila')::numeric);
      end loop;
    end if;
  end loop;
  return total;
end $$;
revoke all on function public.import_children(jsonb) from public, anon;
grant execute on function public.import_children(jsonb) to authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
commit;
