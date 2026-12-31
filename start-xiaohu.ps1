param([int]$Port = 8787)
$ErrorActionPreference = 'Stop'
$mutex = New-Object System.Threading.Mutex($false, 'Local\UAN-XiaoHu-Brain')
$owned = $false
try {
    try { $owned = $mutex.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $owned = $true }
    if (-not $owned) { Write-Host 'XiaoHu is already running. This extra window can be closed.'; return }
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $hello = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/hi" -TimeoutSec 2
            if ($hello.uan -eq 1) { $ready = $true; break }
        } catch { }
        Start-Sleep -Seconds 2
    }
    if (-not $ready) { Write-Host 'World did not open within 60 seconds. Start the world, then run this file again.'; return }
    Set-Location -LiteralPath $PSScriptRoot
    Write-Host 'World is ready. Starting XiaoHu with the existing local model settings...'
    & node (Join-Path $PSScriptRoot 'brain.mjs')
    if ($LASTEXITCODE -ne 0) { Write-Host "XiaoHu exited with code $LASTEXITCODE. See the message above." }
} finally {
    if ($owned) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
