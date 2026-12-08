import * as XLSX from 'xlsx/xlsx.mjs';
const { SSF } = XLSX;
import { prepareChild, validateMeasurement, withMeasurements } from './childRecords.js';
import { LAYANAN_FIELDS } from './layanan.js';
import { statusAntropometri, STATUS_KEYS } from './nutritionStatus.js';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 5000;

// Kolom identitas + pemeriksaan mengikuti Kartu Bantu Pemeriksaan Bayi/Balita
// Posyandu dan formulir Pemeriksaan Rutin Bulanan.
export const IDENTITY_HEADERS = ['NIK', 'Nama Anak', 'Jenis Kelamin', 'Tanggal Lahir', 'Nama Orang Tua',
  'No HP', 'Alamat', 'Dusun/RT/RW', 'Desa/Kelurahan', 'Panjang Badan Lahir (cm)', 'Berat Badan Lahir (kg)'];
export const EXAM_HEADERS = ['Tanggal Pemeriksaan', 'Usia Bulan', 'BB (kg)', 'TB (cm)', 'LK (cm)', 'LiLA (cm)'];
export const STATUS_HEADERS = STATUS_KEYS.map(([, label]) => label);
export const LAYANAN_HEADERS = LAYANAN_FIELDS.map(field => field.label);
export const HEADERS = [...IDENTITY_HEADERS, ...EXAM_HEADERS, ...STATUS_HEADERS, ...LAYANAN_HEADERS];
const OPTIONAL_HEADERS = new Set([...STATUS_HEADERS, ...LAYANAN_HEADERS]);
const REQUIRED_HEADERS = [...IDENTITY_HEADERS, ...EXAM_HEADERS.filter(header => header !== 'Usia Bulan')];

export function parseWorkbook(bytes, existing = []) {
  if (!bytes?.byteLength || bytes.byteLength > MAX_FILE_BYTES) throw new Error('File wajib berisi data, maksimal 5 MB.');
  const workbook = XLSX.read(bytes, { type: 'array', cellDates: false, sheetRows: MAX_ROWS + 2 });
  if (workbook.SheetNames.length !== 1) throw new Error('Gunakan satu lembar data saja.');
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet?.['!ref']) throw new Error('File kosong.');
  const range = XLSX.utils.decode_range(sheet['!fullref'] || sheet['!ref']);
  if (range.e.r > MAX_ROWS || range.e.c >= HEADERS.length) throw new Error(`Maksimal 5000 baris dan ${HEADERS.length} kolom.`);
  for (const [key, cell] of Object.entries(sheet)) {
    if (!key.startsWith('!') && cell.f) throw new Error('Rumus Excel tidak diizinkan.');
  }
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: true });
  const headers = rows.shift()?.map(value => String(value).trim());
  if (!headers || new Set(headers).size !== headers.length ||
    REQUIRED_HEADERS.some(h => !headers.includes(h)) || headers.some(h => !HEADERS.includes(h))) {
    throw new Error('Kolom tidak sesuai template. Unduh ulang template lalu isi kolom wajib; kolom status dan layanan opsional.');
  }
  const children = new Map();
  const date = value => {
    if (typeof value === 'number' && Number.isInteger(value)) {
      const parsed = SSF.parse_date_code(value, { date1904: !!workbook.Workbook?.WBProps?.date1904 });
      if (parsed) return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
    return String(value).trim();
  };
  rows.forEach((values, index) => {
    if (values.every(v => v === '')) return;
    try {
      const row = Object.fromEntries(headers.map((header, i) => [header, values[i] ?? '']));
      if (typeof row.NIK !== 'string' || !/^\d{16}$/.test(row.NIK.trim())) throw new Error('NIK wajib teks 16 digit. Atur format sel Text sebelum mengetik NIK.');
      if (typeof row['No HP'] !== 'string') throw new Error('No HP wajib teks agar nol awal tidak hilang.');
      const child = prepareChild({
        nik: row.NIK, nama: row['Nama Anak'], gender: String(row['Jenis Kelamin']).trim().toUpperCase(),
        tglLahir: date(row['Tanggal Lahir']), namaOrtu: row['Nama Orang Tua'], telp: row['No HP'],
        alamat: row.Alamat, dusun: row['Dusun/RT/RW'], desa: row['Desa/Kelurahan'],
        panjangLahir: row['Panjang Badan Lahir (cm)'], bbLahir: row['Berat Badan Lahir (kg)']
      }, existing);
      const measurement = { tgl: date(row['Tanggal Pemeriksaan']) };
      for (const [key, header] of [['bb', 'BB (kg)'], ['tb', 'TB (cm)'], ['lk', 'LK (cm)'], ['lila', 'LiLA (cm)']]) {
        const value = row[header];
        if (!(typeof value === 'number' || (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim())))) throw new Error(`${header} wajib angka desimal valid.`);
        measurement[key] = value;
      }
      const layanan = {};
      for (const field of LAYANAN_FIELDS) if (row[field.label] !== '') layanan[field.key] = row[field.label];
      if (Object.keys(layanan).length) measurement.layanan = layanan;
      child.history = [validateMeasurement(child, measurement)];
      if (row['Usia Bulan'] !== undefined && row['Usia Bulan'] !== '' &&
        (!/^\d+$/.test(String(row['Usia Bulan'])) || Number(row['Usia Bulan']) !== child.history[0].usia)) {
        throw new Error('Usia Bulan harus bilangan bulat sesuai tanggal lahir dan pemeriksaan.');
      }
      const previous = children.get(child.nik);
      if (previous) {
        if (['nama', 'gender', 'tglLahir', 'namaOrtu', 'telp', 'alamat'].some(key => child[key] !== previous[key])) throw new Error('Identitas NIK yang sama tidak konsisten.');
        if (previous.history.some(h => h.tgl === measurement.tgl)) throw new Error('Pemeriksaan duplikat untuk NIK dan tanggal yang sama.');
        previous.history.push(...child.history);
      } else {
        if ([...children.values()].some(c => c.nama.toLowerCase() === child.nama.toLowerCase() && c.tglLahir === child.tglLahir && c.namaOrtu.toLowerCase() === child.namaOrtu.toLowerCase())) throw new Error('Identitas anak duplikat dengan NIK berbeda.');
        children.set(child.nik, child);
      }
    } catch (error) {
      throw new Error(`Baris ${index + 2}: ${error.message}`);
    }
  });
  if (!children.size) throw new Error('File kosong.');
  return [...children.values()].map(child => withMeasurements({ ...child, history: [] }, child.history));
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function examinationRange(filter = '') {
  if (typeof filter === 'string') {
    if (!filter) return { from: '', to: '' };
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(filter) || filter.startsWith('0000-')) throw new Error('Bulan pemeriksaan tidak valid.');
    const from = `${filter}-01`;
    const end = new Date(`${from}T00:00:00Z`);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
    return { from, to: `${filter}-${String(end.getUTCDate()).padStart(2, '0')}` };
  }
  const { from = '', to = '' } = filter;
  if ((from && !validDate(from)) || (to && !validDate(to))) throw new Error('Tanggal pemeriksaan tidak valid. Gunakan tanggal lengkap tahun 0001–9999.');
  if (from && to && from > to) throw new Error('Tanggal dari tidak boleh setelah tanggal sampai.');
  return { from, to };
}

