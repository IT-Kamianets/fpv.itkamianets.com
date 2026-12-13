# Registers the existing loopback-only AeroNIX server for the current Windows user.
# No administrator password, firewall changes, or external network exposure.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$taskName = 'AeroNIX Local Server'
$root = Split-Path -Parent $PSScriptRoot
$server = Join-Path $root 'server\aeronix-server.mjs'
$browser = Join-Path $root 'dist\app\browser'

if (-not (Test-Path -LiteralPath $server -PathType Leaf)) {
    throw 'Stage 1 server missing. Extract AERONIX Account Stage 1 first.'
}
if (-not ((Test-Path -LiteralPath (Join-Path $browser 'index.html') -PathType Leaf) -or
          (Test-Path -LiteralPath (Join-Path $browser 'index.csr.html') -PathType Leaf))) {
    throw 'Angular build missing. Run npm run build in the project root.'
}
$node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$v = (& $node --version | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $v -notmatch '^v(\d+)\.') { throw 'Could not determine the Node.js version.' }
if ([int]$Matches[1] -lt 24) { throw 'Node.js 24 or newer is required.' }
if ($env:AERONIX_PORT -and $env:AERONIX_PORT -ne '8787') {
    throw 'This installer expects the default AERONIX_PORT=8787.'
}

$existing = Get-ScheduledTask -TaskName $taskName -TaskPath '\' -ErrorAction SilentlyContinue
if ($existing -and $existing.State -eq 'Running') {
    throw 'Task is already running. Use the status script, or uninstall the old task before reinstalling.'
}
# Refuse to compete with a manually launched server or an unrelated listener.
$client = New-Object System.Net.Sockets.TcpClient
$occupied = $false
try {
    $client.Connect('127.0.0.1', 8787)
    $occupied = $true
} catch [System.Net.Sockets.SocketException] {
    $occupied = $false
} finally {
    $client.Dispose()
}
if ($occupied) {
    throw 'Port 8787 is already occupied. Stop the manually started AeroNIX server with Ctrl+C and retry. Do not terminate an unknown process.'
}

$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $node -Argument ('"{0}"' -f $server) -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $taskName -TaskPath '\' -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Description 'Starts the local AeroNIX account server after Windows sign-in.' -Force | Out-Null
Start-ScheduledTask -TaskName $taskName -TaskPath '\'
Write-Host 'Scheduled task registered and start requested.'
Write-Host 'It runs after this Windows user signs in. Internet exposure is not enabled.'
Write-Host 'Run tools\status-aeronix-server.ps1 to verify startup.'
