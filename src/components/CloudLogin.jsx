import { useState } from 'react';
import { ArrowLeft, ArrowRight, HeartHandshake } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function CloudLogin({ onBack }) {
  const { login, error } = useAuth();
  const [role, setRole] = useState('admin');
  const [username, setUsername] = useState('admin@posyandu.com');
  const [password, setPassword] = useState('');
  const [motherName, setMotherName] = useState('');
  const [childName, setChildName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setMessage('');
    try { await login(role === 'parent' ? { role, motherName, childName, birthDate } : { role, username, password }); }
    catch (err) { setMessage(err.message); }
    finally { setPassword(''); setBusy(false); }
  }
  return <main className="min-h-screen bg-[#FCF9F4] px-4 py-8 flex items-center justify-center"><section className="w-full max-w-md space-y-5">
    <button className="min-h-12 inline-flex items-center gap-2 font-semibold text-sm text-teal-800" onClick={onBack}><ArrowLeft className="w-4 h-4" />Kembali ke beranda</button>
    <div className="rounded-3xl bg-teal-800 text-white p-6 space-y-3"><HeartHandshake className="w-8 h-8 text-teal-100" /><p className="text-xs uppercase tracking-widest text-teal-100">Posyandu Arca</p><h1 className="font-serif text-3xl font-bold leading-tight">Tumbuh sehat,<br />terpantau bersama.</h1><p className="text-sm leading-relaxed text-teal-50">Masuk untuk melihat catatan dan perkembangan buah hati.</p></div>
    <p className="text-sm">{role === 'parent' ? 'Isi nama lengkap ibu, nama lengkap anak, dan tanggal lahir sesuai catatan kader. Tanpa email, password, atau OTP.' : 'Gunakan akun admin dari pengelola. Lupa password? Hubungi kader.'}</p>
    <form className="bg-white p-5 sm:p-6 rounded-3xl border border-[#E8E2D5] shadow-warm-card space-y-4" onSubmit={submit}>
      <label className="block text-sm font-semibold text-slate-700">Akses<select value={role} disabled={busy} onChange={e => { setRole(e.target.value); setUsername(e.target.value === 'admin' ? 'admin@posyandu.com' : ''); setPassword(''); setMessage(''); }} className="block w-full min-h-[52px] mt-2 border border-slate-200 bg-slate-50 px-3 rounded-2xl"><option value="admin">Admin / Kader</option><option value="parent">Orang Tua</option></select></label>
      {role === 'parent' ? <>
        <label className="block text-sm font-semibold text-slate-700">Nama lengkap ibu<input name="motherName" autoComplete="off" required minLength={2} maxLength={120} disabled={busy} value={motherName} onChange={e => setMotherName(e.target.value)} className="block w-full min-h-[52px] mt-2 border rounded-2xl px-4" /></label>
        <label className="block text-sm font-semibold text-slate-700">Nama lengkap anak<input name="childName" autoComplete="off" required minLength={2} maxLength={120} disabled={busy} value={childName} onChange={e => setChildName(e.target.value)} className="block w-full min-h-[52px] mt-2 border rounded-2xl px-4" /></label>
        <label className="block text-sm font-semibold text-slate-700">Tanggal lahir anak<input name="birthDate" type="date" required min="2000-01-01" max={today} disabled={busy} value={birthDate} onChange={e => setBirthDate(e.target.value)} className="block w-full min-h-[52px] mt-2 border rounded-2xl px-4" /></label>
        <p className="text-xs text-amber-900" role="note">Identifikasi sederhana, bukan autentikasi aman. Siapa pun yang mengetahui kedua nama lengkap dan tanggal lahir dapat melihat catatan pertumbuhan anak. Akses hanya baca.</p>
      </> : <>
      <label className="block text-sm font-semibold text-slate-700">Username atau email<input className="block w-full min-h-[52px] mt-2 border rounded-2xl px-4" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={254} disabled={busy} value={username} onChange={e => setUsername(e.target.value)} placeholder="admin@posyandu.com" /></label>
      <label className="block text-sm font-semibold text-slate-700">Password<input type="password" name="password" placeholder="Masukkan password akun" autoComplete="current-password" required maxLength={128} disabled={busy} value={password} onChange={e => setPassword(e.target.value)} className="block mt-2 w-full min-h-[52px] border border-slate-200 bg-slate-50 rounded-2xl px-4 text-sm focus:outline-none focus:ring-4 focus:ring-teal-700/10 focus:border-teal-600" /></label>
      </>}
      {(message || error) && <p role="alert" className="bg-amber-50 p-3 text-sm">{message || error}</p>}
      <button disabled={busy} className="min-h-[52px] bg-teal-700 hover:bg-teal-800 text-white rounded-full w-full font-bold flex items-center justify-center gap-2 disabled:opacity-50">{busy ? 'Memproses…' : 'Masuk'}<ArrowRight className="w-4 h-4" /></button>
    </form>
  </section></main>;
}
