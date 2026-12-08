import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
export default function DemoLogin() {
  const { login, error, demoChildren, refresh } = useAuth();
  const [identity, setIdentity] = useState({ mother: '', child: '', dob: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function enter(role) {
    setBusy(true); setMessage('');
    try { await login({ role, identity }); } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-slate-50 p-6"><section className="max-w-md mx-auto space-y-5">
    <h1 className="text-2xl font-bold">Demo Presentasi Cloud</h1>
    <p>Data fiktif publik dibagikan antar-HP. Bukan akun aman, bukan produksi. Jangan masukkan data sungguhan. Batas 30 anak / 100 pemeriksaan.</p>
    <button disabled={busy} className="w-full rounded-xl bg-teal-700 text-white p-4 font-bold" onClick={() => enter('admin')}>Masuk kader demo</button>
    <form className="bg-white rounded-xl p-5 space-y-4 border" onSubmit={e => { e.preventDefault(); enter('parent'); }}>
      <h2 className="font-bold">Orang tua demo</h2>
      <p className="text-sm">Contoh: Ibu Demo 1 / Anak Demo 1 / 2025-01-15. Semua identitas dibuat sistem.</p>
      {['mother', 'child', 'dob'].map(key => <label key={key} className="block">{key === 'mother' ? 'Ibu fiktif' : key === 'child' ? 'Anak fiktif' : 'Tanggal lahir sintetis'}<select className="block border rounded-lg p-3 w-full" name={key} required value={identity[key]} onChange={e => setIdentity({ ...identity, [key]: e.target.value })}><option value="">Pilih</option>{[...new Set(demoChildren.map(c => key === 'mother' ? c.namaOrtu : key === 'child' ? c.nama : c.tglLahir))].map(v => <option key={v}>{v}</option>)}</select></label>)}
      <button disabled={busy} className="rounded-xl bg-teal-700 text-white p-3 w-full">Masuk orang tua demo</button>
    </form>
    {(message || error) && <p role="alert">{message || error}</p>}
    <button onClick={() => refresh().catch(err => setMessage(err.message))} className="underline">Muat ulang cloud</button>
    <a className="block underline" href={import.meta.env.BASE_URL}>Kembali ke akses akun terverifikasi</a>
  </section></main>;
}

