# Property Desk - first-time setup and production frontend build (Windows)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $root 'backend'
$frontendDir = Join-Path $root 'frontend'
$envFile = Join-Path $backendDir '.env'
$envExample = Join-Path $backendDir '.env.example'

function Fail {
    param([string]$Message)
    Write-Host ''
    Write-Host "Setup could not continue: $Message" -ForegroundColor Red
    Write-Host ''
    exit 1
}

try {
    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    if (-not $nodeCommand) { $nodeCommand = Get-Command node -ErrorAction SilentlyContinue }
    if (-not $nodeCommand) {
        Fail 'Node.js 18 or newer is required. Install it from https://nodejs.org (LTS), reopen Command Prompt, and run Setup-PropertyDesk.cmd again.'
    }
    $nodeExe = $nodeCommand.Source
    $nodeVersion = (& $nodeExe -v).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)\.') {
        Fail "Could not read the Node.js version from $nodeExe."
    }
    if ([int]$Matches[1] -lt 18) {
        Fail "Node.js 18 or newer is required. Found $nodeVersion."
    }
    Write-Host "Node.js $nodeVersion detected."

    $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npmCommand) { $npmCommand = Get-Command npm -ErrorAction SilentlyContinue }
    if (-not $npmCommand) { Fail 'npm was not found. Reinstall Node.js with npm included.' }
    $npmExe = $npmCommand.Source

    if (-not (Test-Path $envFile)) {
        if (-not (Test-Path $envExample)) { Fail 'backend\.env.example is missing.' }
        Copy-Item -Path $envExample -Destination $envFile
        Write-Host ''
        Write-Host 'Created backend\.env from backend\.env.example.' -ForegroundColor Yellow
        Write-Host 'Edit backend\.env and set a valid MongoDB Atlas MONGO_URI that includes /property_management,'
        Write-Host 'then run Setup-PropertyDesk.cmd again. Do not share or commit backend\.env.'
        Write-Host ''
        exit 1
    }

    $mongoLine = Select-String -Path $envFile -Pattern '^\s*MONGO_URI\s*=' | Select-Object -First 1
    if (-not $mongoLine) {
        Fail 'backend\.env does not contain MONGO_URI. Add your MongoDB Atlas connection string ending with /property_management before query parameters.'
    }
    if ($mongoLine.Line -match '<username>|<password>|<cluster') {
        Fail 'backend\.env still contains placeholder values in MONGO_URI. Replace them with your MongoDB Atlas credentials.'
    }
    if ($mongoLine.Line -notmatch '/property_management(\?|$)') {
        Fail 'MONGO_URI in backend\.env must explicitly include the /property_management database name before any ? query parameters.'
    }

    function Invoke-Npm {
        param([string]$Directory, [string[]]$NpmArgs)
        Push-Location $Directory
        try {
            Write-Host "Running npm $($NpmArgs -join ' ') in $Directory ..."
            & $npmExe @NpmArgs
            if ($LASTEXITCODE -ne 0) {
                throw "npm $($NpmArgs -join ' ') failed with exit code $LASTEXITCODE"
            }
        } finally {
            Pop-Location
        }
    }

    Invoke-Npm -Directory $backendDir -NpmArgs @('ci', '--omit=dev')

    # A running Vite dev server can lock esbuild.exe on Windows and break npm ci.
    # Stop only processes that belong to this project's frontend folder.
    $frontendPrefix = $frontendDir.TrimEnd('\') + '\'
    $devProcesses = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
        Where-Object {
            $_.CommandLine -and
            $_.CommandLine -match 'vite' -and
            $_.CommandLine.IndexOf($frontendPrefix, [System.StringComparison]::OrdinalIgnoreCase) -ge 0
        }
    foreach ($devProcess in @($devProcesses)) {
        if ($devProcess) {
            Write-Host "Stopping the frontend development server (PID $($devProcess.ProcessId)) before reinstalling dependencies..."
            Stop-Process -Id $devProcess.ProcessId -Force -ErrorAction SilentlyContinue
        }
    }
    $lockedEsbuild = Get-CimInstance Win32_Process -Filter "Name = 'esbuild.exe'" -ErrorAction SilentlyContinue |
        Where-Object {
            $_.ExecutablePath -and
            $_.ExecutablePath.StartsWith($frontendPrefix, [System.StringComparison]::OrdinalIgnoreCase)
        }
    foreach ($esbuildProcess in @($lockedEsbuild)) {
        if ($esbuildProcess) {
            Stop-Process -Id $esbuildProcess.ProcessId -Force -ErrorAction SilentlyContinue
        }
    }
    if ($devProcesses -or $lockedEsbuild) { Start-Sleep -Milliseconds 800 }

    Invoke-Npm -Directory $frontendDir -NpmArgs @('ci')
    Invoke-Npm -Directory $frontendDir -NpmArgs @('run', 'build')

    if (-not (Test-Path (Join-Path $frontendDir 'dist\index.html'))) {
        Fail 'The frontend build finished but frontend\dist\index.html was not created.'
    }

    Write-Host ''
    Write-Host 'Setup complete. Start Property Desk with Start-PropertyDesk.cmd' -ForegroundColor Green
    Write-Host ''
    exit 0
} catch {
    Write-Host ''
    Write-Host "Setup failed: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Check your internet connection and review the output above, then try again.'
    Write-Host ''
    exit 1
}
