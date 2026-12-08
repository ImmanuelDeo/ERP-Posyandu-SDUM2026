// node tests/parent-lookup-sql.mjs <absolute PGlite dist/index.js>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(pathToFileURL(process.argv[2]).href);
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;
create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
for (const file of ['202611130100_single_arca_cloud.sql','202611140200_fictional_shared_demo.sql',...(process.argv.includes('--operator')?['202611140300_operator_username_accounts.sql']:[]),'202611140400_parent_identification_lookup.sql']) await db.exec(await readFile(new URL('../supabase/migrations/'+file, import.meta.url),'utf8'));
await db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender,nik,telp,alamat) values
('tes data anak 1','tes ibu 1','2024-01-01','L','1234567890123456','08123456789','private address'),
('Anak Lain','Ibu Lain','2024-02-02','P','','','');
insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select id,'2024-04-01',0,5,55,37,12 from children;
insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select id,'2024-03-01',0,4,50,35,11 from children where nama='tes data anak 1';`);
const policies = (await db.query('select * from pg_policies order by policyname')).rows;
await db.exec('set role anon');
const lookup=async(mother='tes ibu 1',child='tes data anak 1',dob='2024-01-01')=>(await db.query('select public.lookup_parent_child($1,$2,$3) as data',[mother,child,dob])).rows[0].data;
let record=await lookup();
assert.equal(record.nama,'tes data anak 1'); assert.equal(record.history.length,2);
assert.deepEqual(record.history.map(m=>m.tgl),['2024-03-01','2024-04-01']);
assert.deepEqual(Object.keys(record).sort(),['gender','history','id','nama','namaOrtu','tglLahir'].sort());
for(const name of [' IBU.  TES  IBU  1 ','Mama tes ibu 1','Bunda tes ibu 1','Ny. tes ibu 1','Ibu Mama Bunda Ny. tes ibu 1']) assert.equal((await lookup(name,' TES   DATA ANAK 1 ')).id,record.id);
const failures=[['tes ibu 1','tes data anak','2024-01-01'],['tes ibu 1','%','2024-01-01'],['tes ibu 1','tes data anak 1','2024-01-02'],['Unknown','Unknown','2024-01-01'],['tes ibu 1','tes data anak 1','2024-02-30'],['tes ibu 1','tes data anak 1','2024-1-01'],['tes ibu 1','tes data anak 1','3000-01-01'],['tes ibu 1','tes data anak 1','1999-01-01'],[null,'tes data anak 1','2024-01-01'],['a'.repeat(121),'tes data anak 1','2024-01-01'],['Ibu','tes data anak 1','2024-01-01'],["x' OR true --",'tes data anak 1','2024-01-01']];
for (const args of failures) await assert.rejects(lookup(...args),{message:'Identitas tidak cocok atau tidak tersedia.'});
for(const table of ['children','measurements','guardian_children']) {
 await assert.rejects(db.query(`select * from public.${table}`));
 await assert.rejects(db.query(`delete from public.${table}`));
}
await assert.rejects(db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) values('Forbidden','Forbidden','2024-01-01','P')`));
await assert.rejects(db.exec(`update children set nama='Changed'`));
await assert.rejects(db.query('select public.import_children($1::jsonb)',['[]']));
await assert.rejects(db.query("select private.parent_lookup_name('test',true)"));
await db.exec('reset role');
await db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) values(' TES DATA ANAK 1 ','Bunda tes ibu 1','2024-01-01','L')`);
await db.exec('set role anon'); await assert.rejects(lookup(),{message:'Identitas tidak cocok atau tidak tersedia.'});
await db.exec('reset role; set role authenticated'); await assert.rejects(lookup());
await db.exec('reset role');
assert.deepEqual((await db.query('select * from pg_policies order by policyname')).rows,policies);
assert.equal((await db.query('select count(*)::integer as n from children')).rows[0].n,3);
assert.equal((await db.query('select count(*)::integer as n from measurements')).rows[0].n,3);
const fn=(await db.query("select prosecdef,proconfig from pg_proc where oid='public.lookup_parent_child(text,text,text)'::regprocedure")).rows[0];
assert.equal(fn.prosecdef,true); assert.ok(fn.proconfig.includes('search_path=""'));
console.log('PASS parent lookup SQL: exact names/DOB, all salutations, case/space normalization, unique-only, generic invalid/ambiguous errors, minimal nested measurements, no anon tables/writes/helper/admin access, policies unchanged, empty search_path; operator migration '+process.argv.includes('--operator'));
await db.close();
