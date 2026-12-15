[CmdletBinding(SupportsShouldProcess)]
param(
  [Parameter(Mandatory = $true)][string]$ConfigPath,
  [switch]$RunBeforeLogon
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$service = Join-Path $projectRoot 'companion\recommendation-service.cjs'
$config = (Resolve-Path -LiteralPath $ConfigPath).Path
$node = (Get-Command node -CommandType Application | Select-Object -First 1).Source
& $node $service --check-config $config
if ($LASTEXITCODE -ne 0) { throw 'Die Konfiguration für Filmvorschläge wurde abgelehnt.' }

$task = 'Smairys Filmvorschlaege'
if (-not $PSCmdlet.ShouldProcess($task, 'Windows-Aufgabe registrieren')) { return }
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $node -Argument ('"{0}" "{1}"' -f $service, $config) -WorkingDirectory $projectRoot
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
if ($RunBeforeLogon) {
  . (Join-Path $PSScriptRoot 'register-startup-task.ps1')
  Register-SmairysStartupTask -Name $task -Action $action -Settings $settings -User $user
} else {
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
  $principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
  Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
}
