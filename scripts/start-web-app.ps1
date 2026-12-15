param(
  [Parameter(Mandatory = $true)][string]$Node,
  [Parameter(Mandatory = $true)][ValidateRange(1, 65535)][int]$Port,
  [Parameter(Mandatory = $true)][string]$JellyfinAddress
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$logDir = Join-Path $root '.build'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$env:SMAIRYS_WEB_PORT = [string]$Port
$env:SMAIRYS_JELLYFIN_URL = $JellyfinAddress
& $Node (Join-Path $root 'web\server.cjs') *> (Join-Path $logDir 'web-task.log')
exit $LASTEXITCODE
