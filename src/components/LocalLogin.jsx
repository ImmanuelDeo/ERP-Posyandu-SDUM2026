import { useState } from 'react';
import { useAuth, isOfflineMode } from '../context/AuthContext';

// Layar masuk khusus `npm run dev` dengan VITE_LOCAL_MODE=1. Tidak pernah tampil di build produksi.
export default function LocalLogin() {
  const { login, error } = useAuth();
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const enter = async credentials => {
    setBusy(true); setFail('');
    try { await login(credentials); } catch (err) { setFail(err.message); } finally { setBusy(false); }
  };
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <p className="text-[10px] font-bold tracking-widest text-amber-600">
          {isOfflineMode ? 'MODE MANDIRI · DATA DI PERANGKAT INI' : 'MODE LOKAL · HANYA UNTUK UJI'}
        </p>
        <h1 className="mt-2 text-xl font-black text-slate-800">Posyandu Cerdas</h1>
        <p className="mt-1 text-xs text-slate-500">
          {isOfflineMode
            ? 'Data contoh dan data baru tersimpan di browser ini. Tidak ada data yang dikirim ke server; unduh Excel sebagai cadangan.'
            : 'Data contoh disimpan di browser ini, tidak menyentuh Supabase. Hilang bila penyimpanan situs dibersihkan.'}
        </p>
        <button
          type="button"
          onClick={() => enter({ role: 'admin' })}
          disabled={busy}
          className="mt-5 w-full py-2.5 rounded-xl bg-posyandu-700 text-white text-sm font-bold disabled:opacity-60"
        >
          Masuk sebagai Admin / Kader
        </button>
        <button
          type="button"
          onClick={() => enter({ role: 'parent' })}
          disabled={busy}
          className="mt-2 w-full py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold disabled:opacity-60"
        >
          Lihat sebagai Orang Tua
        </button>
        {(fail || error) && <p role="alert" className="mt-3 text-xs text-red-600">{fail || error}</p>}
        <button
          type="button"
          onClick={() => { localStorage.removeItem('posyandu:localdev:v1'); window.location.reload(); }}
          className="mt-4 w-full text-[11px] text-slate-400 underline"
        >
          Muat ulang data contoh
        </button>
      </div>
    </main>
  );
}
