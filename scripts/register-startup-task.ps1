function Register-SmairysStartupTask {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)]$Action,
    [Parameter(Mandatory = $true)]$Settings,
    [Parameter(Mandatory = $true)][string]$User
  )

  $credential = Get-Credential -UserName $User -Message ('Windows-Kennwort des Dienstkontos fuer ' + $Name + ' eingeben.')
  if (-not $credential) { throw 'Registrierung abgebrochen.' }
  $startupOptions = @{
    TaskName = $Name
    Action = $Action
    Trigger = New-ScheduledTaskTrigger -AtStartup
    Settings = $Settings
    User = $credential.UserName
    Password = $credential.GetNetworkCredential().Password
    RunLevel = 'Limited'
    Force = $true
  }
  try { Register-ScheduledTask @startupOptions | Out-Null }
  finally { $startupOptions.Remove('Password') }
}
