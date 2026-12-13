# Run from the project root. Changes only src/index.html; saves a backup to TEMP.
$ErrorActionPreference = 'Stop'
$path = Join-Path (Get-Location) 'src/index.html'
if (-not (Test-Path -LiteralPath $path)) { throw 'Run from the root of the Angular repository (src/index.html must exist).' }
$html = [IO.File]::ReadAllText($path)
if ($html -notmatch '(?i)</head\s*>') { throw 'No closing head tag; nothing was changed.' }
$backup = Join-Path ([IO.Path]::GetTempPath()) ('aeronix-index-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff') + '.html')
Copy-Item -LiteralPath $path -Destination $backup
$html = [regex]::Replace($html, '(?is)<title\b[^>]*>.*?</title\s*>', '')
$html = [regex]::Replace($html, '(?is)<link\b(?=[^>]*\brel\s*=\s*["''](?:shortcut icon|icon|apple-touch-icon)["''])[^>]*>', '')
$html = [regex]::Replace($html, '(?is)<meta\b(?=[^>]*\b(?:property|name)\s*=\s*["''](?:og:title|og:image|twitter:title|twitter:image)["''])[^>]*>', '')
$tags = @'
  <title>AERVYX — FPV Academy</title>
  <link rel="icon" href="aeronix/favicon.ico" type="image/x-icon">
  <link rel="apple-touch-icon" href="aeronix/brand.png">
  <meta property="og:title" content="AERVYX — FPV Academy">
  <meta property="og:image" content="https://fpv.itkamianets.com/aeronix/brand.png">
  <meta name="twitter:title" content="AERVYX — FPV Academy">
  <meta name="twitter:image" content="https://fpv.itkamianets.com/aeronix/brand.png">
'@
$html = [regex]::Replace($html, '(?i)</head\s*>', $tags + [Environment]::NewLine + '</head>')
[IO.File]::WriteAllText($path, $html, [Text.UTF8Encoding]::new($false))
Write-Host "Updated browser branding. Backup: $backup"
