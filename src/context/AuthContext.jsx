import { AuthProvider as CloudProvider, useAuth as useCloud } from './CloudContext';
import { DemoProvider, useDemo } from './DemoContext';
import { LocalDevProvider, useLocalDev } from './LocalDevContext';
export const isDemo =
  window.location.pathname.replace(/\/+$/, '').endsWith('/demo') ||
  new URLSearchParams(window.location.search).get('demo') === '1';
// Dev-only test mode: `import.meta.env.DEV` is false in every production build, so a stray flag cannot expose it.
export const isLocalDev = import.meta.env.DEV && import.meta.env.VITE_LOCAL_MODE === '1' && !isDemo;
// Mandiri (offline) mode: compiled in only when VITE_OFFLINE_MODE=1 at build time.
// Data lives in this browser's localStorage; nothing is sent to a server.
export const isOfflineMode = import.meta.env.VITE_OFFLINE_MODE === '1' && !isDemo && !isLocalDev;
const useLocalStore = isLocalDev || isOfflineMode;
export const AuthProvider = isDemo ? DemoProvider : useLocalStore ? LocalDevProvider : CloudProvider;
export const useAuth = isDemo ? useDemo : useLocalStore ? useLocalDev : useCloud;
