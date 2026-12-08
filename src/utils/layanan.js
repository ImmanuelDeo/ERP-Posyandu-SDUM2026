// Definisi tunggal kolom layanan & skrining sesuai formulir Posyandu
// (Pemeriksaan Rutin Bulanan & Pelayanan Kesehatan). Dipakai form input,
// impor/ekspor Excel, dan rekap bulanan agar label tidak pernah berbeda.
export const LAYANAN_GROUPS = [
  {
    title: 'Skrining Perkembangan',
    hint: 'Motorik, bicara, dan sosialisasi sesuai SDIDTK.',
    fields: [
      { key: 'motorikKasar', label: 'Motorik Kasar', options: ['Sesuai', 'Pantau', 'Rujuk'] },
      { key: 'motorikHalus', label: 'Motorik Halus', options: ['Sesuai', 'Pantau', 'Rujuk'] },
      { key: 'bicara', label: 'Bicara & Bahasa', options: ['Sesuai', 'Pantau', 'Rujuk'] },
      { key: 'sosialisasi', label: 'Sosialisasi & Kemandirian', options: ['Sesuai', 'Pantau', 'Rujuk'] }
    ]
  },
  {
    title: 'Pelayanan Kesehatan',
    hint: 'Diisi saat pelayanan diberikan pada kunjungan ini.',
    fields: [
      { key: 'asiEksklusif', label: 'ASI Eksklusif', options: ['Ya', 'Tidak'] },
      { key: 'mpAsi', label: 'MP ASI', options: ['Ya', 'Tidak'] },
      { key: 'imunisasi', label: 'Imunisasi', options: ['Lengkap', 'Belum lengkap', 'Tidak'] },
      { key: 'vitaminA', label: 'Vitamin A', options: ['Ya', 'Tidak'] },
      { key: 'obatCacing', label: 'Obat Cacing', options: ['Ya', 'Tidak'] },
      { key: 'mtLokal', label: 'Patuh MT / Pangan Lokal', options: ['Ya', 'Tidak'] },
      { key: 'skriningTbc', label: 'Skrining Gejala TBC', options: ['Negatif', 'Curiga', 'Rujuk'] }
    ]
  },
  {
    title: 'Tindak Lanjut',
    hint: 'Penyuluhan dan rujukan bila diperlukan.',
    fields: [
      { key: 'penyuluhan', label: 'Penyuluhan', options: ['Ya', 'Tidak'] },
      { key: 'topikPenyuluhan', label: 'Topik Penyuluhan', type: 'text', maxLength: 120, placeholder: 'Contoh: gizi seimbang' },
      { key: 'rujukan', label: 'Rujukan', type: 'text', maxLength: 120, placeholder: 'Contoh: Puskesmas, bidan desa' }
    ]
  }
];

export const LAYANAN_FIELDS = LAYANAN_GROUPS.flatMap(group => group.fields);
export const LAYANAN_KEYS = LAYANAN_FIELDS.map(field => field.key);

export const emptyLayanan = () => Object.fromEntries(LAYANAN_KEYS.map(key => [key, '']));

export function normalizeLayanan(input) {
  const out = {};
  for (const field of LAYANAN_FIELDS) {
    const raw = input?.[field.key];
    if (raw == null || raw === '') continue;
    const value = String(raw).trim().replace(/\s+/g, ' ');
    if (!value) continue;
    if (value.length > (field.maxLength || 40)) throw new Error(`${field.label} terlalu panjang.`);
    if (field.options && !field.options.includes(value)) throw new Error(`${field.label} harus salah satu: ${field.options.join(', ')}.`);
    out[field.key] = value;
  }
  return out;
}

export const LAYANAN_LABEL = Object.fromEntries(LAYANAN_FIELDS.map(field => [field.key, field.label]));
