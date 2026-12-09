$ErrorActionPreference = "Stop"

function Resolve-Uv {
    $cmd = Get-Command uv -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $userUv = Join-Path $env:APPDATA "Python\Python315\Scripts\uv.exe"
    if (Test-Path $userUv) { return $userUv }
    throw "uv not found. Install uv first: python -m pip install --user uv"
}

$uv = Resolve-Uv

Write-Host "Installing companion dependencies..." -ForegroundColor Cyan
Push-Location companion
& $uv sync --extra dev
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
& $uv run studyos export-schema
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
npm install
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run gen:types
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run sync:tracks
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "Setup complete!" -ForegroundColor Green
