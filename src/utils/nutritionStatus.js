// Status antropometri per indikator, ambang persis Permenkes No. 2 Tahun 2020
// (Lampiran I) seperti pada grafik Buku KIA: BB/U, TB/U, BB/TB, IMT/U, LK/U.
import { zScore } from './permenkesAntropometri.js';

const BBU = [
  { max: -3, code: 'SK', label: 'Berat badan sangat kurang' },
  { max: -2, code: 'K', label: 'Berat badan kurang' },
  { max: 1, code: 'N', label: 'Berat badan normal' },
  { max: Infinity, code: 'L', label: 'Risiko berat badan lebih' }
];
const TBU = [
  { max: -3, code: 'SP', label: 'Sangat pendek' },
  { max: -2, code: 'P', label: 'Pendek' },
  { max: 3, code: 'N', label: 'Normal' },
  { max: Infinity, code: 'T', label: 'Tinggi' }
];
const BBTB = [
  { max: -3, code: 'GB', label: 'Gizi buruk' },
  { max: -2, code: 'GK', label: 'Gizi kurang' },
  { max: 1, code: 'N', label: 'Gizi normal' },
  { max: 2, code: 'RGL', label: 'Risiko gizi lebih' },
  { max: Infinity, code: 'GL', label: 'Gizi lebih (obesitas)' }
];
const IMTU = BBTB;
const LKU = [
  { max: -2, code: 'MI', label: 'Mikrosefali' },
  { max: 2, code: 'N', label: 'Normal' },
  { max: Infinity, code: 'MA', label: 'Makrosefali' }
];

function pick(bands, z) {
  if (z == null || !Number.isFinite(z)) return null;
  const band = bands.find(item => z < item.max);
  return { z: Number(z.toFixed(2)), code: band.code, label: band.label };
}

export function statusAntropometri(measurement, gender) {
  if (!measurement) return null;
  const sex = gender === 'P' ? 'P' : 'L';
  const usia = Number(measurement.usia);
  const bb = Number(measurement.bb);
  const tb = Number(measurement.tb);
  const lk = Number(measurement.lk);
  const imt = bb > 0 && tb > 0 ? bb / ((tb / 100) ** 2) : null;
  return {
    bbU: pick(BBU, zScore('bbu', sex, usia, bb)),
    tbU: pick(TBU, zScore('tb', sex, usia, tb)),
    bbTb: pick(BBTB, zScore('bbtb', sex, usia, bb, tb)),
    imtU: imt ? pick(IMTU, zScore('imt', sex, usia, imt)) : null,
    lkU: lk > 0 ? pick(LKU, zScore('lku', sex, usia, lk)) : null
  };
}

export const STATUS_KEYS = [
  ['bbU', 'BB/U'],
  ['tbU', 'TB/U'],
  ['bbTb', 'BB/TB'],
  ['imtU', 'IMT/U'],
  ['lkU', 'LK/U']
];
