// src/utils/kemenkesStandards.js
/**
 * Standar Antropometri & Evaluasi Pertumbuhan Anak
 * Mengacu pada Permenkes RI No. 2 Tahun 2020 & Buku KIA (Kesehatan Ibu dan Anak) Kemenkes RI
 */
import { zScore as zAntropometri } from './permenkesAntropometri';

// Tabel Kenaikan Berat Badan Minimal (KBM) dalam gram berdasarkan usia bulan
export const KBM_TABLE = {
  1: 800,  // Bulan 1 (0-1 bln)
  2: 900,  // Bulan 2 (1-2 bln)
  3: 800,  // Bulan 3 (2-3 bln)
  4: 600,  // Bulan 4 (3-4 bln)
  5: 500,  // Bulan 5 (4-5 bln)
  6: 400,  // Bulan 6 (5-6 bln)
  7: 300,
  8: 300,
  9: 300,
  10: 300,
  11: 300,
  12: 200, // 12-24+ bulan
};

export function getKBM(usiaBulan) {
  if (usiaBulan <= 1) return 800;
  if (usiaBulan === 2) return 900;
  if (usiaBulan === 3) return 800;
  if (usiaBulan === 4) return 600;
  if (usiaBulan === 5) return 500;
  if (usiaBulan === 6) return 400;
  if (usiaBulan <= 11) return 300;
  return 200; // >= 12 bulan
}

/**
 * 1. Kategori BB/U (Berat Badan Menurut Usia)
 * Permenkes No. 2 Tahun 2020:
 * - < -3 SD : Berat badan sangat kurang (severely underweight)
 * - -3 SD s.d. <-2 SD : Berat badan kurang (underweight)
 * - -2 SD s.d. +1 SD : Berat badan normal
 * - > +1 SD : Risiko berat badan lebih
 */
export function getBBUCategory(bb, usiaBulan, gender) {
  if (!bb || bb <= 0) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };
  const zScore = zAntropometri('bbu', gender, usiaBulan, bb);
  if (zScore === null) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };

  if (zScore < -3) {
    return {
      label: 'Berat Badan Sangat Kurang',
      code: 'SK',
      zScore: zScore.toFixed(1),
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200',
      badge: 'danger',
      desc: 'Segera rujuk ke Puskesmas / dokter anak.'
    };
  }
  if (zScore < -2) {
    return {
      label: 'Berat Badan Kurang',
      code: 'K',
      zScore: zScore.toFixed(1),
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      badge: 'warning',
      desc: 'Perlu evaluasi pola makan dan asupan gizi balita.'
    };
  }
  if (zScore <= 1) {
    return {
      label: 'Berat Badan Normal',
      code: 'N',
      zScore: zScore.toFixed(1),
      color: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      badge: 'success',
      desc: 'Pertumbuhan berat badan anak sesuai usianya.'
    };
  }
  return {
    label: 'Risiko Berat Badan Lebih',
    code: 'RBBL',
    zScore: zScore.toFixed(1),
    color: 'text-amber-800',
    bg: 'bg-amber-50 border-amber-200',
    badge: 'warning',
    desc: 'Pantau asupan manis dan seimbangkan aktivitas fisik.'
  };
}

/**
 * 2. Kategori TB/U (Tinggi / Panjang Badan Menurut Usia) - Indikator Stunting
 * Permenkes No. 2 Tahun 2020:
 * - < -3 SD : Sangat Pendek (severely stunted)
 * - -3 SD s.d. <-2 SD : Pendek (stunted)
 * - -2 SD s.d. +3 SD : Normal
 * - > +3 SD : Tinggi
 */
