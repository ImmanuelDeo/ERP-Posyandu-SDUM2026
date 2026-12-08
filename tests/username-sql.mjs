// node tests/username-sql.mjs <absolute PGlite dist/index.js>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(pathToFileURL(process.argv[2]).href);
const db = new PGlite();
const uid = n => `00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
await db.exec(`create role anon; create role authenticated; create role service_role;
create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
for (const file of ['202611130100_single_arca_cloud.sql','202611140200_fictional_shared_demo.sql','202611140300_operator_username_accounts.sql']) await db.exec(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
for (let n=1;n<=6;n++) await db.query('insert into auth.users values($1,$2,$3)',[uid(n),(n===1?'adminposyandu':n===2?'orangtua01':`ortu00${n}`)+'@accounts.posyandupintar.invalid',n===6?null:'2026-01-01']);
await db.query('insert into private.admins values($1),($2)',[uid(1),uid(4)]);
for (const n of [1,2,3,5,6]) await db.query('insert into private.operator_accounts(user_id,username) values($1,$2)',[uid(n),n===1?'adminposyandu':n===2?'orangtua01':`ortu00${n}`]);
await db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) values ('Anak Fiktif Satu','Ibu Fiktif','2024-01-01','P'),('Anak Fiktif Dua','Ibu Fiktif Dua','2024-01-02','L');
insert into measurements(child_id,tgl,usia,bb,tb,lk,lila) select id,'2024-03-01',0,5,55,37,12 from children;`);
const children=(await db.query('select id from children order by nama')).rows;
for (const n of [2,4,5,6]) await db.query('insert into guardian_children values($1,$2)',[uid(n),children[0].id]);
await db.query('update private.operator_accounts set enabled=false where user_id=$1',[uid(5)]);
const as = async(n,role='authenticated')=>db.exec(`reset role; set role ${role}; select set_config('request.jwt.claim.sub','${n?uid(n):''}',false)`);
const count=async table=>(await db.query(`select count(*)::integer as n from ${table}`)).rows[0].n;
await as(1); assert.equal((await db.query('select is_admin() as ok')).rows[0].ok,true); assert.equal(await count('children'),2);
await db.exec(`update children set alamat='operator-approved admin write'`);
for(const [n,expected] of [[2,1],[3,0],[4,0],[5,0],[6,0]]) {
 await as(n); assert.equal((await db.query('select is_admin() as ok')).rows[0].ok,false);
 for(const table of ['children','measurements','guardian_children']) assert.equal(await count(table),expected,`${n} ${table}`);
 await assert.rejects(db.exec(`insert into children(nama,"namaOrtu","tglLahir",gender) values('Forbidden','Forbidden','2024-01-01','L')`));
 assert.equal((await db.query('delete from children returning id')).rows.length,0);
 await assert.rejects(db.query('insert into guardian_children values(auth.uid(),$1)',[children[1].id]));
 await assert.rejects(db.exec('select * from private.operator_accounts'));
 await assert.rejects(db.exec('update private.operator_accounts set enabled=true'));
}
await as(0,'anon'); for(const table of ['children','measurements','guardian_children']) await assert.rejects(db.query(`select * from ${table}`));
await assert.rejects(db.query('select is_verified()'));
await db.exec('reset role');
// Revocation immediately defeats existing JWT subject; changed Auth identifier also denies.
await db.query('update private.operator_accounts set enabled=false where user_id=$1',[uid(2)]);
await as(2); assert.equal(await count('children'),0);
await db.exec('reset role'); await db.query('update private.operator_accounts set enabled=true where user_id=$1',[uid(2)]);
await db.query("update auth.users set email='other@example.invalid' where id=$1",[uid(2)]);
await as(2); assert.equal(await count('children'),0);
// Isolated presentation RPC still works; never opens patient tables.
await as(0,'anon'); assert.equal((await db.query("select public.presentation_demo('read','{}'::jsonb) as data")).rows[0].data.children.length,2);
console.log('PASS username SQL: additive 3 migrations, admin allowlist+approval, linked guardian isolation, no-link/unapproved/disabled/unconfirmed deny, parent writes/link/self-approval deny, anonymous deny, revoke and identifier-change deny, separate demo intact');
await db.close();
