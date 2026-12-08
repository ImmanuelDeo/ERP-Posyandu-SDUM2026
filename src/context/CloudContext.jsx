import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { requireCloud, supabase, parentLookupClient, result, readAll } from '../services/supabase';
import { assembleChildren, prepareBatch, site } from '../services/cloudRecords';
import { validateMeasurement } from '../utils/childRecords';
import { authenticate } from '../services/cloudLogin.js';
import { lookupParentChild, parentIdentification } from '../services/parentLookup.js';
const Context = createContext(null);
export function AuthProvider({ children }) {
  const [db, setDb] = useState({ arca: { ...site, children: [] } });
  const [account, setAccount] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const writing = useRef(false);
  const parentIdentity = useRef(null);
  function clear() { generation.current++; parentIdentity.current = null; setAccount(null); setDb({ arca: { ...site, children: [] } }); }
  async function refresh() {
    const current = ++generation.current;
    try {
      const client = requireCloud();
      if (parentIdentity.current) {
        const child = await lookupParentChild(parentLookupClient, parentIdentity.current);
        if (current !== generation.current) return null;
        const next = { id: child.id, childId: child.id, role: 'parent', readOnly: true };
        setDb({ arca: { ...site, children: [child] } });
        setAccount(next); setError(''); return next;
      }
      const { data, error: authError } = await client.auth.getUser();
      if (authError || !data.user) { clear(); return null; }
      if (result(await client.rpc('is_verified')) !== true) throw new Error('Akun belum disetujui pengelola. Hubungi kader.');
      const admin = result(await client.rpc('is_admin'));
      const [rows, measurements] = await Promise.all([readAll('children', 'id'), readAll('measurements', 'id')]);
      if (!admin) throw new Error('Gunakan nama ibu, nama anak, dan tanggal lahir untuk akses orang tua.');
      if (current !== generation.current) return null;
      const next = { id: data.user.id, role: admin ? 'admin' : 'parent' };
      setDb({ arca: { ...site, children: assembleChildren(rows, measurements) } });
      setAccount(next); setError(''); return next;
    } catch (err) { if (current === generation.current) { clear(); setError(err.message); } throw err; }
  }
  useEffect(() => {
    refresh().catch(() => {}).finally(() => setInitialized(true));
    const subscription = supabase?.auth.onAuthStateChange((event) => {
      // Login refreshes explicitly; overlapping SIGNED_IN callbacks can cancel it.
      // Never call Auth methods inside this callback (Supabase auth lock).
      if (event === 'SIGNED_OUT') clear();
    }).data.subscription;
    return () => { generation.current++; subscription?.unsubscribe(); };
  }, []);
  async function login(credentials) {
    clear(); setError('');
    requireCloud();
    if (credentials.role === 'parent') {
      parentIdentification(credentials);
      // Remove prior admin session before exposing any parent view.
      const signedOut = await supabase.auth.signOut({ scope: 'local' });
      if (signedOut.error) throw new Error('Sesi sebelumnya belum dapat ditutup. Coba lagi.');
      parentIdentity.current = { motherName: credentials.motherName, childName: credentials.childName, birthDate: credentials.birthDate };
    } else {
      await authenticate(requireCloud(), credentials);
    }
    try {
      const next = await refresh();
      if (!next || next.role !== credentials.role) throw new Error('Akses akun belum tersedia. Hubungi kader.');
      return next;
    } catch (err) { await logout(); throw err; }
  }
  async function logout() {
    clear();
    const response = await requireCloud().auth.signOut({ scope: 'local' });
    if (response.error) setError('Sesi tampilan ditutup. Logout server gagal; coba lagi sebelum meninggalkan perangkat.');
  }
  async function write(operation) {
    if (account?.role !== 'admin') throw new Error('Akses admin diperlukan.');
    if (writing.current) throw new Error('Penyimpanan sedang berjalan. Tunggu sebelum mencoba lagi.');
    writing.current = true;
    try {
      const value = await operation();
      try { await refresh(); } catch { throw new Error('Data tersimpan di cloud, tetapi muat ulang gagal. Jangan kirim ulang; muat ulang halaman untuk memeriksa.'); }
      return value;
    } finally { writing.current = false; }
  }
  const getTenantData = () => db.arca;
  const importChildren = inputs => write(async () => {
    const batch = prepareBatch(inputs, db.arca.children);
    return result(await requireCloud().rpc('import_children', { records: batch }));
  });
  const addChild = async (input, measurement = null) => { await importChildren([{ ...input, history: measurement ? [measurement] : [] }]); return true; };
  const addMeasurement = (id, measurement) => write(async () => {
    const child = db.arca.children.find(c => c.id === id);
    if (!child) throw new Error('Balita tidak ditemukan.');
    measurement = validateMeasurement(child, measurement);
    result(await requireCloud().from('measurements').insert({ child_id: id, tgl: measurement.tgl, usia: measurement.usia, bb: measurement.bb, tb: measurement.tb, lk: measurement.lk, lila: measurement.lila, ...(measurement.layanan ? { layanan: measurement.layanan } : {}) }));
    return true;
  });
  const deleteChild = id => write(async () => { result(await requireCloud().from('children').delete().eq('id', id).select('id').single()); return true; });
  const updateChild = (id, updates) => write(async () => {
    const allowed = Object.fromEntries(['nama','namaOrtu','tglLahir','gender','nik','telp','alamat','dusun','desa','panjangLahir','bbLahir'].filter(k => k in updates).map(k => [k, updates[k]]));
    result(await requireCloud().from('children').update(allowed).eq('id', id).select('id').single()); return true;
  });
  return <Context.Provider value={{ db, account, initialized, error, login, logout, refresh, currentTenant: 'arca', getTenantData, importChildren, addChild, addMeasurement, updateChild, deleteChild }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider required'); return value; }