export function getTBUCategory(tb, usiaBulan, gender) {
  if (!tb || tb <= 0) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };
  const zScore = zAntropometri('tb', gender, usiaBulan, tb);
  if (zScore === null) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };

  if (zScore < -3) {
    return {
      label: 'Sangat Pendek (Severely Stunted)',
      code: 'SP',
      zScore: zScore.toFixed(1),
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200',
      badge: 'danger',
      desc: 'Indikasi stunting berat, wajib penanganan tim medis puskesmas.'
    };
  }
  if (zScore < -2) {
    return {
      label: 'Pendek (Stunted)',
      code: 'P',
      zScore: zScore.toFixed(1),
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      badge: 'warning',
      desc: 'Panjang/tinggi badan di bawah standar, perbaiki nutrisi protein hewani.'
    };
  }
  if (zScore <= 3) {
    return {
      label: 'Tinggi Badan Normal',
      code: 'N',
      zScore: zScore.toFixed(1),
      color: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      badge: 'success',
      desc: 'Tinggi badan anak berkembang optimal sesuai usianya.'
    };
  }
  return {
    label: 'Tinggi',
    code: 'Ti',
    zScore: zScore.toFixed(1),
    color: 'text-teal-800',
    bg: 'bg-teal-50 border-teal-200',
    badge: 'info',
    desc: 'Tinggi badan di atas rata-rata anak seusianya.'
  };
}

/**
 * 3. Kategori BB/TB (Berat Badan Menurut Tinggi Badan) - Status Gizi / Wasting
 * Permenkes No. 2 Tahun 2020:
 * - < -3 SD : Gizi Buruk (severely wasted)
 * - -3 SD s.d. <-2 SD : Gizi Kurang (wasted)
 * - -2 SD s.d. +1 SD : Gizi Baik / Normal
 * - > +1 SD s.d. +2 SD : Berisiko Gizi Lebih
 * - > +2 SD s.d. +3 SD : Gizi Lebih (overweight)
 * - > +3 SD : Obesitas (obese)
 */
export function getBBTBCategory(bb, tb, gender, usiaBulan = 0) {
  if (!bb || !tb || tb <= 0) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };
  // BB/PB untuk <24 bln, BB/TB untuk >=24 bln (Permenkes 2/2020)
  const zScore = zAntropometri('bbtb', gender, usiaBulan, bb, tb);
  if (zScore === null) return { label: 'Belum terukur', code: '-', color: 'text-slate-400', bg: 'bg-slate-50', badge: 'neutral' };

  if (zScore < -3) {
    return {
      label: 'Gizi Buruk (Severely Wasted)',
      code: 'GB',
      zScore: zScore.toFixed(1),
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200',
      badge: 'danger',
      desc: 'Proporsi berat sangat kurang terhadap panjang/tinggi badan, rujuk segera.'
    };
  }
  if (zScore < -2) {
    return {
      label: 'Gizi Kurang (Wasted)',
      code: 'GK',
      zScore: zScore.toFixed(1),
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      badge: 'warning',
      desc: 'Anak kurus dibanding panjang/tinggi badannya, perbaiki asupan energi.'
    };
  }
  if (zScore <= 1) {
    return {
      label: 'Gizi Baik (Normal)',
      code: 'GN',
      zScore: zScore.toFixed(1),
      color: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      badge: 'success',
      desc: 'Berat badan proporsional dengan panjang/tinggi badan.'
    };
  }
  if (zScore <= 2) {
    return {
      label: 'Berisiko Gizi Lebih',
      code: 'RGL',
      zScore: zScore.toFixed(1),
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      badge: 'warning',
      desc: 'Pantau pola makan dan kurangi camilan manis.'
    };
  }
  if (zScore <= 3) {
    return {
      label: 'Gizi Lebih (Overweight)',
      code: 'GL',
      zScore: zScore.toFixed(1),
      color: 'text-orange-800',
      bg: 'bg-orange-50 border-orange-200',
      badge: 'warning',
      desc: 'Berat badan melebihi proporsi panjang/tinggi tubuh.'
    };
  }
  return {
    label: 'Obesitas (Obese)',
    code: 'O',
    zScore: zScore.toFixed(1),
    color: 'text-rose-700',
    bg: 'bg-rose-50 border-rose-200',
    badge: 'danger',
    desc: 'Konsultasikan ke puskesmas untuk tata laksana gizi seimbang.'
  };
}

/**
 * 4. Kenaikan Berat Badan Minimal (KBM) & Status Pertumbuhan KMS
 * Buku KIA Kemenkes:
 * - Naik (N): Grafik BB naik mengikuti pita pertumbuhan / kenaikan BB >= KBM
 * - Tidak Naik (T): Grafik BB mendatar/menurun / kenaikan BB < KBM
 */
