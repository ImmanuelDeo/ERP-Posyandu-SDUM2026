export const PARENT_LOOKUP_ERROR = 'Identitas tidak cocok atau tidak tersedia. Periksa nama lengkap dan tanggal lahir, atau hubungi kader.';
export function parentIdentification({ motherName, childName, birthDate }) {
  if (![motherName, childName].every(value => typeof value === 'string' && value.trim().length >= 2 && value.length <= 120)
      || typeof birthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) throw new Error(PARENT_LOOKUP_ERROR);
  const date = new Date(`${birthDate}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== birthDate
      || birthDate < '2000-01-01' || birthDate > new Date().toISOString().slice(0, 10)) throw new Error(PARENT_LOOKUP_ERROR);
  return { mother_name: motherName, child_name: childName, birth_date: birthDate };
}
// Deliberately weak identification, not authentication. No Auth session or storage.
export async function lookupParentChild(client, identification) {
  const input = parentIdentification(identification);
  try {
    const { data, error } = await client.rpc('lookup_parent_child', input);
    if (error || !data || typeof data.id !== 'string' || !Array.isArray(data.history)) throw new Error(PARENT_LOOKUP_ERROR);
    // Explicit allowlist: never pass NIK, phone, address, or other server extras to portal.
    const history = data.history.map(m => ({ tgl: m.tgl, usia: m.usia, bb: Number(m.bb), tb: Number(m.tb), lk: Number(m.lk), lila: Number(m.lila) })).sort((a, b) => a.tgl.localeCompare(b.tgl));
    const last = history.at(-1);
    return { id: data.id, nama: data.nama, namaOrtu: data.namaOrtu, tglLahir: data.tglLahir, gender: data.gender, history, ...last, usiaBulan: last?.usia ?? 0 };
  } catch { throw new Error(PARENT_LOOKUP_ERROR); }
}
