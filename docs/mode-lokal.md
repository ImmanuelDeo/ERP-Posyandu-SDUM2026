# Mode lokal untuk uji cepat (tanpa akun cloud)

Dipakai kalau perlu mencoba tampilan dan alur tanpa password Supabase.

## Cara mengaktifkan
1. `D:\ERP-Posyandu\posyandupintar-deploy\.env` berisi `VITE_LOCAL_MODE=1` (sudah terpasang).
2. Jalankan `start-posy.bat` atau `npm run dev`.
3. Halaman masuk menampilkan dua tombol: **Masuk sebagai Admin / Kader** dan **Lihat sebagai Orang Tua**.

## Yang perlu diketahui
- Data 6 balita contoh dibuat otomatis, disimpan di `localStorage` browser (`posyandu:localdev:v1`). Tidak ada permintaan ke Supabase.
- Semua aksi berjalan seperti biasa: tambah balita, input ukur, impor/ekspor Excel, rekap bulanan, grafik 5 indikator.
- Hapus `localStorage` lewat DevTools atau console `localStorage.removeItem('posyandu:localdev:v1')` untuk mengembalikan data contoh.
- Hapus `VITE_LOCAL_MODE` (atau set `0`) untuk kembali memakai login Supabase.

## Kenapa ini tidak berbahaya di produksi
Saklar lokal hanya hidup bila `import.meta.env.DEV` benar, dan nilai itu **selalu false** pada `npm run build`. Bundle produksi sudah diperiksa: teks "MODE LOKAL" tidak ada di `dist`, jadi jalur ini tidak bisa muncul di `posyandupintar.pages.dev` meskipun `.env` salah diisi.

Berkas terkait: `src/context/LocalDevContext.jsx`, `src/components/LocalLogin.jsx`, `src/context/AuthContext.jsx`.
