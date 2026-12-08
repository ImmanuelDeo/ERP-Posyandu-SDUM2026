// Run: node tests/cloud-sql.mjs <absolute-path-to-pglite-dist-index.js>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(pathToFileURL(process.argv[2]).href);
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;
create schema auth;
create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001',now()),('00000000-0000-0000-0000-000000000002',now()),('00000000-0000-0000-0000-000000000003',now()),('00000000-0000-0000-0000-000000000004',null);`);
await db.exec(await readFile(new URL('../supabase/migrations/202611130100_single_arca_cloud.sql', import.meta.url),'utf8'));
await db.exec(`insert into private.admins values ('00000000-0000-0000-0000-000000000001');`);
const as = async (id, role='authenticated') => db.exec(`reset role; set role ${role}; select set_config('request.jwt.claim.sub','${id}',false);`);
const count = async table => (await db.query(`select count(*)::integer as n from ${table}`)).rows[0].n;
const child = { nama:'Anak Fiktif', namaOrtu:'Ibu Fiktif', tglLahir:'2024-01-01',gender:'L',history:[{tgl:'2024-03-01',bb:5,tb:55,lk:37,lila:12}] };
await as('00000000-0000-0000-0000-000000000001');
assert.equal((await db.query('select public.is_admin() as ok')).rows[0].ok,true);
assert.equal((await db.query('select public.import_children($1::jsonb) as n',[JSON.stringify([child])])).rows[0].n,1);
const id=(await db.query('select id from children')).rows[0].id;
assert.equal((await db.query('select usia from measurements')).rows[0].usia,2);
await assert.rejects(db.query('select public.import_children($1::jsonb)',[JSON.stringify([{...child,nama:'Other'}, child]) ]));
assert.equal(await count('children'),1,'failed batch atomic');
await assert.rejects(db.query(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) values($1,'2024-03-01',2,5,55,37,12)`,[id]));
await assert.rejects(db.query(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) values($1,'2023-01-01',0,5,55,37,12)`,[id]));
await db.exec('reset role');
await db.query(`insert into guardian_children values ('00000000-0000-0000-0000-000000000002',$1),('00000000-0000-0000-0000-000000000004',$1)`,[id]);
for (const [user,expected] of [['2',1],['3',0],['4',0]]) {
 await as(`00000000-0000-0000-0000-00000000000${user}`);
 assert.equal(await count('children'),expected); assert.equal(await count('measurements'),expected);
 await assert.rejects(db.query('select public.import_children($1::jsonb)',[JSON.stringify([child])]));
 assert.equal((await db.query('delete from children returning id')).rows.length,0);
 await assert.rejects(db.query('insert into guardian_children values(auth.uid(),$1)',[id]));
}
await as('','anon'); await assert.rejects(db.query('select * from children'));
await db.exec('reset role');
// Fill real boundary, not a mocked counter. One excess row rejected.
await db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) select 'Fiktif '||i,'Ibu Fiktif','2024-01-01','P' from generate_series(1,999) i;`);
assert.equal(await count('children'),1000);
await assert.rejects(db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) values ('Overflow','Ibu Fiktif','2024-01-01','L')`));
await db.query(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select $1,date '2000-01-01'+i,0,5,55,37,12 from generate_series(1,1) i`,[id]).then(()=>assert.fail('date check'),()=>{});
// Expand valid measurement rows across children, <= current_date.
await db.exec(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select c.id,date '2024-04-01'+i,0,5,55,37,12 from children c cross join generate_series(0,19) i where c.id <> '${id}';`);
await db.query(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select $1,date '2024-04-01'+i,0,5,55,37,12 from generate_series(0,18) i`,[id]);
assert.equal(await count('measurements'),20000);
await assert.rejects(db.query(`insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) values($1,'2024-05-01',0,5,55,37,12)`,[id]));
await db.query('delete from children where id=$1',[id]);
const quota=(await db.query('select children,measurements from private.quota')).rows[0];
assert.equal(quota.children,await count('children')); assert.equal(quota.measurements,await count('measurements'));
console.log('PASS SQL migration, verified admin, guardian isolation, unverified deny, anonymous deny, write deny, atomic rollback, duplicate/date validation, real 1000/20000 caps, cascade counters');
await db.close();
