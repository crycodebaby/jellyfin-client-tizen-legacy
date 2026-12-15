param(
  [Parameter(Mandatory = $true)][string]$ServerAddress,
  [string]$Python = $env:SMAIRYS_QR_PYTHON,
  [switch]$RunBeforeLogon
)

$ErrorActionPreference = 'Stop'
$uri = $null
$ip = $null
if (-not [Uri]::TryCreate($ServerAddress, [UriKind]::Absolute, [ref]$uri) -or $uri.Scheme -ne 'http' -or
    -not [System.Net.IPAddress]::TryParse($uri.Host, [ref]$ip) -or
    $ip.IPAddressToString -notmatch '^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)') {
  throw 'Eine private HTTP-IPv4-Adresse desselben PCs ist erforderlich.'
}
$localIps = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | ForEach-Object { $_.GetIPProperties().UnicastAddresses } | ForEach-Object { $_.Address.IPAddressToString }
if ($localIps -notcontains $ip.IPAddressToString) {
  throw 'Die LAN-Adresse ist auf diesem Computer gerade nicht verfügbar.'
}
if (-not $Python) {
  $bundled = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
  $Python = if (Test-Path -LiteralPath $bundled) { $bundled } else { (Get-Command python -CommandType Application | Select-Object -First 1).Source }
}
$Python = (Resolve-Path -LiteralPath $Python).Path
$node = (Get-Command node -CommandType Application | Select-Object -First 1).Source
& $Python -c 'import reportlab.graphics.barcode.qr'
if ($LASTEXITCODE -ne 0) { throw 'ReportLab steht in der ausgewählten Python-Installation nicht bereit.' }
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$launcher = Join-Path $PSScriptRoot 'start-phone-companion.ps1'
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$arguments = '-NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -WindowStyle Hidden -File "{0}" -Foreground -ServerAddress "http://{1}:{2}" -Python "{3}" -Node "{4}"' -f $launcher, $ip, $uri.Port, $Python, $node
$action = New-ScheduledTaskAction -Execute $powershell -Argument $arguments -WorkingDirectory (Split-Path $PSScriptRoot -Parent)
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
if ($RunBeforeLogon) {
  . (Join-Path $PSScriptRoot 'register-startup-task.ps1')
  Register-SmairysStartupTask -Name 'Smairys Connect' -Action $action -Settings $settings -User $user
  Write-Output 'Smairys Connect ist fuer den Windows-Systemstart registriert.'
} else {
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
  $principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
  Register-ScheduledTask -TaskName 'Smairys Connect' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
  Write-Output 'Smairys Connect startet bei der naechsten Windows-Anmeldung.'
}
