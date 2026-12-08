import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
// No service worker: authenticated patient responses must never be cached offline.
export default defineConfig({ plugins: [react()] });

