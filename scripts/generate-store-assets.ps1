$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$assetDir = Join-Path $repoRoot 'store-listing/assets'
New-Item -ItemType Directory -Force -Path $assetDir | Out-Null

function New-StorePromoImage {
    param(
        [Parameter(Mandatory = $true)][int]$Width,
        [Parameter(Mandatory = $true)][int]$Height,
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][string]$Title,
        [Parameter(Mandatory = $true)][string]$Subtitle
    )

    $bitmap = [System.Drawing.Bitmap]::new($Width, $Height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    try {
        $background = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
            [System.Drawing.Rectangle]::FromLTRB(0, 0, $Width, $Height),
            [System.Drawing.Color]::FromArgb(14, 165, 132),
            [System.Drawing.Color]::FromArgb(17, 24, 39),
            25
        )
        $graphics.FillRectangle($background, 0, 0, $Width, $Height)
        $background.Dispose()

        $panelBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(242, 255, 255, 255))
        $accentBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(16, 163, 127))
        $darkBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(17, 24, 39))
        $mutedBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(75, 85, 99))
        $linePen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(220, 229, 231, 235), 2)

        $cardX = [int]($Width * 0.08)
        $cardY = [int]($Height * 0.14)
        $cardW = [int]($Width * 0.84)
        $cardH = [int]($Height * 0.72)
        $graphics.FillRectangle($panelBrush, $cardX, $cardY, $cardW, $cardH)

        $iconSize = [int]([Math]::Min($Height * 0.28, $Width * 0.16))
        $iconX = $cardX + [int]($cardW * 0.06)
        $iconY = $cardY + [int]($cardH * 0.18)
        $graphics.FillRectangle($accentBrush, $iconX, $iconY, $iconSize, $iconSize)

        $arrowPen = [System.Drawing.Pen]::new([System.Drawing.Color]::White, [single][Math]::Max(3, [int]($iconSize * 0.08)))
        $arrowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
        $midX = $iconX + [int]($iconSize * 0.5)
        $graphics.DrawLine($arrowPen, $midX, $iconY + [int]($iconSize * 0.22), $midX, $iconY + [int]($iconSize * 0.68))
        $graphics.DrawLine($arrowPen, $iconX + [int]($iconSize * 0.3), $iconY + [int]($iconSize * 0.76), $iconX + [int]($iconSize * 0.7), $iconY + [int]($iconSize * 0.76))
        $arrowPen.Dispose()

        $titleFontSize = [Math]::Max(18, [int]($Height * 0.095))
        $subtitleFontSize = [Math]::Max(10, [int]($Height * 0.05))
        $labelFontSize = [Math]::Max(9, [int]($Height * 0.035))
        $titleFont = [System.Drawing.Font]::new('Segoe UI', [single]$titleFontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $subtitleFont = [System.Drawing.Font]::new('Segoe UI', [single]$subtitleFontSize, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
        $labelFont = [System.Drawing.Font]::new('Segoe UI', [single]$labelFontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

        $textX = $iconX + $iconSize + [int]($cardW * 0.05)
        $textW = $cardX + $cardW - $textX - [int]($cardW * 0.06)
        $graphics.DrawString($Title, $titleFont, $darkBrush, [System.Drawing.RectangleF]::new($textX, $iconY - 3, $textW, [int]($cardH * 0.25)))
        $graphics.DrawString($Subtitle, $subtitleFont, $mutedBrush, [System.Drawing.RectangleF]::new($textX, $iconY + [int]($cardH * 0.27), $textW, [int]($cardH * 0.2)))

        $chipY = $cardY + [int]($cardH * 0.68)
        $chipX = $cardX + [int]($cardW * 0.06)
        foreach ($label in @('PDF', 'Markdown', 'JSON', 'CSV', 'PNG')) {
            $size = $graphics.MeasureString($label, $labelFont)
            $chipW = [int]$size.Width + [int]($Width * 0.035)
            $chipH = [int]($Height * 0.11)
            $graphics.DrawRectangle($linePen, $chipX, $chipY, $chipW, $chipH)
            $graphics.DrawString($label, $labelFont, $accentBrush, $chipX + [int]($chipW * 0.18), $chipY + [int]($chipH * 0.26))
            $chipX += $chipW + [int]($Width * 0.018)
        }

        $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)

        $panelBrush.Dispose()
        $accentBrush.Dispose()
        $darkBrush.Dispose()
        $mutedBrush.Dispose()
        $linePen.Dispose()
        $titleFont.Dispose()
        $subtitleFont.Dispose()
        $labelFont.Dispose()
    }
    finally {
        $graphics.Dispose()
        $bitmap.Dispose()
    }
}

$smallPromo = @{
    Width = 440
    Height = 280
    Path = (Join-Path $assetDir 'small-promo-440x280.png')
    Title = 'ChatGPT Exporter'
    Subtitle = 'Save selected conversations locally'
}
New-StorePromoImage @smallPromo

$marqueePromo = @{
    Width = 1400
    Height = 560
    Path = (Join-Path $assetDir 'marquee-1400x560.png')
    Title = 'ChatGPT Conversation Exporter'
    Subtitle = 'Export selected ChatGPT messages as clean local files'
}
New-StorePromoImage @marqueePromo

Write-Host "Store listing assets generated in $assetDir"
