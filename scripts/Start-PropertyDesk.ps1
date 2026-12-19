param(
    [switch]$NoBrowser
)

# Property Desk - local Windows launcher
# Starts the Express backend in production mode (it also serves the built React app).

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $root 'backend'
$frontendDistIndex = Join-Path $root 'frontend\dist\index.html'
$runtimeDir = Join-Path $root '.runtime'
$logDir = Join-Path $root 'logs'
$pidFile = Join-Path $runtimeDir 'backend.pid'
$outLog = Join-Path $logDir 'backend.out.log'
$errLog = Join-Path $logDir 'backend.err.log'
$envFile = Join-Path $backendDir '.env'

$port = 5001
if (Test-Path $envFile) {
    foreach ($line in (Get-Content -Path $envFile -ErrorAction SilentlyContinue)) {
        if ($line -match '^\s*PORT\s*=\s*(\d+)\s*$') {
            $port = [int]$Matches[1]
        }
    }
}

$url = "http://localhost:$port"
$healthUrl = "http://127.0.0.1:$port/api/health"

function Fail {
    param([string]$Message)
    Write-Host ''
    Write-Host 'Property Desk could not start:' -ForegroundColor Red
    Write-Host "  $Message"
    Write-Host ''
    exit 1
}

function Test-Health {
    param([int]$TimeoutSec = 2)
    try {
        $response = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec $TimeoutSec -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $payload = $response.Content | ConvertFrom-Json
            return ($payload.success -eq $true -and $payload.database -eq 'connected')
        }
    } catch {
    }
    return $false
}

function Test-LocalPort {
    param([int]$Port)
    $client = $null
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $async = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        if ($async.AsyncWaitHandle.WaitOne(500)) {
            $client.EndConnect($async)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        if ($client) { $client.Close() }
    }
}

function Open-Browser {
    $chromePaths = @(
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
    )
    foreach ($chrome in $chromePaths) {
        if ($chrome -and (Test-Path $chrome)) {
            Start-Process -FilePath $chrome -ArgumentList $url
            return
        }
    }
    Start-Process $url
}

function Get-RunningProcess {
    if (-not (Test-Path $pidFile)) { return $null }
    $raw = Get-Content -Path $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($raw -notmatch '^\s*(\d+)\s*$') {
        Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
        return $null
    }
    $existingId = [int]$Matches[1]
    $existing = Get-Process -Id $existingId -ErrorAction SilentlyContinue
    if ($existing -and $existing.ProcessName -eq 'node') {
        return $existing
    }
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    return $null
}

function Get-LogTail {
    $lines = @()
    foreach ($log in @($outLog, $errLog)) {
        if (Test-Path $log) {
            $tail = Get-Content -Path $log -Tail 12 -ErrorAction SilentlyContinue |
                Where-Object { $_ -and $_.Trim() -ne '' }
            if ($tail) { $lines += $tail }
        }
    }
    return $lines
}

try {
    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    if (-not $nodeCommand) {
        $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    }
    if (-not $nodeCommand) {
        Fail 'Node.js was not found. Install Node.js 18 or newer from https://nodejs.org, then run Setup-PropertyDesk.cmd.'
    }
    $nodeExe = $nodeCommand.Source
    $nodeVersion = (& $nodeExe -v).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)\.') {
        Fail "Could not read the Node.js version from $nodeExe."
    }
    if ([int]$Matches[1] -lt 18) {
        Fail "Node.js 18 or newer is required. Found $nodeVersion."
    }

    if (-not (Test-Path $envFile)) {
        Fail 'backend\.env is missing. Run Setup-PropertyDesk.cmd and configure MongoDB Atlas first.'
    }
    if (-not (Test-Path (Join-Path $backendDir 'node_modules\express\package.json'))) {
        Fail 'Backend dependencies are missing. Run Setup-PropertyDesk.cmd first.'
    }
    if (-not (Test-Path $frontendDistIndex)) {
        Fail 'The frontend production build is missing (frontend\dist\index.html). Run Setup-PropertyDesk.cmd first.'
    }

    $existing = Get-RunningProcess
    if ($existing) {
        Write-Host "Property Desk is already running (PID $($existing.Id))."
        $healthy = $false
        foreach ($attempt in 1..20) {
            if (Test-Health 2) { $healthy = $true; break }
            Start-Sleep -Milliseconds 500
        }
        if ($healthy) {
            Write-Host "URL: $url"
            if (-not $NoBrowser) { Open-Browser }
            exit 0
        }
        Fail "A Property Desk backend process is running (PID $($existing.Id)) but the health check failed. Run Stop-PropertyDesk.cmd, then start again. See $logDir."
    }

    if (Test-Health 2) {
        Write-Host "Property Desk is already responding at $url."
        Write-Host 'It was not started by this launcher, so no new instance will be started.'
        if (-not $NoBrowser) { Open-Browser }
        exit 0
    }

    if (Test-LocalPort $port) {
        Fail "Port $port is already in use by another program. Close that program, or change PORT in backend\.env and run Start-PropertyDesk.cmd again."
    }

    New-Item -ItemType Directory -Force -Path $runtimeDir, $logDir | Out-Null
    Remove-Item $outLog, $errLog -Force -ErrorAction SilentlyContinue

    $env:NODE_ENV = 'production'
    $env:PORT = [string]$port

    $process = Start-Process -FilePath $nodeExe -ArgumentList 'server.js' `
        -WorkingDirectory $backendDir -WindowStyle Hidden `
        -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
    Set-Content -Path $pidFile -Value $process.Id -Encoding Ascii

    $healthy = $false
    $deadline = (Get-Date).AddSeconds(40)
    while ((Get-Date) -lt $deadline) {
        $process.Refresh()
        if ($process.HasExited) { break }
        if (Test-Health 2) { $healthy = $true; break }
        Start-Sleep -Milliseconds 500
    }

    if (-not $healthy) {
        $process.Refresh()
        if (-not $process.HasExited) {
            Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        }
        Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
        $details = Get-LogTail
        Write-Host ''
        Write-Host 'Property Desk could not start. The backend did not pass its database health check.' -ForegroundColor Red
        Write-Host "Check backend\.env (MONGO_URI must include /property_management, and this computer must have internet access to MongoDB Atlas)."
        Write-Host "Logs: $logDir"
        if ($details) {
            Write-Host ''
            Write-Host 'Recent backend output:'
            foreach ($line in $details) { Write-Host "  $line" }
        }
        Write-Host ''
        exit 1
    }

    Write-Host ''
    Write-Host 'Property Desk started successfully.' -ForegroundColor Green
    Write-Host "  URL:    $url"
    Write-Host "  PID:    $($process.Id)"
    Write-Host "  Logs:   $logDir"
    Write-Host '  Stop:   Stop-PropertyDesk.cmd'
    Write-Host ''

    if (-not $NoBrowser) { Open-Browser }
    exit 0
} catch {
    Write-Host ''
    Write-Host "Property Desk launcher error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
