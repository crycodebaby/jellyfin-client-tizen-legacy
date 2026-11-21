param(
  [Parameter(Mandatory = $true)][string]$Config,
  [string]$Package,
  [string[]]$Device,
  [switch]$Withdraw
)

$ErrorActionPreference = 'Stop'
$settings = Get-Content -Raw -LiteralPath $Config | ConvertFrom-Json
if (-not [IO.Path]::IsPathRooted($settings.directory)) { throw 'Ein absoluter Freigabeordner ist erforderlich.' }
if ([bool]$Package -eq [bool]$Withdraw) { throw 'Bitte ein Paket oder -Withdraw angeben.' }

$directory = [IO.Path]::GetFullPath($settings.directory)
$packages = Join-Path $directory 'packages'
[IO.Directory]::CreateDirectory($packages) | Out-Null
$manifest = Join-Path $directory 'release.json'
$lock = [IO.File]::Open((Join-Path $directory 'publish.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
  if ($Withdraw) {
    if ([IO.File]::Exists($manifest)) { [IO.File]::Delete($manifest) }
    Write-Output 'Update-Freigabe zurückgezogen.'
    return
  }

  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $source = (Resolve-Path -LiteralPath $Package).Path
  if ([IO.Path]::GetExtension($source) -ine '.wgt') { throw 'Ein WGT-Paket ist erforderlich.' }
  $pending = Join-Path $packages ([Guid]::NewGuid().ToString('N') + '.tmp')
  $pendingManifest = $manifest + '.tmp'
  $manifestBackup = $manifest + '.bak'
  try {
    [IO.File]::Copy($source, $pending)
    $zip = [IO.Compression.ZipFile]::OpenRead($pending)
    try {
      function Read-PackageEntry([string]$Name, [int]$Limit) {
        $entries = @($zip.Entries | Where-Object { $_.FullName -ieq $Name })
        if ($entries.Count -ne 1 -or $entries[0].FullName -cne $Name -or $entries[0].Length -gt $Limit) {
          throw "Ungültiger Paketeintrag $Name."
        }
        $reader = [IO.StreamReader]::new($entries[0].Open())
        try { return $reader.ReadToEnd() } finally { $reader.Dispose() }
      }
      $configText = Read-PackageEntry 'config.xml' 32768
      $defaults = Read-PackageEntry 'device-defaults.js' 8192
      Read-PackageEntry 'updater-tv.js' 65536 | Out-Null
      if ($defaults -notmatch '\A\s*(?://[^\r\n]*[\r\n]+\s*)*window\.SMAIRYS_DEVICE_DEFAULTS\s*=\s*\{\s*\};\s*\z') {
        throw 'Nur ein neutrales WGT ohne Geräte-Vorgaben freigeben.'
      }

      $xml = [xml]$configText
      $app = $xml.GetElementsByTagName('application', 'http://tizen.org/ns/widgets')
      $id = 'SmairysMed.Mediathek'
      $version = $xml.DocumentElement.GetAttribute('version')
      if ($app.Count -ne 1 -or $app[0].GetAttribute('id') -cne $id -or
          $version -notmatch '^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$') {
        throw 'App-ID oder Version des WGT stimmt nicht.'
      }
    } finally { $zip.Dispose() }

    $hash = (Get-FileHash -LiteralPath $pending -Algorithm SHA256).Hash.ToLowerInvariant()
    if ([IO.File]::Exists($manifest)) {
      $before = Get-Content -Raw -LiteralPath $manifest | ConvertFrom-Json
      if ($before.sha256 -ne $hash -and [version]$before.version -ge [version]$version) {
        throw 'Ein anderes Paket braucht eine höhere Versionsnummer.'
      }
    }
    $destination = Join-Path $packages ($hash + '.wgt')
    if (-not [IO.File]::Exists($destination)) { [IO.File]::Move($pending, $destination) }
    if ((Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash -ne $hash) {
      throw 'Das gespeicherte WGT stimmt nicht mit der Prüfsumme überein.'
    }
    $releaseInfo = @{appId = $id; version = $version; sha256 = $hash}
    if ($Device) {
      foreach ($tv in $Device) {
        if ($tv -cnotmatch '^[a-z0-9-]{1,32}$' -or $settings.devices.id -cnotcontains $tv) {
          throw 'Unbekannter Fernseher in der Freigabeliste.'
        }
      }
      $releaseInfo.devices = @($Device | Sort-Object -Unique)
    }
    $release = $releaseInfo | ConvertTo-Json -Compress
    [IO.File]::WriteAllText($pendingManifest, $release, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($manifest)) { [IO.File]::Replace($pendingManifest, $manifest, $manifestBackup) }
    else { [IO.File]::Move($pendingManifest, $manifest) }
    Write-Output "Smairys $version für TV-Updates freigegeben."
  } finally {
    if ([IO.File]::Exists($pending)) { [IO.File]::Delete($pending) }
    if ([IO.File]::Exists($pendingManifest)) { [IO.File]::Delete($pendingManifest) }
    if ([IO.File]::Exists($manifestBackup)) { [IO.File]::Delete($manifestBackup) }
  }
} finally { $lock.Dispose() }
