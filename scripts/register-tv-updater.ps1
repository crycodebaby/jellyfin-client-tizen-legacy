param(
  [Parameter(Mandatory = $true)][string]$Config,
  [switch]$RunBeforeLogon
)

$ErrorActionPreference = 'Stop'
$configPath = (Resolve-Path -LiteralPath $Config).Path
$nodew = (Get-Command wscript.exe -CommandType Application -ErrorAction Stop).Source
$node = (Get-Command node -CommandType Application -ErrorAction Stop).Source
$service = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\updater\service.cjs')).Path
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$name = 'Smairys TV Updater'
$launcher = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'run-tv-updater.vbs')).Path
$action = New-ScheduledTaskAction -Execute $nodew -Argument ('"{0}" "{1}" "{2}" "{3}"' -f $launcher, $node, $service, $configPath)
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$taskOptions = @{
  MultipleInstances = 'IgnoreNew'
  RestartCount = 5
  RestartInterval = (New-TimeSpan -Minutes 1)
  ExecutionTimeLimit = [TimeSpan]::Zero
  AllowStartIfOnBatteries = $true
  DontStopIfGoingOnBatteries = $true
}
$options = New-ScheduledTaskSettingsSet @taskOptions
if ($RunBeforeLogon) {
  $credential = Get-Credential -UserName $user -Message 'Windows-Kennwort des Benutzers mit Zugriff auf Apps2Samsung eingeben.'
  if (-not $credential) { throw 'Einrichtung abgebrochen.' }
  $startupOptions = @{
    TaskName = $name
    Action = $action
    Trigger = (New-ScheduledTaskTrigger -AtStartup)
    Settings = $options
    User = $credential.UserName
    Password = $credential.GetNetworkCredential().Password
    RunLevel = 'Limited'
    Force = $true
  }
  try { Register-ScheduledTask @startupOptions | Out-Null }
  finally { $startupOptions.Remove('Password') }
} else {
  Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $options -Force | Out-Null
}
Start-ScheduledTask -TaskName $name
Write-Output 'TV-Update-Dienst eingerichtet.'
