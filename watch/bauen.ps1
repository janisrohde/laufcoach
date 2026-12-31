# Baut die Uhr-App und kopiert sie auf die Forerunner 55.
#   powershell -ExecutionPolicy Bypass -File watch\bauen.ps1             bauen + kopieren
#   ... -NurBauen                                                       nur bauen
#   ... -Simulator                                                      bauen + im Simulator öffnen
#   ... -NurPruefen                                                     nur zeigen, was noch fehlt
# Meldet sich nirgends an, lädt nichts herunter, stimmt keiner Lizenz zu. Das macht Janis im SDK-Manager.
param([switch]$NurBauen, [switch]$Simulator, [switch]$NurPruefen)
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$hier = Split-Path -Parent $MyInvocation.MyCommand.Path
$geraet = 'fr55'
$datei = 'LAUFCOAC.PRG'
$fehlt = New-Object System.Collections.ArrayList
function Write-Gut($t) { Write-Host "OK     $t" -ForegroundColor Green }
function Write-Fehlt($t) { Write-Host "FEHLT  $t" -ForegroundColor Yellow; [void]$fehlt.Add($t) }

# ---------- 1. SDK ----------
$ciq = Join-Path $env:APPDATA 'Garmin\ConnectIQ'
$sdk = $null
$cfg = Join-Path $ciq 'current-sdk.cfg'
if (Test-Path -LiteralPath $cfg) {
    $p = (Get-Content -LiteralPath $cfg -Raw).Trim()
    if ($p -and (Test-Path -LiteralPath (Join-Path $p 'bin\monkeyc.bat'))) { $sdk = $p }
}
if (-not $sdk -and (Test-Path -LiteralPath (Join-Path $ciq 'Sdks'))) {
    $neu = Get-ChildItem -LiteralPath (Join-Path $ciq 'Sdks') -Directory |
        Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin\monkeyc.bat') } |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($neu) { $sdk = $neu.FullName }
}
if ($sdk) { Write-Gut "Garmin-SDK: $sdk" } else { Write-Fehlt 'Garmin-SDK (SDK-Manager, siehe UHR-EINRICHTEN.html)' }
if (Test-Path -LiteralPath (Join-Path $ciq "Devices\$geraet")) { Write-Gut 'Geräte-Datei Forerunner 55' }
else { Write-Fehlt 'Geräte-Datei Forerunner 55 (SDK-Manager, Reiter Devices)' }

# ---------- 2. Java 11 oder neuer ----------
function Get-JavaVersion([string]$exe) {
    # java -version schreibt nach stderr. PowerShell 5.1 macht daraus sonst einen Fehler.
    $si = New-Object System.Diagnostics.ProcessStartInfo
    $si.FileName = $exe; $si.Arguments = '-version'
    $si.UseShellExecute = $false; $si.CreateNoWindow = $true; $si.RedirectStandardError = $true
    try { $pr = [System.Diagnostics.Process]::Start($si); $z = $pr.StandardError.ReadToEnd(); $pr.WaitForExit() } catch { return 0 }
    if ($z -match 'version "(\d+)(?:\.(\d+))?') {
        if ($Matches[1] -eq '1') { return [int]$Matches[2] }
        return [int]$Matches[1]
    }
    return 0
}
$kandidaten = @()
if ($env:JAVA_HOME) { $kandidaten += Join-Path $env:JAVA_HOME 'bin\java.exe' }
$kandidaten += Get-Command java.exe -All -ErrorAction SilentlyContinue | ForEach-Object { $_.Source }
foreach ($w in @("$env:ProgramFiles\Eclipse Adoptium", "$env:ProgramFiles\Java", "$env:ProgramFiles\Microsoft", "$env:ProgramFiles\Zulu", "$env:LOCALAPPDATA\Programs\Eclipse Adoptium")) {
    if (Test-Path -LiteralPath $w) {
        $kandidaten += Get-ChildItem -LiteralPath $w -Directory | ForEach-Object { Join-Path $_.FullName 'bin\java.exe' }
    }
}
$java = $null; $besteVersion = 0
foreach ($k in ($kandidaten | Select-Object -Unique)) {
    if ($k -and (Test-Path -LiteralPath $k)) {
        $v = Get-JavaVersion $k
        if ($v -gt $besteVersion) { $besteVersion = $v; $java = $k }
    }
}
if ($besteVersion -ge 11) { Write-Gut "Java $besteVersion" }
else { Write-Fehlt "Java 11 oder neuer (gefunden: $besteVersion). Garmin verlangt mindestens 11." }

