param()

Write-Host "Run Dev Script for HyperEmail"

# Check required env vars
$missing = @()
if (-not $env:SUPABASE_URL -and -not $env:DATABASE_URL) { $missing += 'SUPABASE_URL or DATABASE_URL' }
if (-not $env:SUPABASE_SERVICE_ROLE -and -not $env:DATABASE_URL) { $missing += 'SUPABASE_SERVICE_ROLE (or DATABASE_URL)' }

if ($missing.Count -gt 0) {
    Write-Host "Warning: missing environment variables: $($missing -join ', ')" -ForegroundColor Yellow
    Write-Host "You can still proceed, but the server/worker may exit if DB is not accessible." -ForegroundColor Yellow
}

$serverLog = Join-Path -Path (Get-Location) -ChildPath 'logs\server.log'
$workerLog = Join-Path -Path (Get-Location) -ChildPath 'logs\worker.log'

New-Item -ItemType Directory -Path (Split-Path $serverLog) -Force | Out-Null

Write-Host "Starting server... (logs -> $serverLog)"
Start-Process -FilePath 'powershell.exe' -ArgumentList "-NoExit","-Command","node server.js 2>&1 | Out-File -FilePath '$serverLog' -Encoding utf8"

Start-Sleep -Seconds 2

Write-Host "Starting worker... (logs -> $workerLog)"
Start-Process -FilePath 'powershell.exe' -ArgumentList "-NoExit","-Command","node tools/worker_send_pending.js 2>&1 | Out-File -FilePath '$workerLog' -Encoding utf8"

Write-Host "Server and worker started in new windows. Tail logs in 'logs' folder." -ForegroundColor Green
