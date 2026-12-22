@echo off
setlocal
cd /d "%~dp0Server"
echo Starting Shopy backend...
if not exist .env (
  echo ERROR: Server\.env was not found.
  echo Copy .env.example to .env and set MONGODB_URL and JWT_SECRET_KEY first.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing backend dependencies...
  call npm install
  if errorlevel 1 (pause & exit /b 1)
)
call npm run dev
pause