# ---------- 3. Schlüssel zum Server ----------
$geheim = Join-Path $hier 'source\Secrets.mc'
if (-not (Test-Path -LiteralPath $geheim)) {
    Write-Fehlt 'watch\source\Secrets.mc (Vorlage: watch\Secrets.mc.beispiel)'
} elseif ((Get-Content -LiteralPath $geheim -Raw) -match 'HIER-WATCH-TOKEN') {
    Write-Fehlt 'echter Schlüssel in watch\source\Secrets.mc (noch der Platzhalter)'
} else { Write-Gut 'Secrets.mc' }

# ---------- 4. Entwickler-Schlüssel, außerhalb von Git ----------
$schluesselOrdner = Join-Path $env:USERPROFILE '.laufcoach-uhr'
$der = Join-Path $schluesselOrdner 'developer_key.der'
$openssl = @("$env:ProgramFiles\Git\mingw64\bin\openssl.exe", "$env:ProgramFiles\Git\usr\bin\openssl.exe") |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (Test-Path -LiteralPath $der) { Write-Gut 'Entwickler-Schlüssel' }
elseif ($openssl) { Write-Gut 'Entwickler-Schlüssel wird beim ersten Bauen erzeugt' }
else { Write-Fehlt 'openssl (kommt mit Git für Windows)' }

if ($fehlt.Count -gt 0) {
    Write-Host "`nNoch nicht gebaut. Es fehlen $($fehlt.Count) Dinge (gelb)." -ForegroundColor Yellow
    exit 1
}
if ($NurPruefen) { Write-Host "`nAlles da."; exit 0 }

if (-not (Test-Path -LiteralPath $der)) {
    New-Item -ItemType Directory -Force -Path $schluesselOrdner | Out-Null
    $pem = Join-Path $schluesselOrdner 'developer_key.pem'
    $ErrorActionPreference = 'Continue'
    & $openssl genrsa -out $pem 4096
    $e1 = $LASTEXITCODE
    & $openssl pkcs8 -topk8 -inform PEM -outform DER -in $pem -out $der -nocrypt
    $e2 = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($e1 -ne 0 -or $e2 -ne 0) {
        if (Test-Path -LiteralPath $der) { Remove-Item -LiteralPath $der -Confirm:$false }
        Write-Host 'Entwickler-Schlüssel konnte nicht erzeugt werden.' -ForegroundColor Red; exit 1
    }
    Write-Gut "Entwickler-Schlüssel erzeugt: $schluesselOrdner (behalten, nicht weitergeben)"
}

# ---------- 5. Bauen ----------
$env:JAVA_HOME = Split-Path (Split-Path $java)
$env:PATH = (Split-Path $java) + ';' + $env:PATH
$bin = Join-Path $hier 'bin'
New-Item -ItemType Directory -Force -Path $bin | Out-Null
$prg = Join-Path $bin $datei
if (Test-Path -LiteralPath $prg) { Remove-Item -LiteralPath $prg -Confirm:$false }
$ErrorActionPreference = 'Continue'
& (Join-Path $sdk 'bin\monkeyc.bat') -d $geraet -f (Join-Path $hier 'monkey.jungle') -o $prg -y $der -r -w
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0 -or -not (Test-Path -LiteralPath $prg)) { Write-Host "`nBauen fehlgeschlagen (Code $code)." -ForegroundColor Red; exit 1 }
Write-Gut ("Gebaut: {0} ({1:N0} KB)" -f $prg, ((Get-Item -LiteralPath $prg).Length / 1KB))

