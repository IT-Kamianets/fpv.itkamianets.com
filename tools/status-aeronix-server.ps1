[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$taskName = 'AeroNIX Local Server'
$task = Get-ScheduledTask -TaskName $taskName -TaskPath '\' -ErrorAction SilentlyContinue
if (-not $task) { throw 'Autostart task not registered.' }
$info = Get-ScheduledTaskInfo -TaskName $taskName -TaskPath '\'
[PSCustomObject]@{
    TaskName = $task.TaskName
    State = $task.State
    LastRunTime = $info.LastRunTime
    LastTaskResult = $info.LastTaskResult
} | Format-List
try {
    $result = Invoke-RestMethod -Uri 'http://127.0.0.1:8787/api/aeronix/me' -Method Get -TimeoutSec 5
    if ($result.PSObject.Properties.Name -notcontains 'user') { throw 'Unexpected API response.' }
    Write-Host 'Local AeroNIX API responded successfully.' -ForegroundColor Green
    Write-Host 'Open http://127.0.0.1:8787/account in your browser.'
} catch {
    Write-Warning ('API check failed: ' + $_.Exception.Message)
    exit 1
}
if ($task.State -ne 'Running') {
    Write-Warning 'The API responds but the scheduled task is not running. A manually launched instance may be serving the port.'
    exit 1
}
