param([int]$ParentProcessId)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
function Emit($value) { [Console]::WriteLine(($value | ConvertTo-Json -Compress)); [Console]::Out.Flush() }
function PlayerName($appId) {
    if ($appId -match '(?i)applemusic|itunes') { return 'apple' }
    return 'netease'
}
try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
    $asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
    $task = $asTask.MakeGenericMethod($managerType).Invoke($null, @($managerType::RequestAsync()))
    if (-not $task.Wait(8000)) { throw 'session-timeout' }
    $manager = $task.Result
    while (Get-Process -Id $ParentProcessId -ErrorAction SilentlyContinue) {
        $sessions = @($manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match '(?i)cloudmusic|netease|applemusic|itunes' })
        $playing = $sessions | Where-Object { $_.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing' } | Select-Object -First 1
        if ($playing) {
            Emit @{kind='media'; status='Playing'; player=(PlayerName $playing.SourceAppUserModelId)}
        } elseif ($sessions.Count) {
            $first = $sessions[0]
            Emit @{kind='media'; status=$first.GetPlaybackInfo().PlaybackStatus.ToString(); player=(PlayerName $first.SourceAppUserModelId)}
        } else {
            Emit @{kind='media'; status='Absent'; player=''}
        }
        Start-Sleep -Milliseconds 500
    }
} catch { Emit @{kind='media'; status='Unavailable'; player=''}; exit 1 }
