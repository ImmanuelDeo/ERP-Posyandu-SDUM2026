import { assembleChildren } from './cloudRecords.js';
export const DEMO_NOTICE = 'DEMO CLOUD — data fiktif publik, dibagikan antarperangkat. Bukan autentikasi aman / bukan produksi';
export const demoSite = { id: 'arca', title: 'Posyandu Demo Fiktif', district: 'Wilayah Simulasi' };
export function findDemoChild(children, { mother, child, dob }) {
  return children.find(c => c.namaOrtu === mother && c.nama === child && c.tglLahir === dob);
}
export function demoRows(data) { return assembleChildren(data.children, data.measurements); }
export function demoMeasurement(id, measurement) {
  if (!/^(?:[1-9]|[12][0-9]|30)$/.test(String(id))) throw new Error('ID demo tidak valid.');
  return { child_id: Number(id), ...Object.fromEntries(['tgl','usia','bb','tb','lk','lila'].map(k => [k, measurement[k]])), ...(measurement.layanan ? { layanan: measurement.layanan } : {}) };
}

