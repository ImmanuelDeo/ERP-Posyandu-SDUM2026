# Posyandu Pintar — single Arca cloud copy

> CURRENT parent workflow: `docs/parent-identification.md`. Parent uses mother full name + child full name + exact DOB, not username/password/email/OTP. Deliberately weak identification, not secure authentication. Apply ONLY additive `202611140400_parent_identification_lookup.sql` to existing schema. Earlier parent-account setup below is historical. Admin email `admin@posyandu.com` path preserved.

> Historical optional username workflow: `docs/cloud-login.md` and `202611140300_operator_username_accounts.sql`. Not required for current parent identification. Do not apply that migration unless operator explicitly intends its changed admin approval rules. Notes below are historical, not current live-state assertions.

Source: `D:/ERP-Posyandu/erp-posyandu`, copied including pending edits. Original untouched. `source-snapshot.json` contains original included file hashes. Only deploy copy changed. `node_modules` is a Windows junction to source installed dependencies for local build only; never upload it. Upload `dist` only. No patient seeds, local DB fallback, browser account provisioning, service-role key, or automatic migrations.

## Required dashboard steps (not performed)
1. Confirm project `fivmcffyshwgnzxctqqe` has no application tables/functions to preserve. Review and run ONLY `supabase/migrations/202611130100_single_arca_cloud.sql` in Supabase SQL Editor as postgres. Atomic migration intentionally fails on conflicting existing schema; never drop existing data to make it run. Old multi-tenant migrations removed from deploy copy.
2. Authentication: enable Email provider; disable public signup; require email confirmation; set password minimum 12; retain rate limits. Set Site URL to actual `https://posyandupintar*.pages.dev` hostname, not wildcard literal. Restrict redirect allowlist to actual deployment origin; remove unused redirects/providers. No auth recovery/signup UI shipped: operator handles verified account/password recovery in dashboard. Never use name/DOB as proof of identity.
3. Create admin email/password through Auth dashboard or trusted server. Verify email ownership out-of-band before marking confirmed. Copy Auth UUID (never password) into SQL below. No user-editable metadata grants roles.

```sql
insert into private.admins(user_id) values ('ADMIN_AUTH_UUID');
```

4. Parent access: verify guardian identity/consent, create confirmed email/password Auth account, create child using admin UI, then operator links UUIDs via SQL. Browser admin cannot edit guardian links. No verified account/link means no access; UI explicitly explains requirement.

```sql
insert into public.guardian_children(guardian_id, child_id)
values ('VERIFIED_PARENT_AUTH_UUID', 'CHILD_UUID');
-- Revoke guardian access:
-- delete from public.guardian_children where guardian_id = 'PARENT_AUTH_UUID';
```

5. Cloudflare Pages build: `npm ci --include=dev`, `npm run build`; output directory `dist`; Node 24. Public BUILD variables:
   - `VITE_SUPABASE_URL=https://fivmcffyshwgnzxctqqe.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<project publishable key or legacy anon public key>`
   These become public bundle values by design. Never provide service-role/admin secret. Redeploy after variable changes. Missing config fails closed with empty public welcome/login; never demo data.
6. Upload/build deploy copy only. `_headers` sets CSP, no-store, frame deny. No Functions/backend hosting required. No paid upgrade/storage/realtime enabled. No service worker generated. For origin previously serving prototype PWA, clear/unregister old service worker before testing new build; fresh pages.dev origin preferred.

