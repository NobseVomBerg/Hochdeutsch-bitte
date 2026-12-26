"""
Lädt die Erweiterung zum Ausprobieren in Firefox auf einem Android-Gerät,
ohne Node und web-ext. Gerät per USB anschließen (oder Emulator starten), dann:

  python test/android.py                 das einzige angeschlossene Gerät
  python test/android.py -s SERIENNUMMER ein bestimmtes Gerät (siehe »adb devices«)

Vorher auf dem Gerät einschalten:
  - Android: Entwickleroptionen, »USB-Debugging«
  - Firefox: Einstellungen, »Externes Debugging über USB«

Die Erweiterung bleibt bis zum Beenden von Firefox geladen. Gebraucht wird adb
aus den Android-Plattform-Tools, im Suchpfad oder im Android-SDK.
"""
import argparse
import io
import json
import os
import pathlib
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import zipfile

ORDNER = pathlib.Path(__file__).resolve().parent.parent
PAKETE = ('org.mozilla.firefox', 'org.mozilla.firefox_beta', 'org.mozilla.fenix')
ABLAGE = '/data/local/tmp/hochdeutsch-bitte-'


def adb_finden():
    name = 'adb.exe' if os.name == 'nt' else 'adb'
    orte = [os.environ.get('ANDROID_HOME'), os.environ.get('ANDROID_SDK_ROOT')]
    if os.environ.get('LOCALAPPDATA'):
        orte.append(os.path.join(os.environ['LOCALAPPDATA'], 'Android', 'Sdk'))
    for ort in filter(None, orte):
        pfad = os.path.join(ort, 'platform-tools', name)
        if os.path.exists(pfad):
            return pfad
    return shutil.which('adb') or sys.exit('adb nicht gefunden (Android-Plattform-Tools).')


class Geraet:
    def __init__(self, nummer=None):
        self.adb = adb_finden()
        if not nummer:
            zeilen = self._lauf('devices').splitlines()[1:]
            bereit = [z.split()[0] for z in zeilen if z.strip().endswith('device')]
            if len(bereit) != 1:
                sys.exit(f'{len(bereit)} Geräte bereit; mit -s eines auswählen: {", ".join(bereit)}'
                         if bereit else 'Kein Gerät bereit. USB-Debugging eingeschaltet und bestätigt?')
            nummer = bereit[0]
        self.nummer = nummer

    def _lauf(self, *teile):
        erg = subprocess.run([self.adb, *teile], capture_output=True, text=True,
                             encoding='utf-8', errors='replace')
        if erg.returncode:
            sys.exit(f'adb {" ".join(teile)}: {(erg.stderr or erg.stdout).strip()}')
        return erg.stdout

    def lauf(self, *teile):
        return self._lauf('-s', self.nummer, *teile)

    def shell(self, *teile):
        return self.lauf('shell', *teile)


class Firefox:
    """Verbindung zur Fernsteuerung von Firefox: Pakete der Form »Länge:JSON«."""

    def __init__(self, port):
        self.leitung = socket.create_connection(('127.0.0.1', port), timeout=30)
        self.puffer = b''
        self.empfangen()  # Begrüßung

    def empfangen(self):
        while True:
            kopf, trenner, rest = self.puffer.partition(b':')
            if trenner and len(rest) >= int(kopf):
                self.puffer = rest[int(kopf):]
                return json.loads(rest[:int(kopf)])
            stueck = self.leitung.recv(65536)
            if not stueck:
                sys.exit('Firefox hat die Verbindung geschlossen.')
            self.puffer += stueck

    def anfrage(self, an, typ, **mehr):
        daten = json.dumps({'to': an, 'type': typ, **mehr}).encode('utf-8')
        self.leitung.sendall(str(len(daten)).encode() + b':' + daten)
        while True:
            antwort = self.empfangen()
            if antwort.get('from') == an and 'type' not in antwort:
                return antwort


def paket_bauen():
    puffer = io.BytesIO()
    with zipfile.ZipFile(puffer, 'w', zipfile.ZIP_DEFLATED) as z:
        for datei in ['manifest.json', 'LICENSE', *sorted(ORDNER.glob('icons/**/*')),
                      *sorted(ORDNER.glob('src/**/*'))]:
            pfad = ORDNER / datei
            if pfad.is_file():
                z.write(pfad, pfad.relative_to(ORDNER).as_posix())
    return puffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description='Erweiterung in Firefox für Android laden')
    parser.add_argument('-s', dest='nummer', help='Seriennummer des Geräts')
    geraet = Geraet(parser.parse_args().nummer)

    installiert = geraet.shell('pm', 'list', 'packages', 'org.mozilla').split()
    app = next((p for p in PAKETE if 'package:' + p in installiert), None)
    if not app:
        sys.exit('Auf dem Gerät ist kein Firefox installiert.')

    ziel = f'{ABLAGE}{int(time.time())}.xpi'
    with tempfile.TemporaryDirectory() as ordner:
        datei = pathlib.Path(ordner) / 'erweiterung.xpi'
        datei.write_bytes(paket_bauen())
        geraet.lauf('push', str(datei), ziel)
    geraet.shell('chmod', '644', ziel)

    anschluss = app + '/firefox-debugger-socket'
    geraet.shell('monkey', '-p', app, '-c', 'android.intent.category.LAUNCHER', '1')
    for _ in range(20):
        if '@' + anschluss in geraet.shell('cat', '/proc/net/unix'):
            break
        time.sleep(0.5)
    else:
        sys.exit('Firefox nimmt keine Verbindung an. In Firefox unter Einstellungen '
                 '»Externes Debugging über USB« einschalten.')

    port = int(geraet.lauf('forward', 'tcp:0', 'localabstract:' + anschluss))
    try:
        firefox = Firefox(port)
        addons = firefox.anfrage('root', 'getRoot')['addonsActor']
        antwort = firefox.anfrage(addons, 'installTemporaryAddon', addonPath=ziel)
    finally:
        geraet.lauf('forward', '--remove', f'tcp:{port}')
    if 'addon' not in antwort:
        geraet.shell('rm', '-f', ziel)
        sys.exit(f'Nicht geladen: {antwort.get("message") or antwort}')
    # Nur die Pakete früherer Läufe löschen: Firefox liest aus dem geladenen
    # Paket weiter, etwa wenn das Hintergrundskript nach einer Pause neu startet.
    for alt in geraet.shell(f'ls {ABLAGE}*.xpi').split():
        if alt != ziel:
            geraet.shell('rm', '-f', alt)
    version = json.loads((ORDNER / 'manifest.json').read_text('utf-8'))['version']
    print(f'Geladen: {antwort["addon"]["id"]}, Version {version}, in {app}.')


if __name__ == '__main__':
    main()
