# Eintrag bei addons.mozilla.org

Alles, was beim Einreichen in die Formulare gehört: Schrittfolge, Texte zum
Kopieren und die Bilder aus diesem Ordner. Die Schrittfolge folgt Mozillas
Anleitung (Stand Dezember 2026); Beschriftungen auf den Formularen können
leicht abweichen.

## Schritt für Schritt

1. Paket holen: auf der
   [Release-Seite](https://github.com/NobseVomBerg/Hochdeutsch-bitte/releases)
   die Datei `hochdeutsch_bitte-<Version>.zip` der neuesten Version
   herunterladen. Nicht entpacken.
2. Unter <https://addons.mozilla.org/developers/> mit einem Mozilla-Konto
   anmelden und »Neues Add-on einreichen« wählen. Beim ersten Mal sind
   Mozillas Richtlinien und die Entwicklervereinbarung zu bestätigen.
3. Vertriebsweg: »Auf dieser Website«.
4. Datei hochladen. Die automatische Prüfung sollte ohne Fehler durchlaufen;
   dieselbe Prüfung läuft schon bei GitHub.
5. Plattformen: Firefox für den Rechner und ab Version 0.5.0 auch Firefox für
   Android. Beides steht im Manifest. Bei älteren Versionen Android abwählen.
6. Frage nach Quelltext: Nein. Der Code liegt unverändert im Paket, ohne
   Verkleinerung und ohne Bauschritt.
7. Angaben zum Add-on aus den Abschnitten unten übernehmen.
8. Lizenz: MIT.
9. Datenschutzerklärung: nicht ankreuzen. Die Erweiterung sendet keine Daten.
10. Hinweise für die Prüfer aus dem Abschnitt unten einfügen.
11. Absenden. Danach auf der Seite des Add-ons Bilder und Symbol hochladen.

Mit dem ersten Hochladen wird die Add-on-Kennung
`hochdeutsch-bitte@extension` endgültig. Name, Texte und Bilder lassen sich
später jederzeit ändern.

## Neue Version nachreichen

Gibt es den Eintrag schon, etwa mit Version 0.4.2, bleibt er mit allen Texten
und Bildern bestehen. Es kommt nur ein Paket dazu:

1. Paket der neuen Version von der
   [Release-Seite](https://github.com/NobseVomBerg/Hochdeutsch-bitte/releases)
   herunterladen. Nicht entpacken.
2. Unter <https://addons.mozilla.org/de/developers/addons> bei der Erweiterung
   »Neue Version« wählen. Steht dort nur »Fortsetzen«, ist die erste
   Einreichung noch nicht abgeschlossen.
3. Datei auswählen und die Prüfung abwarten. Bei »Mit welchen Anwendungen ist
   diese Version kompatibel?« ist ab 0.5.0 auch »Firefox für Android« angehakt.
   Mozilla liest das aus dem Manifest, das Häkchen lässt sich dort nicht ändern.
4. »Müssen Sie Quelltext einreichen?«: Nein.
5. Bei »Versionshinweise« den Abschnitt aus `CHANGELOG.md` einfügen und mit
   »Version übermitteln« abschließen.

Wartet die vorige Version noch auf ihre Überprüfung, ersetzt die neue sie.

## Sprache des Eintrags

Die Erweiterung ist nur für deutsche Texte gedacht; der Eintrag ist deshalb
durchgehend deutsch. Die Texte unten gehören in die Felder, die das Formular
anbietet, auch wenn sie dort als »Englisch« oder »Standardsprache«
überschrieben sind. Eine zweite Sprachfassung gibt es nicht.

## Name

```
Hochdeutsch bitte
```

## Kurzbeschreibung (höchstens 250 Zeichen)

```
Schreibt Gendersprache auf Webseiten in Standarddeutsch um: Aus „Leser*innen“, „Bürger:innen“ und „Studierende“ wird „Leser“, „Bürger“ und „Studenten“. Erkennt Genderstern, Doppelpunkt, Binnen-I und Doppelnennungen. Überträgt keine Daten.
```

## Beschreibung

```
Hochdeutsch bitte schreibt gegenderte Formen auf Webseiten beim Lesen in Standarddeutsch um. Die Seite selbst bleibt, wie sie ist; geändert wird nur, was in Ihrem Browser angezeigt wird.

**Was umgeschrieben wird**

- Genderstern, Doppelpunkt, Unterstrich, Binnen-I, Schrägstrich: Leser*innen, Kolleg:in, Bürger_innen, LehrerInnen, Schüler/-innen → Leser, Kollege, Bürger, Lehrer, Schüler
- Paarformen: der*die, jede:r, ein/e, er/sie → der, jeder, ein, er
- Doppelnennungen: Bürgerinnen und Bürger, die Ärztin oder der Arzt → Bürger, der Arzt
- Partizipformen: Studierende, Mitarbeitende, Teilnehmende → Studenten, Mitarbeiter, Teilnehmer
- Feiertage: an Weihnachten, an Ostern → zu Weihnachten, zu Ostern
- Jahreszahlen: in 2024 → im Jahr 2024
- Eigene Wortpaare, die Sie selbst festlegen

Jede Gruppe lässt sich einzeln abschalten.

**Mit Blick auf die Grammatik**

Die Erweiterung tauscht nicht nur Zeichen aus. Sie bildet die passende Mehrzahl (Kollegen, Ärzte, Autoren), setzt den Dativ („mit den Lesern“) und den Genitiv („des Autors“) und löst Zusammensetzungen auf (Leser*innenbrief → Leserbrief, Studierendenwerk → Studentenwerk).

Eingebürgerte Wörter bleiben stehen: Vorsitzende, Reisende, Auszubildende. Ebenso eine bestimmte Frau („die Studierende Anna Müller“) und Wendungen wie „an Weihnachten denken“.

**Bedienung**

- Das Symbol zeigt, wie viele Stellen auf der Seite geändert wurden. Auf Android steht es im Menü unter „Erweiterungen“.
- Einzelne Websites lassen sich ausnehmen.
- „Änderungen markieren“ unterstreicht geänderte Stellen und zeigt beim Überfahren oder Antippen das Original.
- Eingabefelder, Editoren und Quelltext bleiben unangetastet: Was Sie selbst schreiben oder abschicken, wird nie verändert.

**Datenschutz**

Die Erweiterung arbeitet vollständig im Browser. Sie überträgt keine Daten, lädt nichts nach und braucht kein Konto. Die Einstellungen bleiben auf Ihrem Gerät.

**Grenzen**

Deutsch lässt sich nicht fehlerfrei mit Regeln umschreiben. Fehlen Artikel und Präposition, ist der Fall nicht erkennbar („Wir helfen Leser*innen“ wird „Wir helfen Leser“). Im Zweifel lässt die Erweiterung eine Stelle lieber unverändert, als sie falsch umzuschreiben.

**Quelltext und Fehlermeldungen**

Der Quelltext steht unter der MIT-Lizenz auf GitHub: https://github.com/NobseVomBerg/Hochdeutsch-bitte

Falsch umgeschriebene Stellen bitte dort als Issue melden, am besten mit dem Originalsatz.
```

## Kategorie

»Sprachunterstützung« (Language Support), keine zweite.

## Support

- Support-Website: `https://github.com/NobseVomBerg/Hochdeutsch-bitte/issues`
- Homepage: `https://github.com/NobseVomBerg/Hochdeutsch-bitte`
- Support-E-Mail: keine. Das Feld bleibt leer; der Weg für Rückfragen ist
  allein das GitHub-Repo. Verlangt das Formular wider Erwarten eine Adresse,
  hier nichts erfinden, sondern die Einreichung an dieser Stelle anhalten.

## Hinweise für die Prüfer (auf Englisch)

```
No build step: the package contains the source files as written. No minification, no bundler, no third-party libraries, no remote code, no network requests.

Permissions:
- content script on <all_urls>: the extension rewrites visible text on any page the user reads.
- storage: settings (rule groups, excluded sites, the user's own word pairs), kept in storage.local.
- activeTab: the popup reads the current tab's host name to offer "exclude this site".

How to test: open the options page and use the "Ausprobieren" field, which runs the same rule engine as the content script. Example input:
"Liebe Leser*innen, jede:r Kolleg:in ist eingeladen. Wir danken allen Bürgerinnen und Bürgern und den Studierenden."
Expected output:
"Liebe Leser, jeder Kollege ist eingeladen. Wir danken allen Bürgern und den Studenten."

Input fields, textareas, contenteditable regions, <code> and <pre> are never modified.

Source and tests: https://github.com/NobseVomBerg/Hochdeutsch-bitte
```

## Bilder

Alle 1280 × 800, in echtem Firefox aufgenommen. Die Beispielseite ist
erfunden; umgeschrieben hat sie das Content-Script der Erweiterung.

| Datei | Bildunterschrift |
| --- | --- |
| `bild-1-vorher-nachher.png` | Derselbe Text vorher und nachher. Geänderte Stellen sind hier zur Anschauung unterstrichen. |
| `bild-2-aufklappfenster.png` | Das Symbol zählt die geänderten Stellen; im Aufklappfenster lässt sich die Website ausnehmen. |
| `bild-3-einstellungen.png` | Jede Regelgruppe ist einzeln abschaltbar. |
| `bild-4-eigene-liste.png` | Zum Ausprobieren und für eigene Wortpaare, die Vorrang vor den eingebauten Regeln haben. |

Symbol: `symbol-64.png` (und `symbol-128.png`), mit durchsichtigem
Hintergrund.

Neu aufnehmen, wenn sich die Oberfläche ändert: Webserver im Projektordner
starten (`python -m http.server 8765`), dann `.\mozilla\bilder.ps1`.

## Warnung bei Version 0.4.2 und älter

`KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION`: Die Angabe »überträgt keine
Daten« im Manifest versteht Firefox für Android erst ab Version 142, das
Manifest nannte 140 als Mindestversion. Für Firefox auf dem Rechner ist das
ohne Belang. Ab 0.5.0 nennt das Manifest für Android eigens Version 142.
