<#
Sawt: start the whole demo with one command (Windows PowerShell).

  .\start.ps1            Local demo: all three models at http://127.0.0.1:8000
  .\start.ps1 -Online    Public HTTPS link through a free Cloudflare tunnel (Whisper small + R6 only)

If Windows says running scripts is disabled, start it like this instead:
  powershell -ExecutionPolicy Bypass -File .\start.ps1 -Online

Stop everything with Ctrl+C. Logs are written to the logs\ folder.
R8 is research use only (MGB-3): -Online never loads it, so it is never on a public link.
#>
param(
    [switch]$Online,
    [int]$Port = 8000
)
$ErrorActionPreference = 'Stop'

$root     = $PSScriptRoot
$backend  = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$python   = Join-Path $backend '.venv\Scripts\python.exe'
$logs     = Join-Path $root 'logs'
New-Item -ItemType Directory -Force $logs | Out-Null

function Stop-Demo([string]$message) {
    Write-Host ""
    Write-Host $message -ForegroundColor Red
    Write-Host ""
    exit 1
}

function Find-Cloudflared {
    $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($p in @("${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe", "$env:ProgramFiles\cloudflared\cloudflared.exe")) {
        if (Test-Path $p) { return $p }
    }
    return $null
}

# ---- 1. Checks ---------------------------------------------------------------
if (-not (Test-Path $python)) {
    Stop-Demo "No Python environment in backend\.venv. Do the backend setup in README.md (Quick start, step 3) first."
}
$cloudflared = $null
if ($Online) {
    $cloudflared = Find-Cloudflared
    if (-not $cloudflared) {
        Stop-Demo "cloudflared is not installed. Run:  winget install --id Cloudflare.cloudflared   then open a new PowerShell window and try again."
    }
}
$busy = $false
try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', $Port); $c.Close(); $busy = $true } catch { }
if ($busy) {
    Stop-Demo "Port $Port is already in use (is another backend still running?). Close it, or start with -Port 8010."
}
foreach ($m in @('R6') + $(if ($Online) { @() } else { @('R8') })) {
    if (-not (Test-Path (Join-Path $backend "models\$m\config.json"))) {
        Write-Host "Note: backend\models\$m has no model files, so $m will be skipped (see README, section 1)." -ForegroundColor Yellow
    }
}

# ---- 2. Build the web page if it is missing or older than the source ---------
$dist = Join-Path $frontend 'dist\index.html'
$newest = Get-ChildItem (Join-Path $frontend 'src'), (Join-Path $frontend 'index.html') -Recurse -File |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not (Test-Path $dist) -or (Get-Item $dist).LastWriteTime -lt $newest.LastWriteTime) {
    if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { Stop-Demo "npm not found: install Node.js LTS from nodejs.org, then open a new window." }
    Write-Host "Building the web page..." -ForegroundColor Cyan
    Push-Location $frontend
    try {
        if (-not (Test-Path 'node_modules')) {
            & npm.cmd install --no-audit --no-fund
            if ($LASTEXITCODE) { Stop-Demo "npm install failed." }
        }
        & npm.cmd run build
        if ($LASTEXITCODE) { Stop-Demo "npm run build failed." }
    } finally { Pop-Location }
}

# ---- 3. Start the backend (it also serves the built page) --------------------
if ($Online) { $env:ASR_MODELS = 'small,r6' } else { Remove-Item Env:ASR_MODELS -ErrorAction SilentlyContinue }

$backendProc = $null
$tunnelProc  = $null
try {
    Write-Host "Starting the backend (the first start downloads Whisper small, about 1 GB)..." -ForegroundColor Cyan
    $backendProc = Start-Process -FilePath $python -WorkingDirectory $backend -NoNewWindow -PassThru `
        -ArgumentList '-m', 'uvicorn', 'app:app', '--host', '127.0.0.1', '--port', "$Port" `
        -RedirectStandardOutput (Join-Path $logs 'backend.out.log') -RedirectStandardError (Join-Path $logs 'backend.log')

    $health = $null
    for ($i = 0; $i -lt 900 -and -not $health; $i++) {
        if ($backendProc.HasExited) { Stop-Demo "The backend stopped while starting. See logs\backend.log" }
        try { $health = Invoke-RestMethod "http://127.0.0.1:$Port/api/health" -TimeoutSec 2 } catch { Start-Sleep -Seconds 1 }
    }
    if (-not $health) { Stop-Demo "The backend did not start within 15 minutes. See logs\backend.log" }
    Write-Host ("Backend ready on {0}: {1}" -f $health.device, ($health.models -join ', ')) -ForegroundColor Green

    # ---- 4. Public link through a Cloudflare quick tunnel --------------------
    $url = "http://127.0.0.1:$Port"
    if ($Online) {
        Write-Host "Opening the Cloudflare tunnel..." -ForegroundColor Cyan
        $tunnelLog = Join-Path $logs 'tunnel.log'
        Remove-Item $tunnelLog -ErrorAction SilentlyContinue
        $tunnelProc = Start-Process -FilePath $cloudflared -NoNewWindow -PassThru `
            -ArgumentList 'tunnel', '--no-autoupdate', '--url', "http://127.0.0.1:$Port" `
            -RedirectStandardOutput (Join-Path $logs 'tunnel.out.log') -RedirectStandardError $tunnelLog
        $url = $null
        for ($i = 0; $i -lt 90 -and -not $url; $i++) {
            Start-Sleep -Seconds 1
            if ($tunnelProc.HasExited) { break }
            if (Test-Path $tunnelLog) {
                $hit = Select-String -Path $tunnelLog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1
                if ($hit) { $url = $hit.Matches[0].Value }
            }
        }
        if (-not $url) { Stop-Demo "The Cloudflare tunnel did not start. Check the internet connection and logs\tunnel.log" }
        # the new address needs a few seconds before it answers
        for ($i = 0; $i -lt 30; $i++) {
            try { Invoke-RestMethod "$url/api/health" -TimeoutSec 5 | Out-Null; break } catch { Start-Sleep -Seconds 2 }
        }
    }

    Write-Host ""
    Write-Host "  Sawt is running:  $url" -ForegroundColor Green
    if ($Online) {
        Write-Host "  Anyone with this link can use it while this window stays open and the laptop stays awake." -ForegroundColor Green
        Write-Host "  The link changes every time you start; send the new one to the team." -ForegroundColor Green
    }
    Write-Host "  Press Ctrl+C to stop." -ForegroundColor Green
    Write-Host ""

    while (-not $backendProc.HasExited -and (-not $tunnelProc -or -not $tunnelProc.HasExited)) { Start-Sleep -Seconds 2 }
    if ($backendProc.HasExited) { Write-Host "The backend stopped. See logs\backend.log" -ForegroundColor Red }
    elseif ($tunnelProc -and $tunnelProc.HasExited) { Write-Host "The Cloudflare tunnel stopped. See logs\tunnel.log" -ForegroundColor Red }
}
finally {
    # taskkill /T also stops the child process the venv's python.exe starts
    foreach ($p in @($tunnelProc, $backendProc)) {
        if ($p -and -not $p.HasExited) { & taskkill.exe /PID $p.Id /T /F 2>$null | Out-Null }
    }
    Write-Host "Stopped." -ForegroundColor Cyan
}