export function evaluateGrowthKMS(currentBB, prevBB, usiaBulan) {
  if (prevBB === undefined || prevBB === null || currentBB === undefined || currentBB === null) {
    return {
      status: 'Baru',
      code: 'B',
      diffKg: 0,
      diffGram: 0,
      kbmGram: getKBM(usiaBulan),
      isNaik: true,
      label: 'Penimbangan Pertama / Baseline',
      color: 'text-teal-700',
      bg: 'bg-teal-50 border-teal-200',
      icon: 'star',
    };
  }

  const diffKg = Number((currentBB - prevBB).toFixed(2));
  const diffGram = Math.round(diffKg * 1000);
  const kbmGram = getKBM(usiaBulan);

  if (diffGram >= kbmGram) {
    return {
      status: 'Naik (N)',
      code: 'N',
      diffKg,
      diffGram,
      kbmGram,
      isNaik: true,
      label: `Naik Sesuai KBM (▲ +${diffGram} gram, target: ${kbmGram}g)`,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50 border-emerald-200',
      icon: 'up',
      desc: 'Pertumbuhan anak optimal mengikuti garis KMS.'
    };
  } else if (diffGram > 0) {
    return {
      status: 'Tidak Naik (T)',
      code: 'T',
      diffKg,
      diffGram,
      kbmGram,
      isNaik: false,
      label: `Kenaikan Kurang dari KBM (▲ +${diffGram} gram < ${kbmGram}g)`,
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      icon: 'warning',
      desc: 'Berat badan bertambah namun di bawah target minimal KMS.'
    };
  } else if (diffGram === 0) {
    return {
      status: 'Tidak Naik (T)',
      code: 'T',
      diffKg: 0,
      diffGram: 0,
      kbmGram,
      isNaik: false,
      label: 'Berat Badan Tetap / Mendatar (━ 0 gram)',
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      icon: 'flat',
      desc: 'Kurva pertumbuhan mendatar, waspadai risiko gagal tumbuh.'
    };
  } else {
    return {
      status: 'Tidak Naik (T)',
      code: 'T',
      diffKg,
      diffGram,
      kbmGram,
      isNaik: false,
      label: `Berat Badan Turun (▼ ${diffGram} gram)`,
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200',
      icon: 'down',
      desc: 'Berat badan turun dibanding bulan lalu, lakukan investigasi asupan/sakit.'
    };
  }
}

/**
 * 5. Standar Lingkar Lengan Atas (LiLA) Balita
 */
export function getLilaCategory(lila) {
  if (!lila || lila <= 0) return { label: 'Belum terukur', code: '-', color: 'text-slate-400' };
  if (lila < 11.5) {
    return {
      label: 'Gizi Buruk (Pita Merah < 11.5 cm)',
      code: 'GB',
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200'
    };
  }
  if (lila < 12.5) {
    return {
      label: 'Gizi Kurang (Pita Kuning 11.5 - <12.5 cm)',
      code: 'GK',
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200'
    };
  }
  return {
    label: 'Normal (Pita Hijau >= 12.5 cm)',
    code: 'N',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50 border-emerald-200'
  };
}

/**
 * 6. Standar Lingkar Kepala Menurut Usia (LK/U)
 */
export function getLKCategory(lk, usiaBulan, gender = 'L') {
  if (!lk || lk <= 0) return { label: 'Belum terukur', code: '-', color: 'text-slate-400' };
  const z = zAntropometri('lku', gender, Math.max(0, Number(usiaBulan) || 0), lk);
  if (!Number.isFinite(z)) return { label: 'Belum terukur', code: '-', color: 'text-slate-400' };
  if (z < -2) {
    return {
      label: `Mikrosefali (< -2 SD, z ${z.toFixed(2)})`,
      code: 'Mi',
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200'
    };
  }
  if (z > 2) {
    return {
      label: `Makrosefali (> +2 SD, z ${z.toFixed(2)})`,
      code: 'Ma',
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200'
    };
  }
  return {
    label: `Normal (-2 s.d. +2 SD, z ${z.toFixed(2)})`,
    code: 'N',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50 border-emerald-200'
  };
}
