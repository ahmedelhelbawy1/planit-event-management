<#
PowerShell helper to install dependencies for backend and frontend
Safe: does not delete any tracked files. Run from repository root like:

  .\scripts\setup-dev.ps1

#>

Write-Host "Running Planit-Web setup script" -ForegroundColor Cyan

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $root

if (Test-Path "backend\package.json") {
  Write-Host "Installing backend dependencies..." -ForegroundColor Green
  Set-Location "backend"
  npm install
  Set-Location $root
} else {
  Write-Host "No backend/package.json found, skipping backend." -ForegroundColor Yellow
}

if (Test-Path "frontend\package.json") {
  Write-Host "Installing frontend dependencies..." -ForegroundColor Green
  Set-Location "frontend"
  if (Test-Path "package-lock.json") {
    Write-Host "package-lock.json found — running 'npm ci' for reproducible install" -ForegroundColor Green
    npm ci
  } else {
    Write-Host "No package-lock.json — running 'npm install'" -ForegroundColor Yellow
    npm install
  }
  Set-Location $root
} else {
  Write-Host "No frontend/package.json found, skipping frontend." -ForegroundColor Yellow
}

Write-Host "Setup complete. Start backend with 'cd backend && npm run dev' and frontend with 'cd frontend && npm start'" -ForegroundColor Cyan
