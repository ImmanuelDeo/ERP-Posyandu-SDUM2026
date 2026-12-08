-- Formulir Posyandu: identitas Kartu Bantu + layanan/skrining per pemeriksaan.
-- Jalankan sekali di SQL Editor Supabase, SETELAH migrasi 202611130100_single_arca_cloud.sql.
-- Aman diulang: kolom memakai "if not exists", fungsi memakai "create or replace".
begin;

alter table public.children
  add column if not exists dusun text not null default '' check (char_length(dusun) <= 120),
  add column if not exists desa text not null default '' check (char_length(desa) <= 120),
  add column if not exists panjang_lahir numeric check (panjang_lahir is null or panjang_lahir between 30 and 100),
  add column if not exists berat_lahir numeric check (berat_lahir is null or berat_lahir between 0.5 and 6.5);

alter table public.measurements
  add column if not exists layanan jsonb check (layanan is null or jsonb_typeof(layanan) = 'object');

-- import_children lama membuang kolom baru; versi ini menyalin semuanya.
-- Nilai kunci layanan: asiEksklusif, mpAsi, imunisasi, vitaminA, obatCacing, mtLokal,
-- skriningTbc, motorikKasar, motorikHalus, bicara, sosialisasi, penyuluhan,
-- topikPenyuluhan, rujukan.
create or replace function public.import_children(records jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare c jsonb; m jsonb; child_uuid uuid; total integer;
begin
  if not public.is_admin() then raise exception 'Admin required' using errcode = '42501'; end if;
  if records is null or jsonb_typeof(records) <> 'array' then raise exception 'Records must be array'; end if;
  total := jsonb_array_length(records);
  if total < 1 or total > 1000 or octet_length(records::text) > 5000000 then raise exception 'Batch size exceeds limit'; end if;
  for c in select value from jsonb_array_elements(records) loop
    insert into public.children(nama, "namaOrtu", "tglLahir", gender, nik, telp, alamat, dusun, desa, panjang_lahir, berat_lahir)
      values(
        c->>'nama', c->>'namaOrtu', (c->>'tglLahir')::date, c->>'gender',
        coalesce(c->>'nik',''), coalesce(c->>'telp',''), coalesce(c->>'alamat',''),
        coalesce(c->>'dusun',''), coalesce(c->>'desa',''),
        nullif(c->>'panjangLahir','')::numeric, nullif(c->>'bbLahir','')::numeric
      ) returning id into child_uuid;
    if c ? 'history' then
      if jsonb_typeof(c->'history') <> 'array' or jsonb_array_length(c->'history') > 20000 then raise exception 'Invalid history'; end if;
      for m in select value from jsonb_array_elements(c->'history') loop
        if m ? 'layanan' and jsonb_typeof(m->'layanan') <> 'object' then raise exception 'Invalid layanan'; end if;
        insert into public.measurements(child_id,tgl,usia,bb,tb,lk,lila,layanan)
          values(
            child_uuid, (m->>'tgl')::date, 0,
            (m->>'bb')::numeric, (m->>'tb')::numeric, (m->>'lk')::numeric, (m->>'lila')::numeric,
            case when m ? 'layanan' then m->'layanan' else null end
          );
      end loop;
    end if;
  end loop;
  return total;
end $$;
revoke all on function public.import_children(jsonb) from public, anon;
grant execute on function public.import_children(jsonb) to authenticated;

commit;
