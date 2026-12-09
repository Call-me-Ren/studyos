param(
    [switch]$SkipE2E
)

$ErrorActionPreference = "Stop"

function Resolve-Uv {
    $cmd = Get-Command uv -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $userUv = Join-Path $env:APPDATA "Python\Python315\Scripts\uv.exe"
    if (Test-Path $userUv) { return $userUv }
    throw "uv not found."
}

$uv = Resolve-Uv

Write-Host "==> 1. Companion checks (ruff, pytest, schema export, track packs)" -ForegroundColor Cyan
Push-Location companion
& $uv run ruff check .
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
& $uv run ruff format --check .
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
& $uv run pytest
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
& $uv run studyos export-schema
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
& $uv run studyos validate-tracks
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

if (Test-Path "data") {
    Write-Host "==> 1b. Personal data validation" -ForegroundColor Cyan
    Push-Location companion
    & $uv run studyos validate ../data
    if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
    Pop-Location
}

Write-Host "==> 2. Frontend checks (gen:types, sync:tracks, lint, typecheck, test, build)" -ForegroundColor Cyan
Push-Location frontend
npm run gen:types
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run sync:tracks
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run lint
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run typecheck
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run test
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

if (-not $SkipE2E) {
    Write-Host "==> 3. Playwright E2E" -ForegroundColor Cyan
    npm run e2e
    if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
}
Pop-Location

Write-Host "All StudyOS checks passed!" -ForegroundColor Green
