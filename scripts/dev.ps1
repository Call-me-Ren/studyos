$ErrorActionPreference = "Stop"

Write-Host "Starting StudyOS frontend dev server on http://localhost:3000/studyos ..." -ForegroundColor Cyan
Push-Location frontend
npm run dev
Pop-Location
