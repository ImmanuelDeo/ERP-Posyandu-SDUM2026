# Shared fictional presentation

Local implementation ready; migration execution and deployment still required. No remote writes performed by implementation task.

Apply only additive migration `supabase/migrations/202611140200_fictional_shared_demo.sql` using Supabase SQL Editor. Existing `202611130100_single_arca_cloud.sql` remains prerequisite; do not reapply existing migration. New migration creates isolated `presentation_demo` schema and `public.presentation_demo(text,jsonb)` RPC. No patient tables, policies, allowlist or Auth modifications.

Build environment:
- `VITE_SUPABASE_URL=https://fivmcffyshwgnzxctqqe.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: existing public key from `C:/Users/deoim/AppData/Local/hermes/cache/scratch/arca-public-key.txt` (do not use service-role key).
- `npm run build`; upload contents of `dist` or regenerated `posyandupintar-upload.zip`.

Route: `https://posyandupintar.pages.dev/?demo=1`. Main `/` keeps verified-account cloud route. `/demo` alias also supported.

Choose **Masuk kader demo**. Buku Data supports **Tambah anak fiktif bernomor**; no identity form, phone, address, NIK or arbitrary names accepted. Server generates `Anak Demo N`, `Ibu Demo N`, synthetic DOB `2025-01-15`. Input Ukur accepts simulated numeric measurements. Filters, chart/history, XLSX export reuse existing components. Identity import/edit/delete unavailable. Parent selects matching fictional mother/child/date, e.g. `Ibu Demo 1`, `Anak Demo 1`, `2025-01-15`.

Second device/session: open demo route; parent selects matching fixture; tap **Muat ulang** after kader saves. Kader has explicit **Muat ulang cloud antarperangkat**. No polling, browser storage or local fallback. Network/migration failures stay errors.

SECURITY: This is intentionally PUBLIC fictional data. Kader and parent labels are presentation roles, not authentication. Anyone with public API key may use demo RPC. Database only accepts predefined add/read/measure operations, generated IDs 1–30, typed/ranged measurement fields, strict date and duplicate checks. Hard global caps: 30 children and 100 measurements. Shared quota-row lock serializes writes; checks roll back duplicates and failed inserts. Caps bound storage, not request traffic or egress. Public sandbox can be filled by others; do not use real patient data. No reset/delete RPC exposed.

Verification commands:
```
npm test
node tests/demo-cloud-sql.mjs C:/Users/deoim/AppData/Local/hermes/cache/scratch/posyandu-sql-check/node_modules/@electric-sql/pglite/dist/index.js
node tests/cloud-sql.mjs C:/Users/deoim/AppData/Local/hermes/cache/scratch/posyandu-sql-check/node_modules/@electric-sql/pglite/dist/index.js
```
PGlite validates actual PostgreSQL migration alongside patient schema: anon/auth reads same committed sandbox rows, private/table access denied, PII payload rejected, exact real 30/100 boundaries, duplicate rollback, input bounds, filters and workbook creation. This is local PostgreSQL verification, not remote/cross-device acceptance. After SQL and upload, verify real two-device save/read and XLSX download before presentation.
