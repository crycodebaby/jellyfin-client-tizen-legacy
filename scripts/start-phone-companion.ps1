param(
  [Parameter(Mandatory = $true)][string]$ServerAddress,
  [string]$Python = $env:SMAIRYS_QR_PYTHON,
  [string]$Node,
  [switch]$Foreground
)
$ErrorActionPreference = 'Stop'
$uri = $null
if (-not [Uri]::TryCreate($ServerAddress, [UriKind]::Absolute, [ref]$uri) -or $uri.Scheme -ne 'http') { throw 'Bitte eine lokale HTTP-Jellyfin-Adresse angeben.' }
$localAddress = $null
if (-not [System.Net.IPAddress]::TryParse($uri.Host, [ref]$localAddress) -or $localAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork -or [System.Net.IPAddress]::IsLoopback($localAddress)) { throw 'Bitte die lokale IPv4-Adresse des Computers verwenden.' }
$localIps = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | ForEach-Object { $_.GetIPProperties().UnicastAddresses } | ForEach-Object { $_.Address.IPAddressToString }
if ($localIps -notcontains $localAddress.IPAddressToString) { throw 'Die LAN-Adresse ist auf diesem Computer gerade nicht verfügbar.' }
if (-not $Node) {
  $Node = (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
}
if (-not (Test-Path -LiteralPath $Node -PathType Leaf)) { throw 'Node.js wurde nicht gefunden.' }
if (-not $Python) {
  $bundled = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
  if (Test-Path -LiteralPath $bundled) { $Python = $bundled }
  else { $Python = (Get-Command python -ErrorAction Stop).Source }
}
if (-not (Test-Path -LiteralPath $Python)) { throw 'Python wurde nicht gefunden.' }
& $Python -c 'import reportlab.graphics.barcode.qr' 2>$null
if ($LASTEXITCODE -ne 0) { throw 'Die lokale QR-Bibliothek ReportLab ist nicht verfügbar.' }
$relay = Join-Path (Split-Path $PSScriptRoot -Parent) 'companion\relay.cjs'
$clipConfig = Join-Path (Split-Path $PSScriptRoot -Parent) '.private\clip-settings.local.json'
$logDir = Join-Path (Split-Path $PSScriptRoot -Parent) '.build'
New-Item -Path $logDir -ItemType Directory -Force | Out-Null
$previous = $env:SMAIRYS_QR_PYTHON
$previousClipConfig = $env:SMAIRYS_CLIP_CONFIG
try {
  $env:SMAIRYS_QR_PYTHON = $Python
  if (Test-Path -LiteralPath $clipConfig -PathType Leaf) { $env:SMAIRYS_CLIP_CONFIG = $clipConfig }
  if ($Foreground) {
    & $Node $relay $localAddress.IPAddressToString 8787 *> (Join-Path $logDir 'connect-task.log')
    exit $LASTEXITCODE
  }
  $process = Start-Process -FilePath $Node -ArgumentList @(('"' + $relay + '"'), $localAddress.IPAddressToString, '8787') -WorkingDirectory (Split-Path $PSScriptRoot -Parent) -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'connect-stdout.log') -RedirectStandardError (Join-Path $logDir 'connect-stderr.log')
} finally { $env:SMAIRYS_QR_PYTHON = $previous; $env:SMAIRYS_CLIP_CONFIG = $previousClipConfig }
for ($attempt = 0; $attempt -lt 8; $attempt++) {
  Start-Sleep -Milliseconds 250
  $process.Refresh()
  if ($process.HasExited) { throw 'Der Begleitdienst konnte nicht gestartet werden. Prüfe Port 8787 und .build/connect-stderr.log.' }
  try {
    $ready = Invoke-RestMethod -Uri ('http://{0}:8787/health' -f $localAddress) -TimeoutSec 2
    if ($ready.service -eq 'smairys-connect' -and $ready.ok -eq $true) { Write-Output 'Smairys Connect gestartet und geprüft.'; return }
  } catch { }
}
throw 'Der Begleitdienst antwortet noch nicht. Prüfe .build/connect-stderr.log.'
