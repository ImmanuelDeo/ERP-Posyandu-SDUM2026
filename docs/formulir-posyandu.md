# Kolom formulir Posyandu (identitas, pemeriksaan, layanan)

Aplikasi mengikuti tiga formulir kertas: Kartu Bantu Pemeriksaan Bayi/Balita dan APRAS, Pemeriksaan Rutin Bulanan, dan Pelayanan Kesehatan.

## Urutan kolom Excel (impor dan ekspor)

Identitas: `NIK`, `Nama Anak`, `Jenis Kelamin`, `Tanggal Lahir`, `Nama Orang Tua`, `No HP`, `Alamat`, `Dusun/RT/RW`, `Desa/Kelurahan`, `Panjang Badan Lahir (cm)`, `Berat Badan Lahir (kg)`.

Pemeriksaan: `Tanggal Pemeriksaan`, `Usia Bulan` (opsional), `BB (kg)`, `TB (cm)`, `LK (cm)`, `LiLA (cm)`.

Status (otomatis saat ekspor, diabaikan saat impor): `BB/U`, `TB/U`, `BB/TB`, `IMT/U`, `LK/U`.

Layanan (opsional): `ASI Eksklusif`, `MP ASI`, `Imunisasi`, `Vitamin A`, `Obat Cacing`, `Patuh MT / Pangan Lokal`, `Skrining Gejala TBC`, `Motorik Kasar`, `Motorik Halus`, `Bicara & Bahasa`, `Sosialisasi & Kemandirian`, `Penyuluhan`, `Topik Penyuluhan`, `Rujukan`.

Kolom wajib: identitas inti (NIK, nama, jenis kelamin, tanggal lahir, nama orang tua, No HP) dan pemeriksaan (tanggal, BB, TB, LK, LiLA). Kolom tambahan boleh tidak ada di berkas impor; template terbaru selalu memuat semuanya.

## Ambang status

Mengikuti legenda Buku KIA dan Permenkes No. 2 Tahun 2020 Lampiran I:

| Indikator | Kategori |
| --- | --- |
| BB/U | sangat kurang, kurang, normal, risiko berat badan lebih |
| TB/U | sangat pendek, pendek, normal, tinggi |
| BB/TB (BB/PB di bawah 24 bulan) | gizi buruk, gizi kurang, normal, risiko gizi lebih, gizi lebih |
| IMT/U | sama dengan BB/TB |
| LK/U | mikrosefali, normal, makrosefali |

Grafik memakai kurva resmi (7 garis z-score). Tabel LK/U 0–60 bulan berasal dari WHO head circumference-for-age z-score, karena Permenkes 2/2020 tidak mencetak tabel LK/U.

## Cloud

`supabase/migrations/202611240001_layanan_formulir_posyandu.sql` menambah `children.dusun`, `children.desa`, `children.panjang_lahir`, `children.berat_lahir`, `measurements.layanan`, dan mengganti `import_children` agar menyalin kolom tersebut. Jalankan sebelum memakai mode cloud; tanpa migrasi, data baru tetap tersimpan lokal dan pada ekspor Excel.

Grafik IMT/U 5–18 tahun untuk APRAS belum didukung: sistem ini dibatasi balita 0–60 bulan.