## Exact database / API contract
- `private.admins(user_id uuid PK FK auth.users)` operator-only admin allowlist, verified email required.
- `private.quota(singleton boolean PK, children integer, measurements integer)` single serialized counter row; checks cap 1000 / 20000. AFTER INSERT/DELETE triggers update row under DB lock; rollback restores counts; child cascade deletes reduce measurement count. No authenticated/anonymous access; cannot TRUNCATE from app.
- `public.children(id uuid PK default gen_random_uuid(), nama text, "namaOrtu" text, "tglLahir" date, gender text, nik text default '', telp text default '', alamat text default '')`.
- `public.measurements(id uuid PK default gen_random_uuid(), child_id uuid FK children ON DELETE CASCADE, tgl date, usia integer, bb numeric, tb numeric, lk numeric, lila numeric)`. Unique child/date also indexes FK. Server recomputes age, rejects dates before birth/future. Birth-date edit blocked while measurements exist to avoid corrupt history.
- `public.guardian_children(guardian_id uuid FK auth.users, child_id uuid FK children, PK(guardian_id,child_id))`; child index for cascade. Operator writes only. Verified guardian sees only own links; linked children/history select only.
- RLS all public tables. Admin CRUD children/measurements only; parents read linked children/history only; anonymous no table permissions. No public PII policies. `is_admin()` / `is_verified()` SECURITY DEFINER with empty search_path, no caller arguments, authenticated EXECUTE only. Trigger helper schema/functions inaccessible to browser.
- `public.import_children(records jsonb) returns integer`: authenticated verified admin only, invoker security with RLS; 1–1000 children, <=5 MB JSON; one transaction for entire import. Child IDs generated by DB; supplied IDs ignored. First measurements included atomically. Duplicate child identity/NIK/date abort entire request.
- Limits: names 2–120 trimmed chars, birth 2000-01-01 through today; gender L/P; NIK empty or 16 digits; phone empty or optional + and 8–20 digits/spaces/hyphens; address <=500; BB 1–40 kg; TB 30–150 cm; LK 20–65 cm; LiLA 5–35 cm. No hidden cached age/measurement column on children.
- Client reads pages of 500 ordered IDs; assembles sorted histories for unchanged dashboard/book/export/chart/input modules. Auth session persistence uses Supabase SDK only, no local patient DB. Writes await cloud response and refresh, never announce success before commit. Refresh failure after commit warns not to resend. Context serializes writes; RLS remains actual security boundary.

## Checks
- Reverification: original snapshot hashes all match; no remote writes performed. `npm test`, spreadsheet roundtrip tests, local PGlite migration/security/quota tests, production build and lint executed successfully. Lint reports 7 warnings; build reports a >500 kB chunk warning. Only `.env.example` exists; build environment has neither required public variable, so current `dist` remains fail-closed and MUST be rebuilt with real public config before upload.
- `npm test`: child/input validation, batch duplicates, history assembly, async input success/rejection, spreadsheet filters, strict atomic import validation and XLSX roundtrip.
- SQL integration uses real embedded PostgreSQL PGlite in scratch, not app dependency. Install test-only outside repo if needed: `npm install --prefix <scratch> @electric-sql/pglite`; run `node tests/cloud-sql.mjs <scratch>/node_modules/@electric-sql/pglite/dist/index.js`. Checks migration, auth roles, RLS guardian isolation, unverified/anonymous deny, parent writes deny, rollback, dates/duplicates, real 1000-child / 20000-measurement boundaries, delete counters. Docker unavailable locally. Parallel-session quota stress not run; transactional UPDATE row lock is PostgreSQL concurrency boundary.
- `npm run build`; `npm run lint` (warnings from existing chart hooks plus context hot-reload/effect rules; no errors).
- Real Chrome smoke check on preview `http://127.0.0.1:4176`: welcome renders, missing cloud config explains blocked state; Login has email/password only, verified parent requirement visible, no patient localStorage keys or service-worker registration script. Current `dist` built without public key, so it is intentionally unconfigured: rebuild with both public variables before deployment.
- Remote Supabase Auth/PostgREST, actual SQL deployment, live Pages origin/CSP and browser end-to-end CRUD/import/export still require parent/operator verification. Build and local SQL success do not mean cloud deployed. Parent accounts not provisioned by this work.

Use fictional data manually via authenticated admin form/import for presentation. No seeded patients or credentials.
