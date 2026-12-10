# Puts DeskBloom online with a free Cloudflare quick tunnel.
#
#   powershell -ExecutionPolicy Bypass -File scripts\share.ps1
#
# It builds the React app, starts Rails in production mode and opens a tunnel,
# then prints a public https://....trycloudflare.com link. The link works while
# this window stays open; press Enter to stop. Each run gives a new link.
#
# Options: -NoTestMode hides test mode, -Port 3000 picks the local port,
#          -Detach leaves everything running and returns right away.
param(
  [switch]$NoTestMode,
  [int]$Port = 3000,
  [switch]$Detach
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$env:Path = "C:\Ruby34-x64\bin;C:\Program Files\nodejs;C:\Program Files (x86)\cloudflared;" + $env:Path

foreach ($tool in 'ruby', 'npm', 'cloudflared') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is not installed. See README > Share it online." }
}

Write-Host '1/4 Building the React app...'
Push-Location client
if (-not (Test-Path node_modules)) { npm install --silent | Out-Null }
# Test mode lives in the app now (it keeps its data on each tester's device).
if ($NoTestMode) { npm run build --silent | Out-Null } else { npm run build --silent -- --mode tester | Out-Null }
Pop-Location

Write-Host '2/4 Preparing the database...'
$env:RAILS_ENV = 'production'
if ($NoTestMode) { Remove-Item Env:ENABLE_TEST_MODE -ErrorAction SilentlyContinue } else { $env:ENABLE_TEST_MODE = '1' }
ruby bin/rails db:prepare | Out-Null

Write-Host "3/4 Starting the app on port $Port..."
New-Item -ItemType Directory -Force log | Out-Null
$pidFile = "tmp/pids/share-$Port.pid"
Remove-Item $pidFile -ErrorAction SilentlyContinue
$rails = Start-Process ruby -ArgumentList 'bin/rails', 'server', '-p', "$Port", '--pid', $pidFile -PassThru -WindowStyle Hidden `
  -RedirectStandardOutput log/share-rails.log -RedirectStandardError log/share-rails-errors.log
$up = $false
for ($i = 0; $i -lt 60 -and -not $up; $i++) {
  Start-Sleep -Seconds 1
  try { Invoke-WebRequest "http://127.0.0.1:$Port/up" -UseBasicParsing -TimeoutSec 2 | Out-Null; $up = $true } catch { }
}
if (-not $up) { Stop-Process -Id $rails.Id -Force -ErrorAction SilentlyContinue; throw 'The app did not start. See log/share-rails.log.' }

Write-Host '4/4 Opening the Cloudflare tunnel...'
$tunnelLog = 'log/share-tunnel.log'
Remove-Item $tunnelLog -ErrorAction SilentlyContinue
$tunnel = Start-Process cloudflared -ArgumentList 'tunnel', '--no-autoupdate', '--url', "http://127.0.0.1:$Port" -PassThru `
  -WindowStyle Hidden -RedirectStandardError $tunnelLog
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $tunnelLog) {
    $match = Select-String -Path $tunnelLog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1
    if ($match) { $url = $match.Matches[0].Value }
  }
}
if (-not $url) {
  Stop-Process -Id $rails.Id, $tunnel.Id -Force -ErrorAction SilentlyContinue
  throw "No tunnel link. See $tunnelLog."
}

Write-Host ''
Write-Host "DeskBloom is online: $url" -ForegroundColor Green
Write-Host '(A new link can take up to a minute before it opens.)'
Set-Content -Path log/share-url.txt -Value $url

if ($Detach) {
  Write-Host "Running in the background (app PID $($rails.Id), tunnel PID $($tunnel.Id))."
  return
}
Read-Host 'Press Enter to stop sharing'
Stop-Process -Id $tunnel.Id, $rails.Id -Force -ErrorAction SilentlyContinue
Write-Host 'Stopped.'
