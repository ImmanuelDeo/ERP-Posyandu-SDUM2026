import { createContext, useContext, useState } from 'react';
import { site } from '../services/cloudRecords';
import { ageInMonths, prepareChild, prepareImportedChildren, validateMeasurement, withMeasurements } from '../utils/childRecords';

// Mode uji lokal: data contoh di memori + localStorage, tanpa Supabase.
// Hanya aktif bila `import.meta.env.DEV` true, jadi build produksi tidak pernah memakainya.
const STORAGE_KEY = 'posyandu:localdev:v1';
const Context = createContext(null);
const iso = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;

const SPECS = [
  ['Aisyah Putri', 'Ibu Siti', 'P', 30],
  ['Bagas Pratama', 'Ibu Retno', 'L', 22],
  ['Citra Ayu', 'Ibu Wulan', 'P', 48],
  ['Dimas Saputra', 'Ibu Ana', 'L', 14],
  ['Eka Lestari', 'Ibu Nur', 'P', 8],
  ['Fajar Nugroho', 'Ibu Dewi', 'L', 40]
];

function seedChildren() {
  const now = new Date();
  return SPECS.map(([nama, namaOrtu, gender, usia]) => {
    const birth = new Date(now.getFullYear(), now.getMonth() - usia, 1);
    const history = [];
    for (let month = 0; month <= usia; month += 1) {
      if (month < usia - 5 && month % 3) continue;
      const tgl = iso(new Date(birth.getFullYear(), birth.getMonth() + month, 1));
      const bb = +(3.3 + 15 * (1 - Math.exp(-month / 28))).toFixed(1);
      const tb = +(49.5 + 60 * (1 - Math.exp(-month / 24))).toFixed(1);
      const lk = +(34.5 + 14 * (1 - Math.exp(-month / 10))).toFixed(1);
      const lila = +(11 + 5 * (1 - Math.exp(-month / 24))).toFixed(1);
      const item = { tgl, usia: ageInMonths(iso(birth), tgl), bb, tb, lk, lila };
      if (month % 6 === 0) {
        item.layanan = {
          imunisasi: month === 0 ? 'Belum lengkap' : 'Lengkap',
          vitaminA: month % 12 === 0 ? 'Ya' : '',
          asiEksklusif: month <= 6 ? 'Ya' : ''
        };
      }
      history.push(item);
    }
    const child = {
      id: crypto.randomUUID(), nama, namaOrtu, gender, tglLahir: iso(birth), nik: '', telp: '',
      alamat: 'RT 02 / RW 03', dusun: 'Dusun Satu', desa: 'Arcawinangun', panjangLahir: 49.5, bbLahir: 3.1, history: []
    };
    return withMeasurements(child, history);
  });
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.children) && parsed.children.length) return parsed.children;
    }
  } catch { /* penyimpanan rusak: mulai dari data contoh */ }
  return seedChildren();
}

export function LocalDevProvider({ children }) {
  const [records, setRecords] = useState(loadRecords);
  const [account, setAccount] = useState(null);
  const persist = next => {
    setRecords(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ children: next })); } catch { /* kuota penuh: sesi tetap jalan di memori */ }
  };
  const requireAdmin = () => { if (account?.role !== 'admin') throw new Error('Mode lokal: masuk sebagai kader dulu.'); };
  async function login(credentials = {}) {
    const next = credentials.role === 'parent'
      ? { id: 'local-parent', role: 'parent', childId: credentials.childId || records[0]?.id, readOnly: true }
      : { id: 'local-admin', role: 'admin' };
    setAccount(next);
    return next;
  }
  async function logout() { setAccount(null); }
  async function importChildren(inputs) {
    requireAdmin();
    const next = prepareImportedChildren(inputs, records);
    persist(next);
    return next.length - records.length;
  }
  async function addChild(input, measurement = null) {
    requireAdmin();
    const base = prepareChild(input, records);
    persist([...records, measurement ? withMeasurements(base, [measurement]) : base]);
    return true;
  }
  async function addMeasurement(id, measurement) {
    requireAdmin();
    const child = records.find(item => item.id === id);
    if (!child) throw new Error('Balita tidak ditemukan.');
    const validated = validateMeasurement(child, measurement);
    persist(records.map(item => (item.id === id ? withMeasurements(item, [validated]) : item)));
    return true;
  }
  async function updateChild(id, updates) {
    requireAdmin();
    const allowed = Object.fromEntries(['nama', 'namaOrtu', 'tglLahir', 'gender', 'nik', 'telp', 'alamat', 'dusun', 'desa', 'panjangLahir', 'bbLahir'].filter(key => key in updates).map(key => [key, updates[key]]));
    persist(records.map(item => (item.id === id ? { ...item, ...allowed } : item)));
    return true;
  }
  async function deleteChild(id) {
    requireAdmin();
    persist(records.filter(item => item.id !== id));
    return true;
  }
  const db = { arca: { ...site, children: records } };
  const value = {
    db, account, initialized: true, error: '', login, logout,
    refresh: async () => account, currentTenant: 'arca', getTenantData: () => db.arca,
    importChildren, addChild, addMeasurement, updateChild, deleteChild
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocalDev() {
  const value = useContext(Context);
  if (!value) throw new Error('LocalDevProvider required');
  return value;
}
