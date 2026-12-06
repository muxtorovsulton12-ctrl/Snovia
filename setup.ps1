# Snovia: Windows uchun bitta buyruqli o'rnatish (PowerShell)
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host "Avval Node.js 20+ o'rnating: https://nodejs.org"; exit 1 }
npm install
npm run dist
$setup = Get-ChildItem dist\*Setup*.exe | Select-Object -First 1
Start-Process $setup.FullName
