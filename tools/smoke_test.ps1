# smoke_test.ps1
# Démarre le serveur en arrière-plan, attend qu'il écoute, puis récupère /login
param(
  [int]$Port = 3000,
  [int]$TimeoutSec = 20
)

Write-Host "Starting smoke test: port=$Port timeout=${TimeoutSec}s"

# Start server in a new PowerShell process (use powershell for Windows PowerShell compatibility)
$env:PORT = $Port
$psExe = (Get-Command powershell.exe -ErrorAction SilentlyContinue).Source
if (-not $psExe) { $psExe = 'powershell' }
$server = Start-Process -FilePath $psExe -ArgumentList '-NoProfile','-NoLogo','-Command','npm start' -PassThru -WindowStyle Hidden

$start = Get-Date
$ok = $false
while ((Get-Date) -lt $start.AddSeconds($TimeoutSec)) {
  try {
    $resp = Invoke-RestMethod -Uri "http://localhost:$Port/login" -Method Get -ErrorAction Stop
    if ($resp) { $ok = $true; break }
  } catch {
    Start-Sleep -Seconds 1
  }
}

if ($ok) {
  Write-Host "Smoke test successful: /login reachable"
  Invoke-RestMethod -Uri "http://localhost:$Port/login" -OutFile .\login.html
  Write-Host "Saved login.html"
  exit 0
} else {
  Write-Host "Smoke test failed: /login not reachable after ${TimeoutSec}s"
  # collect last 200 lines of npm-debug (if present)
  exit 2
}
