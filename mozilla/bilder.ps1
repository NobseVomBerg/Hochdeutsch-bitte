# Nimmt die Bildschirmfotos für addons.mozilla.org neu auf (1280 x 800).
#
# Voraussetzung: Firefox ist installiert, und im Projektordner läuft ein
# Webserver:   python -m http.server 8765
# Aufruf:      .\mozilla\bilder.ps1
#
# Firefox läuft dabei ohne Fenster und mit einem eigenen, leeren Profil;
# das eigene Firefox-Profil bleibt unberührt. Die Seiten erscheinen hell,
# auch wenn der Rechner dunkel eingestellt ist (Angabe »hell« in der Adresse).

$ErrorActionPreference = 'Stop'
$firefox = 'C:\Program Files\Mozilla Firefox\firefox.exe'
$ordner = $PSScriptRoot
$basis = 'http://localhost:8765/test'
$profil = Join-Path $env:TEMP 'hochdeutsch-bitte-bilder'

# jedes Mal ein frisches Profil, sonst zeigt Firefox ältere Fassungen aus dem Zwischenspeicher
if (Test-Path $profil) { Remove-Item -Recurse -Force $profil }
New-Item -ItemType Directory -Force $profil | Out-Null

$bilder = [ordered]@{
    'bild-1-vorher-nachher.png'  = "$basis/schaufenster.html?ansicht=vergleich&markieren"
    'bild-2-aufklappfenster.png' = "$basis/schaufenster.html?ansicht=fenster&markieren"
    'bild-3-einstellungen.png'   = "$basis/vorschau.html?seite=optionen&hell"
    'bild-4-eigene-liste.png'    = "$basis/vorschau.html?seite=optionen&hell&beispiel&ab=ausprobieren"
}

foreach ($datei in $bilder.Keys) {
    $ziel = Join-Path $ordner $datei
    Start-Process -FilePath $firefox -Wait -ArgumentList @(
        '--headless', '--no-remote', '--profile', "`"$profil`"",
        '--window-size=1280,800', '--screenshot', "`"$ziel`"", "`"$($bilder[$datei])`""
    )
    Start-Sleep -Seconds 2
    "{0}  {1} Bytes" -f $datei, (Get-Item $ziel).Length
}

# Symbol als PNG mit durchsichtigem Hintergrund, nachgezeichnet nach icons/icon.svg.
# Mozilla zeigt es auf der Seite der Erweiterung (64 x 64, hier zusätzlich 128 x 128).
Add-Type -AssemblyName System.Drawing
foreach ($groesse in 64, 128) {
    $bild = New-Object System.Drawing.Bitmap($groesse, $groesse, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bild)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.ScaleTransform($groesse / 96, $groesse / 96)

    $flaeche = New-Object System.Drawing.Drawing2D.GraphicsPath
    $flaeche.AddArc(0, 0, 40, 40, 180, 90); $flaeche.AddArc(56, 0, 40, 40, 270, 90)
    $flaeche.AddArc(56, 56, 40, 40, 0, 90); $flaeche.AddArc(0, 56, 40, 40, 90, 90)
    $flaeche.CloseFigure()
    $dunkel = [System.Drawing.ColorTranslator]::FromHtml('#1e293b')
    $g.FillPath((New-Object System.Drawing.SolidBrush($dunkel)), $flaeche)

    function New-Stift($farbe, $breite) {
        $stift = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($farbe), $breite)
        $stift.StartCap = $stift.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
        $stift
    }
    $weiss = New-Stift '#f8fafc' 9
    $g.DrawLine($weiss, 48, 20, 48, 76)
    $g.DrawLine($weiss, 23.8, 34, 72.2, 62)
    $g.DrawLine($weiss, 23.8, 62, 72.2, 34)
    $g.DrawLine((New-Stift '#1e293b' 17), 16, 80, 80, 16)
    $g.DrawLine((New-Stift '#ef4444' 9), 16, 80, 80, 16)

    $g.Dispose()
    $ziel = Join-Path $ordner "symbol-$groesse.png"
    $bild.Save($ziel, [System.Drawing.Imaging.ImageFormat]::Png)
    $bild.Dispose()
    "{0}  {1} Bytes" -f (Split-Path $ziel -Leaf), (Get-Item $ziel).Length
}
