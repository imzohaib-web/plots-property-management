# Property Desk - update dependencies, rebuild the frontend, and restart

$ErrorActionPreference = 'Stop'
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
if (-not (Test-Path $ps)) { $ps = 'powershell.exe' }

& $ps -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'Stop-PropertyDesk.ps1')

& $ps -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'Setup-PropertyDesk.ps1')
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Update stopped because setup/build failed. The app was not restarted.' -ForegroundColor Red
    exit $LASTEXITCODE
}

& $ps -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'Start-PropertyDesk.ps1') @args
exit $LASTEXITCODE
