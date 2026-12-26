@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Opening the standalone preview instead.
  start "" "%~dp0AERVYX-RC49.html"
  exit /b
)
set PORT=8080
set AERVYX_OPEN=1
node serve.mjs
if errorlevel 1 pause
