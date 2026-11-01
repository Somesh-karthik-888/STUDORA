# STUDORA One-Click Startup Script for Windows PowerShell
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "             STARTING STUDORA WEB APPLICATION             " -ForegroundColor Cyan
Write-Host "     Smart Academic Planner with Wellbeing (Full-Stack)   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$ROOT_DIR = $PSScriptRoot
$PYTHON_EXE = "$ROOT_DIR\backend\venv\Scripts\python.exe"

# 1. Start Backend API Server in a new window
Write-Host "`n[1/3] Launching FastAPI Backend Server on http://127.0.0.1:8000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR'; & '$PYTHON_EXE' -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload"

# 2. Wait 3 seconds for backend initialization
Start-Sleep -Seconds 3

# 3. Start Frontend Vite Server in a new window
Write-Host "[2/3] Launching React Vite Frontend on http://127.0.0.1:5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR\frontend'; cmd.exe /c 'npm run dev -- --host 127.0.0.1 --port 5173'"

# 4. Open Default Web Browser
Write-Host "[3/3] Opening Browser to http://127.0.0.1:5173..." -ForegroundColor Green
Start-Sleep -Seconds 2
Start-Process "http://127.0.0.1:5173"

Write-Host "`n✓ STUDORA is running!" -ForegroundColor Cyan
Write-Host "• Frontend: http://127.0.0.1:5173" -ForegroundColor White
Write-Host "• Backend:  http://127.0.0.1:8000" -ForegroundColor White
Write-Host "• API Docs: http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "• Demo Account: rahul@studora.edu / Rahul123!" -ForegroundColor Yellow
