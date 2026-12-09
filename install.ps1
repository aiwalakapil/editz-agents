# Editz Agents installer (Windows PowerShell).
# One line:  irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 | iex
# From a clone:  powershell -ExecutionPolicy Bypass -File install.ps1
$ErrorActionPreference = "Stop"
$repoRaw  = "https://raw.githubusercontent.com/aiwalakapil/editz-agents/main"
$agents   = "research-agent","script-agent","voice-agent","visual-agent","editor-agent","dm-agent"
$commands = "meeting","study","editz-setup","voice-setup","voice"
$aDest = Join-Path $env:USERPROFILE ".claude\agents"
$cDest = Join-Path $env:USERPROFILE ".claude\commands"
$eDest = Join-Path $env:USERPROFILE ".claude\editz"
New-Item -ItemType Directory -Force -Path $aDest, $cDest, $eDest, (Join-Path $eDest "live\lib"), (Join-Path $eDest "meeting-screen\src") | Out-Null
$src = $PSScriptRoot
function Get-EditzFile($rel, $dest) {
  if ($src -and (Test-Path (Join-Path $src $rel))) { Copy-Item (Join-Path $src $rel) $dest -Force }
  else { Invoke-WebRequest -UseBasicParsing -Uri "$repoRaw/$rel" -OutFile $dest }
}
foreach ($a in $agents)   { Get-EditzFile "agents/$a.md"   (Join-Path $aDest "$a.md"); Write-Host "  OK $a" }
foreach ($c in $commands) { Get-EditzFile "commands/$c.md" (Join-Path $cDest "$c.md"); Write-Host "  OK /$c" }
Get-EditzFile "meeting-screen/meeting.html" (Join-Path $eDest "meeting.html"); Write-Host "  OK Meeting Screen (browser mein team ki call)"
$liveFiles = "live/server.js","live/live.html","live/lib/args.js","live/lib/budget.js","live/lib/cast.js","live/lib/claude-bin.js","live/lib/key-store.js","live/lib/lines.js","live/lib/meeting-state.js","live/lib/security.js","live/lib/stream.js","meeting-screen/src/core.js"
foreach ($f in $liveFiles) { Get-EditzFile $f (Join-Path $eDest ($f -replace "/", "\")) }
# Your Editz folder: profile, Insta screenshots, studies and every Reel Pack are saved here.
$work = Join-Path $env:USERPROFILE "Documents\Editz"
New-Item -ItemType Directory -Force -Path $work | Out-Null
$launcher = Join-Path $eDest "Editz-Live.cmd"
@(
  "@echo off",
  "title Editz Live",
  "cd /d `"$work`"",
  "where node >nul 2>nul || (echo Node.js nahi mila. https://nodejs.org se LTS install karo, phir ye shortcut dobara kholo. & pause & exit /b 1)",
  "node `"%USERPROFILE%\.claude\editz\live\server.js`"",
  "pause"
) | Set-Content -Encoding ascii $launcher
Write-Host "  OK Editz Live (bolke kaam, Node chahiye)"
$desk = [Environment]::GetFolderPath("Desktop")
if ($desk -and $desk.StartsWith($env:USERPROFILE) -and (Test-Path $desk)) {
  try {
    $sc = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $desk "Editz Live.lnk"))
    $sc.TargetPath = $launcher; $sc.WorkingDirectory = $work; $sc.IconLocation = "shell32.dll,138"; $sc.Save()
    Write-Host "  OK Desktop pe 'Editz Live' shortcut"
  } catch { Write-Host "  (Desktop shortcut nahi bana: $launcher seedha chalao)" }
}
Write-Host ""
Write-Host "Editz AI team install ho gayi! (6 agents + /meeting + /study + /editz-setup + /voice-setup + /voice)"
Write-Host "Tumhara folder: $work  (profile, Insta screenshots, study aur har Reel Pack yahin)"
Write-Host "Ab: Desktop pe 'Editz Live' double-click karo  (ya terminal: cd `"$work`"; claude  ->  /meeting)"
