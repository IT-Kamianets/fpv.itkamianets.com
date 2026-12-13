[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$taskName = 'AeroNIX Local Server'
$task = Get-ScheduledTask -TaskName $taskName -TaskPath '\' -ErrorAction SilentlyContinue
if (-not $task) {
    Write-Host 'No AeroNIX task found. Nothing changed.'
    exit 0
}
if ($task.State -eq 'Running') {
    Stop-ScheduledTask -TaskName $taskName -TaskPath '\'
}
Unregister-ScheduledTask -TaskName $taskName -TaskPath '\' -Confirm:$false
Write-Host 'Autostart task removed. Account database and all project files were preserved.'
