import { ageInMonths, prepareChild, withMeasurements } from '../utils/childRecords.js';
export const site = { id: 'arca', title: 'Posyandu Arca', district: 'Kelurahan Arcawinangun, Purwokerto Timur' };
export function assembleChildren(children, measurements) {
  const histories = new Map();
  for (const m of measurements) {
    if (!histories.has(m.child_id)) histories.set(m.child_id, []);
    histories.get(m.child_id).push({ tgl: m.tgl, usia: m.usia, bb: Number(m.bb), tb: Number(m.tb), lk: Number(m.lk), lila: Number(m.lila), ...(m.layanan ? { layanan: m.layanan } : {}) });
  }
  return children.map(c => {
    const history = (histories.get(c.id) || []).sort((a, b) => a.tgl.localeCompare(b.tgl));
    const last = history.at(-1);
    const { panjang_lahir, berat_lahir, ...rest } = c;
    return {
      ...rest, ...last, history,
      panjangLahir: panjang_lahir ?? rest.panjangLahir,
      bbLahir: berat_lahir ?? rest.bbLahir,
      usiaBulan: last?.usia ?? ageInMonths(c.tglLahir, new Date().toISOString().slice(0, 10))
    };
  });
}
export function prepareBatch(inputs, existing = []) {
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 1000) throw new Error('Batch harus 1–1000 balita.');
  const checked = [...existing];
  return inputs.map(input => {
    let child = prepareChild(input, checked);
    child = withMeasurements(child, input.history || []);
    checked.push(child);
    return child;
  });
}
