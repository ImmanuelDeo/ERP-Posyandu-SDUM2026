-- Additive fictional public presentation sandbox. No patient/auth/RLS changes.
-- Public means anyone can read/write these fictional rows. NOT secure authentication.
begin;
create schema presentation_demo;
revoke all on schema presentation_demo from public, anon, authenticated;
create table presentation_demo.children (
 id integer primary key check(id between 1 and 30)
);
create table presentation_demo.quota (
 id boolean primary key default true check(id),
 measurements integer not null default 0 check(measurements between 0 and 100)
);
insert into presentation_demo.quota values(true,0);
create table presentation_demo.measurements (
 child_id integer not null references presentation_demo.children(id),
 tgl date not null check(tgl between date '2025-01-15' and current_date),
 bb numeric not null check(bb between 1 and 40),
 tb numeric not null check(tb between 30 and 150),
 lk numeric not null check(lk between 20 and 65),
 lila numeric not null check(lila between 5 and 35),
 primary key(child_id,tgl)
);
alter table presentation_demo.children enable row level security;
alter table presentation_demo.measurements enable row level security;
alter table presentation_demo.quota enable row level security;
revoke all on all tables in schema presentation_demo from public, anon, authenticated;
create function presentation_demo.reserve_measurement() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
 update presentation_demo.quota set measurements=measurements+1 where id=true;
 return new;
end $$;
create trigger demo_measurement_cap before insert on presentation_demo.measurements
for each row execute function presentation_demo.reserve_measurement();
insert into presentation_demo.children values(1),(2);
insert into presentation_demo.measurements values
 (1,'2026-09-15',10.2,81,46,14),
 (1,'2026-10-15',10.5,82,46.2,14.2),
 (2,'2026-10-15',9.5,77,45,13.5);
create function public.presentation_demo(operation text default 'read', payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare n integer; k text; item jsonb; answer jsonb;
begin
 if payload is null or jsonb_typeof(payload) <> 'object' or octet_length(payload::text)>2048 then
  raise exception 'Payload demo tidak valid';
 end if;
 if operation='add' then
  if payload <> '{}'::jsonb then raise exception 'Identitas demo dibuat sistem; jangan kirim data pribadi'; end if;
  perform 1 from presentation_demo.quota where id=true for update;
  select coalesce(max(id),0)+1 into n from presentation_demo.children;
  if n>30 then raise exception 'Batas 30 anak demo tercapai'; end if;
  insert into presentation_demo.children values(n);
 elsif operation='measure' then
  for k in select jsonb_object_keys(payload) loop
   if k not in ('child_id','tgl','bb','tb','lk','lila') then raise exception 'Kolom demo tidak diizinkan'; end if;
  end loop;
  if not (payload ?& array['child_id','tgl','bb','tb','lk','lila']) then raise exception 'Pengukuran tidak lengkap'; end if;
  if jsonb_typeof(payload->'child_id') <> 'number' or (payload->>'child_id') !~ '^[1-9][0-9]?$' then raise exception 'ID demo tidak valid'; end if;
  if jsonb_typeof(payload->'tgl') <> 'string' or (payload->>'tgl') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Tanggal demo tidak valid'; end if;
  foreach k in array array['bb','tb','lk','lila'] loop
   item=payload->k;
   if jsonb_typeof(item)<>'number' then raise exception 'Angka pengukuran tidak valid'; end if;
  end loop;
  insert into presentation_demo.measurements values((payload->>'child_id')::integer,(payload->>'tgl')::date,
   (payload->>'bb')::numeric,(payload->>'tb')::numeric,(payload->>'lk')::numeric,(payload->>'lila')::numeric);
 elsif operation='read' then
  if payload <> '{}'::jsonb then raise exception 'Payload baca tidak valid'; end if;
 else raise exception 'Operasi demo tidak diizinkan';
 end if;
 select jsonb_build_object('children',coalesce((select jsonb_agg(jsonb_build_object(
  'id',c.id::text,'nama','Anak Demo '||c.id,'namaOrtu','Ibu Demo '||c.id,
  'tglLahir','2025-01-15','gender',case when c.id%2=1 then 'L' else 'P' end,
  'nik','','telp','','alamat','') order by c.id) from presentation_demo.children c),'[]'::jsonb),
  'measurements',coalesce((select jsonb_agg(jsonb_build_object('child_id',m.child_id::text,
   'tgl',m.tgl,'bb',m.bb,'tb',m.tb,'lk',m.lk,'lila',m.lila,
   'usia',extract(year from age(m.tgl,date '2025-01-15'))*12+extract(month from age(m.tgl,date '2025-01-15')))
   order by m.child_id,m.tgl) from presentation_demo.measurements m),'[]'::jsonb)) into answer;
 return answer;
end $$;
revoke all on function presentation_demo.reserve_measurement() from public,anon,authenticated;
revoke all on function public.presentation_demo(text,jsonb) from public;
grant execute on function public.presentation_demo(text,jsonb) to anon,authenticated;
comment on function public.presentation_demo(text,jsonb) is 'Public fictional presentation sandbox only; not authentication; 30 fictional children / 100 measurements. No private patient access.';
commit;
