import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { demoRows, demoMeasurement, demoSite, findDemoChild } from '../services/demoStore.js';
import { requireCloud, result } from '../services/supabase.js';
import { validateMeasurement } from '../utils/childRecords.js';
const Context = createContext(null);
export function DemoProvider({ children }) {
  const [records, setRecords] = useState([]);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [initialized, setInitialized] = useState(false);
  const writing = useRef(false);
  async function request(operation = 'read', payload = {}) {
    return demoRows(result(await requireCloud().rpc('presentation_demo', { operation, payload })));
  }
  async function refresh() {
    try { const latest = await request(); setRecords(latest); setError(''); return latest; }
    catch (err) { setError(err.message); throw err; }
  }
  useEffect(() => { refresh().catch(() => {}).finally(() => setInitialized(true)); }, []);
  async function login({ role, identity }) {
    const latest = await refresh();
    if (role === 'admin') { setAccount({ role: 'admin', id: 'demo-kader' }); return; }
    const child = findDemoChild(latest, identity || {});
    if (!child) throw new Error('Pilih ibu, anak, dan tanggal fiktif yang cocok.');
    setAccount({ role: 'parent', id: 'demo-parent', childId: child.id });
  }
  // ponytail: public bounded fictional sandbox; role is presentation only, not Auth.
  async function write(operation, payload = {}) {
    if (account?.role !== 'admin') throw new Error('Masuk sebagai kader demo untuk mengubah data.');
    if (writing.current) throw new Error('Tunggu penyimpanan selesai.');
    writing.current = true;
    try { const latest = await request(operation, payload); setRecords(latest); setError(''); return true; }
    finally { writing.current = false; }
  }
  const disabled = async () => { throw new Error('Demo hanya menambah anak bernomor dan pengukuran fiktif. Impor/edit/hapus identitas dinonaktifkan.'); };
  const tenant = { ...demoSite, children: account?.role === 'parent' ? records.filter(c => c.id === account.childId) : account ? records : [] };
  return <Context.Provider value={{ demo: true, demoChildren: records, initialized, error, account, db: { arca: tenant }, currentTenant: 'arca', getTenantData: () => tenant, refresh,
    login, logout: async () => setAccount(null),
    addChild: (input) => input && Object.keys(input).length ? disabled() : write('add'),
    addMeasurement: (id, measurement) => {
      const child = records.find(c => c.id === id);
      if (!child) return Promise.reject(new Error('Anak demo tidak ditemukan.'));
      return write('measure', demoMeasurement(id, validateMeasurement(child, measurement)));
    },
    importChildren: disabled, updateChild: disabled, deleteChild: disabled,
  }}>{children}</Context.Provider>;
}
export const useDemo = () => useContext(Context);

