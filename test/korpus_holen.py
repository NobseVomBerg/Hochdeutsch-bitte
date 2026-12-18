"""Praxistest: sammelt Texte von echten Webseiten ein.

Liest die Startseiten aus test/korpus_seiten.txt, dazu je einige verlinkte
Unterseiten, und schreibt nur den sichtbaren Text nach test/korpus/daten.json.
Die Auswertung macht test/korpus.html im Browser.

    python test/korpus_holen.py

Die Texte gehören den jeweiligen Websites. test/korpus/ steht in .gitignore
und wird nicht veröffentlicht.
"""
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlparse

HIER = Path(__file__).resolve().parent
UNTERSEITEN = 4
ZEITLIMIT = 15
HOECHSTENS = 3_000_000
KENNUNG = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'

BLOCK = {
    'p', 'div', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th', 'tr', 'table',
    'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'br', 'blockquote',
    'figcaption', 'figure', 'dd', 'dt', 'dl', 'form', 'label', 'button', 'summary', 'details',
    'title', 'address', 'hr', 'body', 'html', 'head',
}
AUSLASSEN = {
    'script', 'style', 'noscript', 'code', 'pre', 'textarea', 'svg', 'template', 'select',
    'iframe', 'math', 'kbd', 'samp',
}
KEINE_SEITE = re.compile(r'\.(pdf|jpe?g|png|gif|webp|svg|zip|mp[34]|xml|rss|ics|docx?|xlsx?)$', re.I)


class Leser(HTMLParser):
    """Zieht den sichtbaren Text blockweise aus einer Seite und merkt sich die Links."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bloecke = []
        self.links = []
        self._stueck = []
        self._aus = 0

    def _abschliessen(self):
        text = re.sub(r'\s+', ' ', ''.join(self._stueck)).strip()
        self._stueck = []
        if len(text) >= 3:
            self.bloecke.append(text[:5000])

    def handle_starttag(self, tag, attrs):
        if tag in AUSLASSEN:
            self._aus += 1
        elif tag in BLOCK:
            self._abschliessen()
        if tag == 'a':
            for name, wert in attrs:
                if name == 'href' and wert:
                    self.links.append(wert)

    def handle_endtag(self, tag):
        if tag in AUSLASSEN:
            self._aus = max(0, self._aus - 1)
        elif tag in BLOCK:
            self._abschliessen()

    def handle_data(self, data):
        if not self._aus:
            self._stueck.append(data)

    def close(self):
        super().close()
        self._abschliessen()


def holen(adresse):
    anfrage = urllib.request.Request(adresse, headers={
        'User-Agent': KENNUNG,
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'de',
    })
    with urllib.request.urlopen(anfrage, timeout=ZEITLIMIT) as antwort:
        if 'html' not in (antwort.headers.get_content_type() or ''):
            return None, antwort.geturl()
        roh = antwort.read(HOECHSTENS)
        zeichensatz = antwort.headers.get_content_charset()
        if not zeichensatz:
            m = re.search(rb'charset=["\']?([\w-]+)', roh[:4000])
            zeichensatz = m.group(1).decode('ascii', 'replace') if m else 'utf-8'
        try:
            return roh.decode(zeichensatz, 'replace'), antwort.geturl()
        except LookupError:
            return roh.decode('utf-8', 'replace'), antwort.geturl()


def lesen(adresse):
    html, endadresse = holen(adresse)
    if html is None:
        return None
    leser = Leser()
    try:
        leser.feed(html)
        leser.close()
    except Exception:  # kaputtes HTML: nehmen, was bis dahin gelesen wurde
        pass
    return {'url': endadresse, 'bloecke': leser.bloecke, 'links': leser.links}


def host(adresse):
    return urlparse(adresse).netloc.lower().removeprefix('www.')


def unterseiten(seite):
    """Wählt einige Links derselben Website aus, über die Seite verteilt."""
    eigen = host(seite['url'])
    kandidaten = []
    for link in seite['links']:
        ziel, _ = urldefrag(urljoin(seite['url'], link))
        teile = urlparse(ziel)
        if teile.scheme not in ('http', 'https') or host(ziel) != eigen:
            continue
        if len(teile.path) < 25 or KEINE_SEITE.search(teile.path):
            continue
        if ziel not in kandidaten and ziel != seite['url']:
            kandidaten.append(ziel)
    if len(kandidaten) <= UNTERSEITEN:
        return kandidaten
    return [kandidaten[len(kandidaten) * i // (UNTERSEITEN + 1)] for i in range(1, UNTERSEITEN + 1)]


def website(start):
    ergebnis = {'quelle': host(start), 'seiten': [], 'fehler': []}
    gesehen = set()

    def aufnehmen(adresse):
        try:
            seite = lesen(adresse)
        except Exception as e:  # Zeitüberschreitung, Sperre, Umleitungsschleife …
            ergebnis['fehler'].append(f'{adresse}: {type(e).__name__}')
            return None
        if seite is None:
            return None
        neu = [b for b in seite['bloecke'] if b not in gesehen]
        gesehen.update(neu)
        ergebnis['seiten'].append({'url': seite['url'], 'bloecke': neu})
        return seite

    erste = aufnehmen(start)
    if erste:
        for adresse in unterseiten(erste):
            aufnehmen(adresse)
    return ergebnis


def main():
    liste = [z.strip() for z in (HIER / 'korpus_seiten.txt').read_text(encoding='utf-8').splitlines()]
    starts = [z for z in liste if z and not z.startswith('#')]
    with ThreadPoolExecutor(max_workers=8) as becken:
        websites = list(becken.map(website, starts))
    ziel = HIER / 'korpus'
    ziel.mkdir(exist_ok=True)
    (ziel / 'daten.json').write_text(
        json.dumps({'erstellt': date.today().isoformat(), 'websites': websites}, ensure_ascii=False),
        encoding='utf-8')
    for w in websites:
        zeichen = sum(len(b) for s in w['seiten'] for b in s['bloecke'])
        print(f"{w['quelle']:28} {len(w['seiten'])} Seiten {zeichen:8} Zeichen"
              + (f"  ({len(w['fehler'])} Fehler)" if w['fehler'] else ''))
    gesamt = sum(len(b) for w in websites for s in w['seiten'] for b in s['bloecke'])
    print(f'gesamt: {sum(len(w["seiten"]) for w in websites)} Seiten, {gesamt} Zeichen')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