if ($Simulator) {
    Start-Process -FilePath (Join-Path $sdk 'bin\simulator.exe')
    Start-Sleep -Seconds 6
    & (Join-Path $sdk 'bin\monkeydo.bat') $prg $geraet
    exit $LASTEXITCODE
}
if ($NurBauen) { exit 0 }

# ---------- 6a. Uhr als Laufwerk (USB-Modus „Massenspeicher“) ----------
foreach ($d in [IO.DriveInfo]::GetDrives()) {
    if (-not $d.IsReady -or $d.Name -eq "$env:SystemDrive\") { continue }
    $xml = Join-Path $d.Name 'GARMIN\GarminDevice.xml'
    if (-not (Test-Path -LiteralPath $xml)) { continue }
    if ((Get-Content -LiteralPath $xml -Raw) -notmatch '006-B(3869|4033)-00|Forerunner\s*55') {
        Write-Host "Garmin-Gerät auf $($d.Name) ist keine Forerunner 55. Übersprungen." -ForegroundColor Yellow
        continue
    }
    $apps = Join-Path $d.Name 'GARMIN\APPS'
    if (-not (Test-Path -LiteralPath $apps)) { New-Item -ItemType Directory -Path $apps | Out-Null }
    $ziel = Join-Path $apps $datei
    Copy-Item -LiteralPath $prg -Destination $ziel -Force
    if ((Get-FileHash -LiteralPath $prg).Hash -ne (Get-FileHash -LiteralPath $ziel).Hash) {
        Write-Host 'Kopie ist beschädigt. Kabel prüfen, nochmal starten.' -ForegroundColor Red; exit 1
    }
    Write-Gut "Auf die Uhr kopiert: $ziel"
    Write-Host 'Jetzt unten rechts „Hardware sicher entfernen“ wählen, dann das Kabel abziehen.'
    exit 0
}

# ---------- 6b. Uhr als tragbares Gerät (MTP) ----------
function Find-Kind($ordner, [string]$muster) {
    foreach ($i in $ordner.Items()) { if ($i.Name -match $muster) { return $i } }
    return $null
}
$shell = New-Object -ComObject Shell.Application
$uhr = Find-Kind $shell.NameSpace(17) '(?i)Forerunner\s*55'
if ($uhr) {
    # GARMIN liegt direkt im Gerät oder eine Ebene tiefer („Internal Storage“)
    $garmin = Find-Kind $uhr.GetFolder '(?i)^GARMIN$'
    if (-not $garmin) {
        foreach ($s in $uhr.GetFolder.Items()) {
            if ($s.IsFolder) { $garmin = Find-Kind $s.GetFolder '(?i)^GARMIN$'; if ($garmin) { break } }
        }
    }
    $apps = if ($garmin) { Find-Kind $garmin.GetFolder '(?i)^APPS$' } else { $null }
    if (-not $apps) { Write-Host 'Uhr gefunden, aber der Ordner GARMIN\APPS nicht. Uhr entsperren, neu anstecken.' -ForegroundColor Red; exit 1 }
    $apps.GetFolder.CopyHere($prg, 16)   # 16 = vorhandene Datei ohne Nachfrage ersetzen
    $da = $false
    for ($n = 0; $n -lt 30 -and -not $da; $n++) {
        Start-Sleep -Seconds 1
        $da = [bool](Find-Kind $apps.GetFolder '(?i)^LAUFCOAC')
    }
    if ($da) { Write-Gut 'Auf die Uhr kopiert (GARMIN\APPS). Kabel kann ab.' }
    else {
        # Neuere Uhren verstecken die Datei nach dem Kopieren
        Write-Host 'Kopieren gestartet, aber die Datei ist nicht zu sehen. Auf der Uhr nachsehen, ob „Laufcoach“ da ist.' -ForegroundColor Yellow
    }
    exit 0
}
Write-Host "`nGebaut, aber keine Forerunner 55 am USB gefunden." -ForegroundColor Yellow
Write-Host 'Kabel prüfen. Hilft das nicht: auf der Uhr UP halten > Einstellungen > System > USB-Modus > Massenspeicher.'
exit 2
