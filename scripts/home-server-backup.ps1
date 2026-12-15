#Requires -Version 7.0
[CmdletBinding(DefaultParameterSetName = 'Backup')]
param(
  [Parameter(Mandatory = $true, ParameterSetName = 'Backup')][string]$JellyfinData,
  [Parameter(ParameterSetName = 'Backup')][string]$JellyfinConfig,
  [Parameter(ParameterSetName = 'Backup')][string]$Clips,
  [Parameter(ParameterSetName = 'Backup')][string]$ServiceState,
  [Parameter(Mandatory = $true, ParameterSetName = 'Restore')][string]$RestoreFrom,
  [Parameter(Mandatory = $true)][string]$Destination
)

$ErrorActionPreference = 'Stop'

function Get-OrdinaryDirectory([string]$Path) {
  $item = Get-Item -LiteralPath $Path -Force
  if ($item -isnot [IO.DirectoryInfo]) { throw 'Ein Dateisystem-Verzeichnis ist erforderlich.' }
  for ($parent = $item; $null -ne $parent; $parent = $parent.Parent) {
    if ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) {
      throw 'Quellen und Zielverzeichnisse duerfen nicht ueber Verknuepfungen erreichbar sein.'
    }
  }
  return $item.FullName
}

function Get-PayloadInventory([string]$Directory) {
  $entries = @(Get-ChildItem -LiteralPath $Directory -Force -Recurse | Sort-Object FullName -Culture 'en-US' -CaseSensitive)
  if ($entries.Where({ $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count -gt 0) {
    throw 'Sicherung enthaelt Verknuepfungen. Bitte die verbundenen Daten separat sichern.'
  }
  foreach ($entry in $entries) {
    $relativePath = [IO.Path]::GetRelativePath($Directory, $entry.FullName)
    if ($entry.PSIsContainer) {
      [ordered]@{ path = $relativePath; kind = 'directory' }
    } else {
      $hash = (Get-FileHash -LiteralPath $entry.FullName -Algorithm SHA256).Hash
      [ordered]@{ path = $relativePath; kind = 'file'; sha256 = $hash }
    }
  }
}

function Get-SnapshotManifest($Directories) {
  $inventory = foreach ($name in ($Directories.Keys | Sort-Object)) {
    [ordered]@{ name = $name; entries = @(Get-PayloadInventory $Directories[$name]) }
  }
  ConvertTo-Json -InputObject ([ordered]@{ schema = 1; directories = @($inventory) }) -Depth 6 -Compress
}

$destinationName = Split-Path -Leaf $Destination
$destinationParent = Split-Path -Parent $Destination
if (-not $destinationParent) { $destinationParent = '.' }
if (-not $destinationName -or $destinationName -in @('.', '..')) { throw 'Das Ziel muss ein neuer Unterordner sein.' }
$destinationParent = Get-OrdinaryDirectory $destinationParent
$destinationRoot = Join-Path $destinationParent $destinationName
if (Test-Path -LiteralPath $destinationRoot) { throw 'Das Ziel existiert bereits. Einen neuen Unterordner angeben.' }

$snapshot = $null
if ($PSCmdlet.ParameterSetName -eq 'Backup') {
  if (Get-Process -Name jellyfin,jellyfintray -ErrorAction SilentlyContinue) {
    throw 'Jellyfin vor der manuellen Sicherung vollstaendig beenden.'
  }
  $sources = @{ 'jellyfin-data' = (Get-OrdinaryDirectory $JellyfinData) }
  if ($JellyfinConfig) { $sources['jellyfin-config'] = Get-OrdinaryDirectory $JellyfinConfig }
  if ($Clips) { $sources['clips'] = Get-OrdinaryDirectory $Clips }
  if ($ServiceState) { $sources['service-state'] = Get-OrdinaryDirectory $ServiceState }
} else {
  $snapshot = Get-OrdinaryDirectory $RestoreFrom
  $payload = Get-OrdinaryDirectory (Join-Path $snapshot 'payload')
  $manifestFile = Get-Item -LiteralPath (Join-Path $snapshot 'manifest.json') -Force
  if ($manifestFile.PSIsContainer -or ($manifestFile.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Das Sicherungsmanifest muss eine regulaere Datei sein.'
  }
  $savedManifest = Get-Content -LiteralPath $manifestFile.FullName -Raw
  $sources = @{}
  foreach ($directory in (Get-ChildItem -LiteralPath $payload -Force)) {
    if ($directory.Name -cnotin @('jellyfin-data', 'jellyfin-config', 'clips', 'service-state')) {
      throw 'Die Sicherung enthaelt eine unbekannte Komponente.'
    }
    $sources[$directory.Name] = Get-OrdinaryDirectory $directory.FullName
  }
  if (-not $sources.ContainsKey('jellyfin-data')) { throw 'In der Sicherung fehlen Jellyfin-Daten.' }
}

foreach ($source in @($sources.Values) + @($snapshot)) {
  if (-not $source) { continue }
  $prefix = $source.TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
  if ($destinationRoot -eq $source -or $destinationRoot.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Das Ziel muss ausserhalb der Quellen und der Sicherung liegen.'
  }
}
$manifest = Get-SnapshotManifest $sources
if ($PSCmdlet.ParameterSetName -eq 'Restore' -and $manifest -cne $savedManifest) {
  throw 'Die Sicherung stimmt nicht mit ihrem SHA-256-Manifest ueberein.'
}

$stage = Join-Path $destinationParent ('.smairys-incomplete-' + [Guid]::NewGuid().ToString('N'))
$stage = New-Item -ItemType Directory -Path $stage
$stagePayload = Join-Path $stage.FullName 'payload'
New-Item -ItemType Directory -Path $stagePayload | Out-Null
$copied = @{}
$robocopy = (Get-Command robocopy.exe -CommandType Application | Select-Object -First 1).Source
foreach ($name in $sources.Keys) {
  $target = Join-Path $stagePayload $name
  $null = & $robocopy $sources[$name] $target /E /COPY:DAT /DCOPY:DAT /XJ /SL /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
  if ($LASTEXITCODE -ge 8) { throw 'Dateikopie fehlgeschlagen. Ein unvollstaendiger Ordner wurde nicht als fertiges Ziel veroeffentlicht.' }
  $copied[$name] = Get-OrdinaryDirectory $target
}
if ((Get-SnapshotManifest $copied) -cne $manifest) { throw 'Die Dateikopie stimmt nicht mit dem SHA-256-Manifest ueberein.' }
Set-Content -LiteralPath (Join-Path $stage.FullName 'manifest.json') -Value $manifest -NoNewline -Encoding utf8
[IO.Directory]::Move($stage.FullName, $destinationRoot)
if ($PSCmdlet.ParameterSetName -eq 'Backup') {
  Write-Output 'Jellyfin-Sicherung erstellt und per SHA-256 geprueft.'
} else {
  Write-Output 'Jellyfin-Sicherung geprueft und in einen neuen Testordner wiederhergestellt.'
}
