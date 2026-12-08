@echo off
title Posyandu Cerdas - Dev Server
cd /d "%~dp0"
if not exist ".env" (
  echo File .env belum ada. Salin .env.example lalu isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.
  pause
  exit /b 1
)
start "" http://localhost:5173/
npm run dev
