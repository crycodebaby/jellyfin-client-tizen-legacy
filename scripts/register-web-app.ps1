param(
  [ValidateRange(1, 65535)][int]$Port = 8085,
  [string]$JellyfinAddress = 'http://127.0.0.1:8096'
)

$ErrorActionPreference = 'Stop'
$uri = $null
if (-not [Uri]::TryCreate($JellyfinAddress, [UriKind]::Absolute, [ref]$uri) -or
    $uri.Scheme -notin @('http', 'https') -or $uri.UserInfo -or $uri.Query -or $uri.Fragment) {
  throw 'Eine HTTP(S)-Adresse ohne Zugangsdaten, Query oder Fragment ist erforderlich.'
}
$root = Split-Path $PSScriptRoot -Parent
$node = (Get-Command node -CommandType Application | Select-Object -First 1).Source
if (-not (Test-Path -LiteralPath (Join-Path $root 'node_modules\hls.js\dist\hls.light.min.js') -PathType Leaf)) {
  throw 'Bitte zuerst npm ci im Projektordner ausfuehren.'
}
$launcher = Join-Path $PSScriptRoot 'start-web-app.ps1'
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$arguments = '-NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -WindowStyle Hidden -File "{0}" -Node "{1}" -Port {2} -JellyfinAddress "{3}"' -f $launcher, $node, $Port, $uri.AbsoluteUri
$action = New-ScheduledTaskAction -Execute $powershell -Argument $arguments -WorkingDirectory $root
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
. (Join-Path $PSScriptRoot 'register-startup-task.ps1')
Register-SmairysStartupTask -Name 'Smairys Web' -Action $action -Settings $settings -User $user
Write-Output 'Smairys Web ist fuer den Windows-Systemstart registriert.'
