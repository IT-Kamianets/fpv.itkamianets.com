$ErrorActionPreference = "Stop"
$root = (Get-Location).Path
$logo = Join-Path $root 'assets\AERVYX-clean-logo.png'
if (!(Test-Path $logo) -or !(Test-Path 'android\app\src\main\res')) { throw 'Run this script from the AERVYX project root.' }
$backup = Join-Path ([IO.Path]::GetTempPath()) ("aervyx-android-res-" + [Guid]::NewGuid().ToString("N"))
Copy-Item 'android\app\src\main\res' $backup -Recurse
$assetPath = Join-Path ([IO.Path]::GetTempPath()) ("aervyx-icon-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $assetPath | Out-Null
Copy-Item $logo (Join-Path $assetPath 'logo.png')
try {
  npx @capacitor/assets generate --android --assetPath "$assetPath" --iconBackgroundColor '#0B0F14' --iconBackgroundColorDark '#0B0F14' --splashBackgroundColor '#0B0F14' --splashBackgroundColorDark '#0B0F14'
  if ($LASTEXITCODE -ne 0) { throw "Icon generation failed ($LASTEXITCODE). Original resources backed up: $backup" }
  $bg = 'android\app\src\main\res\values\ic_launcher_background.xml'
  if (Test-Path $bg) {
    [xml]$xml = Get-Content $bg
    foreach ($color in $xml.resources.color) { if ($color.name -eq 'ic_launcher_background') { $color.InnerText = '#0B0F14' } }
    $xml.Save((Join-Path $root $bg))
  }
  Write-Host "Updated icon with the original transparent logo and dark background. Backup: $backup"
} finally {
  Remove-Item $assetPath -Recurse -Force
}
