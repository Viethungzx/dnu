@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo   DNU CHAT - CUSTOMER / SELLER DEMO
echo ==========================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js LTS first.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 goto failed
)
echo Starting frontend and realtime chat server...
call npm run dev
goto end
:failed
echo Setup failed. Check the error above.
pause
:end
endlocal