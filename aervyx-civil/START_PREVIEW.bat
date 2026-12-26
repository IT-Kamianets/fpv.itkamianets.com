@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is required. Open web\index.html for offline preview. & pause & exit /b 1)
start "" "http://127.0.0.1:8080"
node serve.mjs
pause
