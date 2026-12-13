# Creates a renamed Windows launcher without deleting the old EXE.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'desktop\Launcher.cs'
$icon = Join-Path $root 'assets\AERVYX-PC.ico'
if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw 'Missing desktop\Launcher.cs.' }
if (-not (Test-Path -LiteralPath $icon -PathType Leaf)) { throw 'Missing assets\AERVYX-PC.ico. Run the rebrand script first.' }
$candidates = @(
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'),
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe')
)
$csc = $candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if (-not $csc) { throw 'Windows .NET Framework C# compiler not found.' }
$dest = Join-Path $root 'dist-pc'
New-Item -ItemType Directory -Path $dest -Force | Out-Null
$exe = Join-Path $dest 'AERVYX.exe'
& $csc '/nologo' '/target:winexe' '/reference:System.Windows.Forms.dll' ("/win32icon:" + $icon) ("/out:" + $exe) $source
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $exe)) { throw 'Windows launcher build failed.' }
Write-Host "Created: $exe"
Write-Host 'The launcher continues using its existing website URL.'
