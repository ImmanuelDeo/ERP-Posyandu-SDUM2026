-- Additive to single_arca_cloud. No table grants/policies changed. Run as postgres.
-- Deliberately weak identification, NOT secure authentication: anyone knowing
-- both full names and DOB can read this child's minimized growth record.
begin;
create function private.parent_lookup_name(value text, mother boolean)
returns text language sql immutable set search_path = '' as $$
  select case when mother then
    pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(value, '[[:space:]]+', ' ', 'g'))),
      '^(?:(?:ibu|mama|bunda|ny)[.]? +)+', '', 'i')
  else pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(value, '[[:space:]]+', ' ', 'g'))) end
$$;
revoke all on function private.parent_lookup_name(text, boolean) from public, anon, authenticated;

create function public.lookup_parent_child(mother_name text, child_name text, birth_date text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare mother text; child text; dob date; matches integer; record jsonb;
begin
  if mother_name is null or child_name is null or birth_date is null
     or pg_catalog.char_length(mother_name) not between 2 and 120
     or pg_catalog.char_length(child_name) not between 2 and 120
     or pg_catalog.char_length(birth_date) <> 10
     or birth_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Identitas tidak cocok atau tidak tersedia.';
  end if;
  mother := private.parent_lookup_name(mother_name, true);
  child := private.parent_lookup_name(child_name, false);
  dob := birth_date::date;
  if pg_catalog.char_length(mother) < 2 or pg_catalog.char_length(child) < 2
     or dob < date '2000-01-01' or dob > current_date
     or pg_catalog.to_char(dob, 'YYYY-MM-DD') <> birth_date then
    raise exception 'Identitas tidak cocok atau tidak tersedia.';
  end if;
  -- One snapshot: no partial names, LIKE/ILIKE, dynamic SQL, or pre-success listing.
  with matched as (
    select c.id, c.nama, c."namaOrtu", c."tglLahir", c.gender
    from public.children c
    where c."tglLahir" = dob
      and private.parent_lookup_name(c."namaOrtu", true) = mother
      and private.parent_lookup_name(c.nama, false) = child
  ), payload as (
    select pg_catalog.jsonb_build_object(
      'id', c.id, 'nama', c.nama, 'namaOrtu', c."namaOrtu",
      'tglLahir', c."tglLahir", 'gender', c.gender,
      'history', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'tgl', m.tgl, 'usia', m.usia, 'bb', m.bb, 'tb', m.tb, 'lk', m.lk, 'lila', m.lila
      ) order by m.tgl) from public.measurements m where m.child_id = c.id), '[]'::jsonb)
    ) as value from matched c
  ) select pg_catalog.count(*)::integer, (pg_catalog.jsonb_agg(value))->0 into matches, record from payload;
  if matches <> 1 then raise exception 'Identitas tidak cocok atau tidak tersedia.'; end if;
  return record;
exception when others then
  raise exception 'Identitas tidak cocok atau tidak tersedia.' using errcode = 'P0001';
end $$;
revoke all on function public.lookup_parent_child(text, text, text) from public, anon, authenticated;
grant execute on function public.lookup_parent_child(text, text, text) to anon;
comment on function public.lookup_parent_child(text, text, text) is
  'Weak attribute-based identification only, not secure authentication. Read-only unique child lookup; no table access granted.';
commit;