export function examinationFilename(tenantId, filter = '', query = '', gender = 'ALL') {
  const { from, to } = examinationRange(filter);
  const scope = from && to && from === to ? from : from || to ? `${from || 'awal'}_sampai_${to || 'akhir'}` : 'semua';
  const tenant = String(tenantId || 'data').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `Data_Posyandu_${tenant}_${scope}${gender !== 'ALL' ? `_${gender}` : ''}${query.trim() ? '_pencarian' : ''}.xlsx`;
}

export function examinationRows(children, filter = '', query = '', gender = 'ALL') {
  const { from, to } = examinationRange(filter);
  const search = query.trim().toLowerCase();
  return children.flatMap(child => {
    if ((gender !== 'ALL' && child.gender !== gender) ||
      !(String(child.nama || '').toLowerCase().includes(search) || String(child.nik || '').includes(search))) return [];
    if (!from && !to && !child.history?.length) return [{ child, measurement: null }];
    return (child.history || []).filter(measurement => validDate(measurement.tgl) &&
      (!from || measurement.tgl >= from) && (!to || measurement.tgl <= to)).map(measurement => ({ child, measurement }));
  }).sort((a, b) => (b.measurement?.tgl || '').localeCompare(a.measurement?.tgl || '') ||
    String(a.child.id || a.child.nik || a.child.nama).localeCompare(String(b.child.id || b.child.nik || b.child.nama)));
}

export function rowValues({ child, measurement }) {
  const status = measurement ? statusAntropometri(measurement, child.gender) : null;
  return [String(child.nik || ''), child.nama, child.gender, child.tglLahir || '', child.namaOrtu || '',
    String(child.telp || ''), child.alamat || '', child.dusun || '', child.desa || '',
    child.panjangLahir ?? '', child.bbLahir ?? '', measurement?.tgl ?? '', measurement?.usia ?? '',
    measurement?.bb ?? '', measurement?.tb ?? '', measurement?.lk ?? '', measurement?.lila ?? '',
    ...STATUS_KEYS.map(([key]) => status?.[key]?.label ?? ''),
    ...LAYANAN_FIELDS.map(field => measurement?.layanan?.[field.key] ?? '')];
}

export function createWorkbook(rows) {
  const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...rows.map(rowValues)]);
  sheet['!cols'] = HEADERS.map((header, index) => ({
    wch: /Alamat|Nama Orang|Nama Anak|Topik|Rujukan/.test(header) ? 30 : index < 2 || /NIK|No HP|Tanggal/.test(header) ? 20 : 14
  }));
  sheet['!autofilter'] = { ref: sheet['!ref'] };
  sheet['!rows'] = [{ hpt: 24 }];
  // Keep identifiers as text; measurements remain numeric for Excel analysis.
  rows.forEach((_, index) => {
    for (const column of [0, 5]) sheet[XLSX.utils.encode_cell({ r: index + 1, c: column })].z = '@';
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Pemeriksaan');
  return workbook;
}
