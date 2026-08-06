$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$distDir = Join-Path $repoRoot 'dist'
$releaseDir = Join-Path $repoRoot 'releases'

Push-Location $repoRoot
try {
    npm.cmd run build

    $manifestPath = Join-Path $distDir 'manifest.json'
    if (-not (Test-Path $manifestPath)) {
        throw "Build did not produce dist/manifest.json."
    }

    $manifest = Get-Content (Join-Path $repoRoot 'manifest.json') -Raw | ConvertFrom-Json
    New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

    $zipPath = Join-Path $releaseDir ("chatgpt-conversation-exporter-{0}-chrome-web-store.zip" -f $manifest.version)
    if (Test-Path $zipPath) {
        Remove-Item -LiteralPath $zipPath -Force
    }

    Compress-Archive -Path (Join-Path $distDir '*') -DestinationPath $zipPath -CompressionLevel Optimal

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
    try {
        $entryNames = $archive.Entries | ForEach-Object { $_.FullName }
        if ($entryNames -notcontains 'manifest.json') {
            throw 'Chrome Web Store ZIP is invalid: manifest.json is not at archive root.'
        }

        if ($entryNames | Where-Object { $_ -like 'node_modules/*' -or $_ -like '.git/*' }) {
            throw 'Chrome Web Store ZIP is invalid: it contains development-only files.'
        }
    }
    finally {
        $archive.Dispose()
    }

    Write-Host "Chrome Web Store package created: $zipPath"
}
finally {
    Pop-Location
}
