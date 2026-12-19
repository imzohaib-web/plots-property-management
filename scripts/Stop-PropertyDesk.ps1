# Property Desk - stops the local backend started by Start-PropertyDesk.cmd

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $root '.runtime'
$pidFile = Join-Path $runtimeDir 'backend.pid'

if (-not (Test-Path $pidFile)) {
    Write-Host 'Property Desk is not running (no PID file found).'
    return
}

$raw = Get-Content -Path $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1
if ($raw -notmatch '^\s*(\d+)\s*$') {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    Write-Host 'Property Desk is not running (PID file was invalid and has been removed).'
    return
}

$existingId = [int]$Matches[1]
$process = Get-CimInstance Win32_Process -Filter "ProcessId = $existingId" -ErrorAction SilentlyContinue
$matchesBackend = $process -and $process.Name -match '^node(\.exe)?$' -and $process.CommandLine -match 'server\.js'

if (-not $matchesBackend) {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    Write-Host "Property Desk is not running (PID $existingId is no longer the Property Desk backend; stale PID file removed)."
    return
}

try {
    Stop-Process -Id $existingId -Force -ErrorAction Stop
    Wait-Process -Id $existingId -Timeout 10 -ErrorAction SilentlyContinue
    Write-Host "Property Desk stopped (PID $existingId)."
} catch {
    Write-Host "Could not stop Property Desk process $existingId : $($_.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}
