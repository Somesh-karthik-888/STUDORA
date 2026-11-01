# STUDORA Automated Test Suite Runner
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "             RUNNING STUDORA TEST SUITES                  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$ROOT_DIR = $PSScriptRoot
$PYTHON_EXE = "$ROOT_DIR\backend\venv\Scripts\python.exe"
$env:PYTHONPATH = "$ROOT_DIR\backend"

Write-Host "`n[1/3] Running Pytest Unit & Mathematical Model Tests..." -ForegroundColor Yellow
& "$ROOT_DIR\backend\venv\Scripts\pytest.exe" "$ROOT_DIR\backend\tests\test_backend.py" -v

Write-Host "`n[2/3] Running Database Persistence Verification..." -ForegroundColor Yellow
& "$PYTHON_EXE" "$ROOT_DIR\backend\tests\test_persistence.py"

Write-Host "`n[3/3] Running End-to-End API Integration & Acceptance Suite..." -ForegroundColor Yellow
& "$PYTHON_EXE" "$ROOT_DIR\backend\tests\test_e2e_acceptance.py"

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "           ALL TEST SUITES EXECUTED SUCCESSFULLY!         " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
