import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Beranda from './components/Beranda';
import BukuData from './components/BukuData';
import Perkembangan from './components/Perkembangan';
import InputUkur from './components/InputUkur';
import EnterPage from './components/EnterPage';
import CloudLogin from './components/CloudLogin';
import DemoLogin from './components/DemoLogin';
import { isDemo, isLocalDev, isOfflineMode } from './context/AuthContext';
import LocalLogin from './components/LocalLogin';
import { DEMO_NOTICE } from './services/demoStore';
import PortalOrtu from './components/PortalOrtu';
import Tentang from './components/Tentang';
import { Home, BookOpen, TrendingUp, PlusCircle, LogOut, Info } from 'lucide-react';
function AppContent() {
  const { initialized, account, db, error, logout, refresh } = useAuth();
  const [screen, setScreen] = useState('welcome');
  const [activeTab, setActiveTab] = useState('beranda');
  const [childIdForPerkembangan, setChildIdForPerkembangan] = useState(null);
  const tenant = db.arca;
  const handleSelectChild = id => { setChildIdForPerkembangan(id); setActiveTab('perkembangan'); };
  const handleInputSuccess = handleSelectChild;
  const handleAddNewChild = () => setActiveTab('buku-data');
  const handleOpenTentang = () => setScreen('tentang');
  const handleLogout = async () => { setScreen('login'); try { await logout(); } catch { /* Context clears data before network logout. */ } };
  if (!initialized) return <main className="p-6" role="status">Memuat sistem cloud…</main>;
  if (screen === 'tentang') return <Tentang onBack={() => setScreen('welcome')} />;
  if (!account) {
    if (isLocalDev || isOfflineMode) return <LocalLogin />;
    if (isDemo) return <DemoLogin />;
    if (screen === 'welcome') return <>{error && <p role="alert" className="p-3 bg-amber-50 text-xs">{error}</p>}<EnterPage posyanduList={[]} onOpenLogin={() => setScreen('login')} onOpenTentang={handleOpenTentang} /></>;
    return <CloudLogin onBack={() => setScreen('welcome')} />;
  }
  if (account.role === 'parent') {
    const child = account.childId ? tenant.children.find(c => c.id === account.childId) : tenant.children[0];
    return <><div className="p-3 bg-teal-50 flex gap-3"><span>Catatan anak • hanya baca</span><button onClick={() => refresh().catch(() => {})}>Muat ulang</button></div><PortalOrtu child={child} tenant={tenant} onLogout={handleLogout} onOpenTentang={handleOpenTentang} /></>;
  }
  // TAMPILAN D: DASHBOARD UTAMA OPERASIONAL POSYANDU (ADMIN / KADER)
  const navItems = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'buku-data', label: 'Buku Data', icon: BookOpen },
    { id: 'perkembangan', label: 'Perkembangan', icon: TrendingUp },
    { id: 'input-ukur', label: 'Input Ukur', icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800 flex flex-col overflow-x-hidden antialiased">
      {/* Top Header - Responsif Melebar di Tablet & Desktop */}
      <header className="sticky top-0 z-40 bg-posyandu-700 text-white shadow-md w-full">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sm:gap-6">
          {/* Posyandu Active & Switch Stand Button */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('beranda')}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-teal-200 transition flex-shrink-0"
              title="Posyandu Arca"
            >
              <span className="text-xs font-bold">Arca</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-black text-xs sm:text-sm tracking-tight truncate leading-tight">
                  {tenant?.title || 'Posyandu Cerdas'}
                </h1>
                <span className="bg-teal-500/30 text-teal-100 text-[8px] font-extrabold px-1.5 py-0.2 rounded border border-white/20 flex-shrink-0">
                  ERP
                </span>
              </div>
              <p className="text-[10px] text-teal-100/80 truncate leading-none mt-0.5">
                {tenant?.district || 'Kabupaten Banyumas'}
              </p>
            </div>
          </div>

          {/* Tombol Halaman Tentang, Badge Petugas & Tombol Logout ke Layar Awal */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => handleOpenTentang('app')}
              className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-teal-100 text-xs font-bold transition flex items-center gap-1.5 border border-white/20"
              title="Tentang Posyandu Cerdas"
              aria-label="Tentang Posyandu Cerdas"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tentang</span>
            </button>
            <span className="text-[10px] font-bold text-teal-100 bg-white/10 border border-white/20 px-2.5 py-1 rounded-lg hidden xs:inline-block">
              Admin Posyandu
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-teal-100 text-xs font-bold transition flex items-center gap-1"
              title="Keluar / Logout Akun"
              aria-label="Keluar / Logout Akun"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {isDemo && <div className="p-3"><button className="underline" onClick={() => refresh().catch(() => {})}>Muat ulang cloud antarperangkat</button>{error && <p role="alert">{error}</p>}</div>}
      {/* Main Content Area */}
      <main id="appMainScroll" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-32 overflow-y-auto no-scrollbar">
        {activeTab === 'beranda' && <Beranda />}
        {activeTab === 'buku-data' && (
          <BukuData
            onSelectChild={handleSelectChild}
            onAddNewChild={handleAddNewChild}
          />
        )}
        {activeTab === 'perkembangan' && (
          <Perkembangan initialChildId={childIdForPerkembangan} />
        )}
        {activeTab === 'input-ukur' && (
          <InputUkur onSuccess={handleInputSuccess} />
        )}
      </main>

      {/* Bottom Navigation Bar - Full Width di Mobile, Floating Capsule Elegan di Tablet & Laptop */}
      <nav className="fixed bottom-0 sm:bottom-5 left-0 right-0 sm:left-auto sm:right-auto sm:inset-x-0 sm:max-w-lg sm:mx-auto h-16 sm:h-15 bg-white/95 sm:bg-white/90 backdrop-blur-md border-t sm:border border-slate-200/90 sm:rounded-2xl z-40 shadow-lg sm:shadow-xl w-full flex items-center">
        <div className="w-full h-full flex items-center justify-around px-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 h-full flex flex-col items-center justify-center transition-all ${
                  isActive ? 'text-posyandu-700 font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className={`p-1 rounded-xl transition ${isActive ? 'bg-teal-50 text-posyandu-700' : ''}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      {isDemo ? <aside className="bg-amber-100 text-amber-950 p-3 text-center text-sm font-bold" role="note">{DEMO_NOTICE}. Jangan masukkan data sungguhan.</aside> : null}
      {isOfflineMode ? <aside className="bg-slate-800 text-slate-100 p-2 text-center text-xs font-bold" role="note">Mode mandiri: data tersimpan di browser ini, bukan server. Unduh Excel sebagai cadangan.</aside> : null}
      {isLocalDev ? <aside className="bg-slate-800 text-slate-100 p-2 text-center text-xs font-bold" role="note">Mode lokal (dev): data contoh di browser ini, tidak dikirim ke Supabase.</aside> : null}
      <AppContent />
    </AuthProvider>
  );
}

