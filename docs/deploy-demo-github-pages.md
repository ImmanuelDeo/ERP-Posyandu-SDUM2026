# Deploy demo (GitHub Pages, mode mandiri)

Build ini sengaja tanpa backend: seluruh data tinggal di `localStorage` perangkat, sehingga presentasi tidak bergantung pada Supabase. Jalur cloud tetap ada di kode dan aktif lagi begitu `.env` diisi proyek Supabase yang hidup.

## Arsitektur dua jalur

```mermaid
flowchart LR
  U[Browser / PWA] --> M{pilih provider}
  M -->|VITE_OFFLINE_MODE=1| L[LocalDevContext]
  L --> LS[(localStorage<br/>posyandu:localdev:v1)]
  M -->|produksi cloud| C[CloudContext]
  C --> A[Supabase Auth]
  C --> R[PostgREST + RLS]
  R --> DB[(Postgres<br/>children, measurements, private.admins)]
  LS --> X[Ekspor / impor Excel]
  DB --> X
```

Pemilihan provider ada di `src/context/AuthContext.jsx`:

| Build | Provider | Data |
| --- | --- | --- |
| `VITE_OFFLINE_MODE=1` | `LocalDevProvider` | localStorage, 6 balita contoh |
| `VITE_LOCAL_MODE=1` + `npm run dev` | `LocalDevProvider` | localStorage |
| default (`npm run build`) | `CloudProvider` | Supabase |

## Build & unggah

```bash
VITE_OFFLINE_MODE=1 npx vite build --base=/ERP-Posyandu-SDUM2026/ --outDir dist-gh
```

Isi `dist-gh/` diunggah ke branch `gh-pages` (root). `base` harus sama dengan nama repo karena GitHub Pages menyajikan di subpath. Untuk Cloudflare Pages, pakai base `/` dan tanpa `VITE_OFFLINE_MODE`.

## Mengaktifkan Pages

```bash
gh api -X POST repos/ImmanuelDeo/ERP-Posyandu-SDUM2026/pages \
  -f 'source[branch]=gh-pages' -f 'source[path]=/'
```

## Mengembalikan mode cloud

1. Buat/restore proyek Supabase, ambil URL + anon key.
2. Jalankan migrasi berurutan: `202611130100_single_arca_cloud.sql`, lalu `202611140300_operator_username_accounts.sql`, `202611140400_parent_identification_lookup.sql`, `202611240001_layanan_formulir_posyandu.sql`.
3. Isi `.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Jangan set `VITE_OFFLINE_MODE`.
4. Buat akun admin, masukkan UUID ke `private.admins`; akun orang tua dihubungkan ke `child_id`.
5. `npm test && npm run build`, unggah `dist/` ke host produksi.

## Batas yang diketahui

- Mode mandiri bukan multi-perangkat: data terikat browser. Perangkat lain harus mulai dari data contoh atau impor Excel.
- Mode mandiri bukan autentikasi: siapa pun yang membuka perangkat melihat data yang sama. Portal orang tua hanya tampilan baca.
- Data pasien nyata hanya boleh masuk setelah jalur cloud diuji end-to-end.
