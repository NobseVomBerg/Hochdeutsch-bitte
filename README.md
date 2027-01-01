# Hochdeutsch bitte

[![Prüfung](https://github.com/NobseVomBerg/Hochdeutsch-bitte/actions/workflows/pruefung.yml/badge.svg)](https://github.com/NobseVomBerg/Hochdeutsch-bitte/actions/workflows/pruefung.yml)

Browser-Erweiterung für Firefox auf dem Rechner und auf Android, die gegenderte
Formen auf Webseiten in Standarddeutsch umschreibt. Aus »Liebe Leser\*innen,
jede:r Kolleg:in ist eingeladen« wird »Liebe Leser, jeder Kollege ist
eingeladen«. Dazu kommen Regeln, die nichts mit Gendern zu tun haben, etwa
»zu Weihnachten« statt »an Weihnachten«.

Die Erweiterung arbeitet vollständig im Browser. Sie überträgt keine Daten und
lädt nichts nach.

## Installieren

**[Hochdeutsch bitte bei addons.mozilla.org](https://addons.mozilla.org/de/firefox/addon/hochdeutsch-bitte/)**

Die Seite in Firefox öffnen und »Zu Firefox hinzufügen« wählen, auf dem
Rechner ab Firefox 140, auf Android ab Firefox 142. Neue Versionen holt sich
Firefox danach von selbst.

## Was umgeschrieben wird

| Gruppe | Beispiele | Ergebnis |
| --- | --- | --- |
| Substantive mit Sonderzeichen | Leser\*innen, Kolleg:in, Bürger_innen, LehrerInnen, Schüler/-innen, Lehrer(innen) | Leser, Kollege, Bürger, Lehrer, Schüler, Lehrer |
| Paarformen bei Artikeln und Pronomen | der\*die, jede:r, ein/e, er/sie, seine/ihre, Angestellte\*r | der, jeder, ein, er, seine, Angestellter |
| Doppelnennungen | Bürgerinnen und Bürger, die Ärztin oder der Arzt, Kundin/Kunde | Bürger, der Arzt, Kunde |
| Partizipformen | Studierende, Mitarbeitende, Teilnehmende, Radfahrende, Studierendenwerk | Studenten, Mitarbeiter, Teilnehmer, Radfahrer, Studentenwerk |
| Feiertage | an Weihnachten, an Ostern, an Silvester, an Karfreitag | zu Weihnachten, zu Ostern, zu Silvester, am Karfreitag |
| Jahreszahlen | in 2024, in 2023 und 2024 | im Jahr 2024, in den Jahren 2023 und 2024 |
| Eigene Ersetzungen | frei wählbare Wortpaare | |

Jede Gruppe lässt sich in den Einstellungen einzeln abschalten. Die eigenen
Ersetzungen laufen zuerst und haben damit Vorrang: Wer »Lehrende« lieber als
»Dozenten« liest statt als »Lehrer«, trägt das Wortpaar selbst ein.

Partizipformen werden nur ersetzt, wenn sie in der Wortliste in
`src/regeln.js` stehen (rund 120 Einträge, dazu Zusammensetzungen wie
Lehramtsstudierende). Eingebürgerte Wörter bleiben, wie sie sind: Vorsitzende,
Reisende, Auszubildende, Alleinerziehende, Anwesende. Ebenso bleibt eine
bestimmte Frau stehen (»die Studierende Anna Müller«, »Sie ist Studierende«).

Bei den Feiertagen stehen Feste mit »zu« (Weihnachten, Ostern, Pfingsten,
Silvester, Neujahr, Allerheiligen, Fasching …) und einzelne Tage mit »am«
(Heiligabend, Karfreitag, Ostersonntag, Aschermittwoch …). Gehört das »an« zu
einem Verb oder Substantiv, bleibt es stehen: »an Weihnachten denken«,
»Erinnerungen an Ostern«, »das Schöne an Weihnachten«.

»in 2024« ist eine Übernahme aus dem Englischen; im Deutschen steht die
Jahreszahl allein oder mit »im Jahr«. Weil »in 2024« auf englischen Seiten
richtig ist, greift die Regel nur in deutschem Text: Sie zählt deutsche und
englische Wörter im Umfeld und richtet sich sonst nach der Sprachangabe der
Seite. Mengen bleiben stehen (»in 2000 Metern Höhe«, »in 2024 Fällen«).

Das Regelwerk beachtet dabei die Grammatik, soweit sie sich aus dem Umfeld
ablesen lässt:

- Mehrzahlformen je nach Wort: Leser, Kollegen, Ärzte, Autoren, Chefs
- Dativ Mehrzahl: »mit den Leser\*innen« wird »mit den Lesern«
- schwach gebeugte Wörter: »mit dem\*der Kolleg\*in« wird »mit dem Kollegen«
- Genitiv: »des\*der Autor\*in« wird »des Autors«
- Zusammensetzungen: Leser\*innenbrief wird Leserbrief, Ärzt:innenkammer wird Ärztekammer
- feminine Begleiter: »eine gute Lehrer\*in« wird »ein guter Lehrer«

Eingabefelder, Editoren und Quelltext (`<code>`, `<pre>`) bleiben unangetastet,
damit sich nichts ändert, was man selbst schreibt oder abschickt.

## Bedienung

- **Symbol in der Leiste**: zeigt, wie viele Stellen auf der Seite geändert wurden.
- **Aufklappfenster**: ein- und ausschalten, die aktuelle Website ausnehmen,
  Änderungen markieren.
- **Änderungen markieren**: unterstreicht geänderte Stellen und zeigt beim
  Überfahren oder Antippen das Original. Zum Prüfen der Regeln gedacht.
- **Einstellungen**: Regelgruppen, eigene Ersetzungen, ausgenommene Websites
  und ein Feld zum Ausprobieren.

Auf Android gibt es keine Symbolleiste. Dort stehen Symbol und Zähler im Menü
von Firefox unter »Erweiterungen«; Antippen öffnet das Aufklappfenster.

## Zum Testen in Firefox laden

1. `about:debugging#/runtime/this-firefox` öffnen.
2. »Temporäres Add-on laden …« wählen und die Datei `manifest.json` aus diesem
   Ordner öffnen.
3. Eine Seite mit gegenderten Texten neu laden.

Ein temporäres Add-on bleibt bis zum Beenden von Firefox geladen. Nach
Änderungen am Code genügt »Neu laden« auf derselben Seite. Vorausgesetzt wird
Firefox 140 oder neuer, auf Android Firefox 142 oder neuer.

### Auf einem Android-Gerät

Zum Ausprobieren lädt `test/android.py` die Erweiterung vom Rechner aus in
Firefox auf dem Handy. Gebraucht werden Python und `adb` aus den
Android-Plattform-Tools.

1. In den Entwickleroptionen des Handys »USB-Debugging« einschalten, in den
   Einstellungen von Firefox (Abschnitt »Erweitert«) »Externes Debugging über
   USB«.
2. Handy per USB anschließen und die Nachfrage bestätigen.
3. `python test/android.py` starten. Auch ein Emulator aus Android Studio geht.

Beim Beenden von Firefox ist die Erweiterung wieder weg.

## Grenzen

Deutsch lässt sich nicht fehlerfrei mit Mustern umschreiben. Bekannte Schwächen:

- Der Fall wird am Artikel und an der Präposition davor erkannt. Fehlt beides
  (»Wir helfen Leser\*innen«), bleibt die Grundform stehen (»Wir helfen Leser«
  statt »Lesern«).
- Bei femininem Artikel ohne Präposition (»Wir suchen eine Entwickler\*in«)
  wird der Nominativ angenommen (»ein Entwickler«).
- Relativpronomen und weitere Bezüge auf das Wort (»die Leser\*in, die …«)
  werden nicht angepasst.
- In Zusammensetzungen ist das Fugenelement geraten, wo es keine Regel gibt.
- Partizipformen am Satzanfang vor einem Substantiv gelten als Adjektiv und
  bleiben stehen (»Teilnehmende Schulen«, »Pflegende Angehörige«), auch wenn
  ausnahmsweise das Substantiv gemeint ist (»Studierende Berlins«).
- »den Studierenden« wird als Dativ Mehrzahl gelesen, »als Studierende« als
  Mehrzahl.
- Bei den Feiertagen bleibt »an« im Zweifel stehen: Steht im selben Teilsatz
  ein Verb wie denken, glauben, mögen oder verdienen, wird nicht ersetzt, auch
  wenn die Zeitangabe gemeint ist (»Wir mögen an Weihnachten keinen Trubel«).
- »in 2024« bleibt stehen, wenn ein großgeschriebenes Wort folgt, weil die Zahl
  dann eine Menge sein kann (»in 2024 Fällen«). Damit bleibt auch »Wir haben
  in 2024 Kunden gewonnen« unverändert.
- Texte in Attributen (Tooltips, Platzhalter) und im Shadow-DOM werden noch
  nicht umgeschrieben.

Falsch umgeschriebene Stellen bitte als
[Issue](https://github.com/NobseVomBerg/Hochdeutsch-bitte/issues) melden, am
besten mit dem Originalsatz. Er wird dann zum Testfall.

## Entwicklung

```
manifest.json            Manifest V3
src/regeln.js            Regelwerk, reine Textfunktionen
src/inhalt.js            Content-Script: Textknoten umschreiben, Seite beobachten
src/hintergrund.js       Einstellungen ausgeben, Zähler am Symbol
src/einstellungen.js     Vorgaben, Laden und Speichern
src/popup/               Aufklappfenster
src/optionen/            Einstellungsseite
test/faelle.js           Testfälle für das Regelwerk
test/android.py          Erweiterung in Firefox auf einem Android-Gerät laden
test/korpus_holen.py     Praxistest: Texte echter Seiten einsammeln
test/korpus.html         Praxistest: Auswertung im Browser
```

Tests laufen ohne weitere Werkzeuge im Browser: einen einfachen Webserver im
Projektordner starten (`python -m http.server 8765`) und
`http://localhost:8765/test/index.html` öffnen. `test/seite.html` zeigt das
Content-Script auf einer Beispielseite, mit `?markieren` samt Markierung. Mit
Node geht es auch auf der Kommandozeile: `node test/lauf.js`.

Neue Regeln beginnen mit einem Testfall in `test/faelle.js`.

### Praxistest auf echten Seiten

`python test/korpus_holen.py` liest die Startseiten aus
`test/korpus_seiten.txt` samt einiger Unterseiten und legt den sichtbaren Text
in `test/korpus/` ab. `http://localhost:8765/test/korpus.html` lässt das
Regelwerk darüberlaufen und zeigt zwei Listen: jede Änderung mit Häufigkeit
und Umfeld, und verdächtige Formen, die stehen geblieben sind. Die Texte
gehören den jeweiligen Websites; `test/korpus/` steht in `.gitignore`.

### Automatische Prüfung

Bei jedem Hochladen nach GitHub laufen die Regeltests und Mozillas
Prüfwerkzeug (`.github/workflows/pruefung.yml`). Der Lauf legt das fertige
Paket als Artefakt »hochdeutsch-bitte-« samt Versionsnummer ab: unter
[Actions](https://github.com/NobseVomBerg/Hochdeutsch-bitte/actions) den
letzten Lauf öffnen und unten herunterladen. Lokal ist dafür kein Node nötig.

### Versionen

Die Versionsnummer steht in `manifest.json` und `package.json`, die Änderungen
je Version in [CHANGELOG.md](CHANGELOG.md). Eine Versionsmarke legt bei GitHub
ein [Release](https://github.com/NobseVomBerg/Hochdeutsch-bitte/releases) mit
dem geprüften Paket an:

```
git tag v0.4.1
git push origin v0.4.1
```

Die Marke muss zur Version im Manifest passen, und `CHANGELOG.md` braucht
einen Abschnitt dafür; sonst bricht der Lauf ab.

Texte, Bilder und Schrittfolge für den Eintrag bei addons.mozilla.org liegen
in [mozilla/eintrag.md](mozilla/eintrag.md).

Wer das Paket für addons.mozilla.org selbst bauen will, braucht Node und
[web-ext](https://github.com/mozilla/web-ext):

```
npx web-ext lint
npx web-ext build
```

## Geplant

1. Texte in Attributen und im Shadow-DOM
2. Neutralisierungen (Lehrkraft, Redepult) als eigene Gruppe
3. Chrome und Edge

## Lizenz

MIT, siehe [LICENSE](LICENSE). Copyright (c) 2026 NobseVomBerg.
