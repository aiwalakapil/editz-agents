# Editz Agents installer (Windows PowerShell).
# One line:  irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 | iex
# From a clone:  powershell -ExecutionPolicy Bypass -File install.ps1
$ErrorActionPreference = "Stop"
$repoRaw  = "https://raw.githubusercontent.com/aiwalakapil/editz-agents/main"
$agents   = "research-agent","script-agent","voice-agent","visual-agent","editor-agent","dm-agent"
$commands = "meeting","editz-setup","voice-setup","voice"
$aDest = Join-Path $env:USERPROFILE ".claude\agents"
$cDest = Join-Path $env:USERPROFILE ".claude\commands"
New-Item -ItemType Directory -Force -Path $aDest, $cDest | Out-Null
$src = $PSScriptRoot
function Get-EditzFile($rel, $dest) {
  if ($src -and (Test-Path (Join-Path $src $rel))) { Copy-Item (Join-Path $src $rel) $dest -Force }
  else { Invoke-WebRequest -UseBasicParsing -Uri "$repoRaw/$rel" -OutFile $dest }
}
foreach ($a in $agents)   { Get-EditzFile "agents/$a.md"   (Join-Path $aDest "$a.md"); Write-Host "  OK $a" }
foreach ($c in $commands) { Get-EditzFile "commands/$c.md" (Join-Path $cDest "$c.md"); Write-Host "  OK /$c" }
Write-Host ""
Write-Host "Editz AI team install ho gayi! (6 agents + /meeting + /editz-setup + /voice-setup + /voice)"
Write-Host "Ab: kisi bhi folder mein 'claude' chalao aur type karo:  /meeting"
