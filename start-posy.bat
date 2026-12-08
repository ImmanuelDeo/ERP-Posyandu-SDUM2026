@echo off
title Posyandu Cerdas - Dev Server
cd /d "%~dp0"
if exist ".env" goto cloud
echo .env tidak ada: menjalankan mode mandiri (data di browser ini).
set VITE_OFFLINE_MODE=1
goto run
:cloud
echo .env ditemukan: menjalankan mode cloud.
:run
start "" http://localhost:5173/
npm run dev
