# Copies the Editz agents into Claude Code's user agents folder (Windows PowerShell).
$dest = Join-Path $env:USERPROFILE ".claude\agents"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Path (Join-Path $PSScriptRoot "agents\*.md") -Destination $dest -Force
Write-Host "Installed agents to $dest. Restart Claude Code and type /agents."
