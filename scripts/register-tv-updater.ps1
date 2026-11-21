param(
  [Parameter(Mandatory = $true)][string]$Config,
  [switch]$RunBeforeLogon
)

$ErrorActionPreference = 'Stop'
$configPath = (Resolve-Path -LiteralPath $Config).Path
$nodew = (Get-Command wscript.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$node = (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if (-not (Test-Path -LiteralPath $node -PathType Leaf)) { throw 'Node.js wurde nicht eindeutig gefunden.' }
$service = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\updater\service.cjs')).Path
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$name = 'Smairys TV Updater'
$launcher = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'run-tv-updater.vbs')).Path
& $node -e "JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8').replace(/^\uFEFF/, ''));" $configPath
if ($LASTEXITCODE -ne 0) { throw 'Die private Dienstkonfiguration ist nicht lesbar.' }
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
$settings = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
$ready = $false
for ($attempt = 0; $attempt -lt 20; $attempt++) {
  $listener = Get-NetTCPConnection -LocalAddress ([string]$settings.bind) -LocalPort ([int]$settings.port) -State Listen -ErrorAction SilentlyContinue
  if ($listener) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)" -ErrorAction SilentlyContinue
    if ($process.CommandLine -like ('*' + $service + '*') -and $process.CommandLine -like ('*' + $configPath + '*')) { $ready = $true; break }
    throw 'Der konfigurierte Update-Port wird von einem anderen Prozess verwendet.'
  }
  Start-Sleep -Milliseconds 250
}
if (-not $ready) { throw 'Die Autostartaufgabe wurde eingerichtet, aber der Update-Dienst ist nicht erreichbar. Aufgabenstatus prüfen.' }
Write-Output 'TV-Update-Dienst eingerichtet und am konfigurierten Port geprüft.'
