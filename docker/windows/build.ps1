# Builds the Windows container image of the Cinema site on a Windows Server host.
#   powershell -ExecutionPolicy Bypass -File docker\windows\build.ps1
# Needs: Node.js 22, Docker Engine (Windows containers) and .env.production.local in the repo root.
param(
  [string]$Tag = "cinema:windows",
  [string]$WindowsTag = "ltsc2025"   # must match the host: Server 2025 = ltsc2025, Server 2022 = ltsc2022
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
Push-Location $root
try {
  if (-not (Test-Path ".env.production.local")) {
    throw "Create .env.production.local in $root first (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL, TMDB_API_KEY)."
  }

  Write-Host "1/3 Installing packages and building the site (standalone output)..."
  npm ci
  if ($LASTEXITCODE) { throw "npm ci failed" }
  $env:NEXT_OUTPUT = "standalone"
  try {
    npm run build
    if ($LASTEXITCODE) { throw "npm run build failed" }
  } finally { Remove-Item Env:NEXT_OUTPUT -ErrorAction SilentlyContinue }

  Write-Host "2/3 Assembling the build folder .docker-win ..."
  $ctx = Join-Path $root ".docker-win"
  if (Test-Path $ctx) { Remove-Item $ctx -Recurse -Force }
  Copy-Item ".next\standalone" $ctx -Recurse
  Copy-Item "public" "$ctx\public" -Recurse
  Copy-Item ".next\static" "$ctx\.next\static" -Recurse
  Get-ChildItem $ctx -Force -Filter ".env*" | Remove-Item -Force   # keys never go into the image
  Copy-Item "$PSScriptRoot\Dockerfile" "$ctx\Dockerfile"

  Write-Host "3/3 Building the image $Tag (the first time downloads Windows Server Core, a few GB)..."
  docker build --build-arg WINDOWS_TAG=$WindowsTag -t $Tag $ctx
  if ($LASTEXITCODE) { throw "docker build failed" }
  Write-Host "Done. Run it with:"
  Write-Host "  docker run -d --name cinema -p 3000:3000 --restart unless-stopped --env-file .env.production.local $Tag"
} finally { Pop-Location }
