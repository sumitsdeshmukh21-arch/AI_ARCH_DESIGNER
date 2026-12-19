param(
    [ValidateSet("all", "backend", "frontend")]
    [string]$Service = "all"
)

$ErrorActionPreference = "Stop"
$projectRoot = $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"
$venvDir = Join-Path $projectRoot ".venv"
$venvPython = Join-Path $venvDir "Scripts\python.exe"
$requirementsFile = Join-Path $backendDir "requirements.txt"
$scriptPath = $PSCommandPath

if ($Service -eq "all") {
    $npm = Get-Command "npm.cmd" -ErrorAction SilentlyContinue
    if (-not $npm) {
        throw "npm was not found. Install Node.js, reopen PowerShell, and try again."
    }

    if (-not (Test-Path $venvPython)) {
        $pythonLauncher = Get-Command "py.exe" -ErrorAction SilentlyContinue
        if (-not $pythonLauncher) {
            throw "Python launcher 'py' was not found. Install Python and try again."
        }

        Write-Host "Creating the backend virtual environment..."
        & $pythonLauncher.Source -3 -m venv $venvDir
        if ($LASTEXITCODE -ne 0) {
            throw "Could not create the backend virtual environment."
        }
    }

    & $venvPython -c "import fastapi, httpx, pydantic, uvicorn" *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Installing backend dependencies..."
        & $venvPython -m pip install -r $requirementsFile
        if ($LASTEXITCODE -ne 0) {
            throw "Backend dependency installation failed."
        }
    }

    if (-not (Test-Path (Join-Path $frontendDir "node_modules\next"))) {
        Write-Host "Installing frontend dependencies..."
        Push-Location $frontendDir
        try {
            & $npm.Source install
            if ($LASTEXITCODE -ne 0) {
                throw "Frontend dependency installation failed."
            }
        }
        finally {
            Pop-Location
        }
    }

    $powerShellExe = (Get-Process -Id $PID).Path
    $backendArguments = '-NoExit -ExecutionPolicy Bypass -File "' + $scriptPath + '" -Service backend'
    $frontendArguments = '-NoExit -ExecutionPolicy Bypass -File "' + $scriptPath + '" -Service frontend'

    Start-Process -FilePath $powerShellExe -WorkingDirectory $projectRoot -ArgumentList $backendArguments
    Start-Process -FilePath $powerShellExe -WorkingDirectory $projectRoot -ArgumentList $frontendArguments

    Write-Host "Backend:  http://localhost:8000/docs"
    Write-Host "Frontend: http://localhost:3000"
    Write-Host "Close each service window to stop that service."
    exit 0
}

if ($Service -eq "backend") {
    Set-Location $backendDir
    & $venvPython -m uvicorn app.main:app --reload
    exit $LASTEXITCODE
}

$npm = Get-Command "npm.cmd" -ErrorAction Stop
Set-Location $frontendDir
& $npm.Source run dev
exit $LASTEXITCODE
