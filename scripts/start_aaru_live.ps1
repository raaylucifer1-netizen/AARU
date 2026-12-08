# AARU Live Startup Script (FastAPI :8000 + Cloudflare Tunnel + Vercel Sync)
# Run from D:\AARU:
#   powershell -ExecutionPolicy Bypass -File .\scripts\start_aaru_live.ps1

$ErrorActionPreference = "Stop"
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;" + $env:Path

$RepoRoot = Split-Path -Parent $PSScriptRoot
$PythonExe = Join-Path $RepoRoot ".venv\Scripts\python.exe"
$CloudflaredExe = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
$WebDir = Join-Path $RepoRoot "web"
$TunnelLog = Join-Path $env:TEMP "aaru_cloudflared.log"

Write-Host "`n[1/4] Checking FastAPI AI Engine (http://127.0.0.1:8000)..." -ForegroundColor Cyan
$engineUp = $false
try {
    $null = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -TimeoutSec 2
    $engineUp = $true
    Write-Host "  -> FastAPI is already running." -ForegroundColor Green
} catch {
    Write-Host "  -> Starting FastAPI on port 8000..." -ForegroundColor Yellow
    Start-Process -FilePath $PythonExe `
        -ArgumentList "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000" `
        -WorkingDirectory $RepoRoot `
        -WindowStyle Minimized
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 2
        try {
            $h = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -TimeoutSec 2
            if ($h.status -eq "ok" -or $h.two_tower_loaded) {
                $engineUp = $true
                break
            }
        } catch {}
    }
    if (-not $engineUp) { throw "FastAPI failed to start on port 8000." }
    Write-Host "  -> FastAPI started successfully." -ForegroundColor Green
}

Write-Host "`n[2/4] Starting fresh Cloudflare Quick Tunnel..." -ForegroundColor Cyan
Get-Process -Name cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
if (Test-Path $TunnelLog) { Remove-Item $TunnelLog -Force }

Start-Process -FilePath $CloudflaredExe `
    -ArgumentList "tunnel", "--protocol", "http2", "--url", "http://127.0.0.1:8000", "--no-autoupdate", "--logfile", $TunnelLog `
    -WindowStyle Minimized

$TunnelUrl = $null
for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path $TunnelLog) {
        $raw = Get-Content $TunnelLog -Raw -ErrorAction SilentlyContinue
        if ($raw -match "https://[a-z0-9-]+\.trycloudflare\.com") {
            $TunnelUrl = $Matches[0]
            break
        }
    }
}

if (-not $TunnelUrl) {
    throw "Could not detect trycloudflare.com URL in $TunnelLog"
}
Write-Host "  -> Tunnel URL: $TunnelUrl" -ForegroundColor Green

Write-Host "`n[3/4] Updating Vercel FASTAPI_URL for aaru-studio..." -ForegroundColor Cyan
Push-Location $WebDir
try {
    & vercel env update FASTAPI_URL production --value $TunnelUrl --yes
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  -> Trying vercel env add..." -ForegroundColor Yellow
        $TunnelUrl | & vercel env add FASTAPI_URL production --force
    }
    Write-Host "`n[4/4] Redeploying aaru-studio to Vercel production..." -ForegroundColor Cyan
    & vercel deploy --prod --yes
} finally {
    Pop-Location
}

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host " AARU LIVE!" -ForegroundColor Green
Write-Host " Tunnel URL : $TunnelUrl"
Write-Host " Studio URL : https://aaru-studio.vercel.app"
Write-Host "=========================================`n" -ForegroundColor Green
