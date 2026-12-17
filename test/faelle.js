/*
 * Testfälle für das Regelwerk: [Eingabe, erwartete Ausgabe, Optionen?].
 * Läuft im Browser (test/index.html) und in Node (node test/lauf.js).
 */
(function (root) {
  'use strict';

  const gleich = (s) => [s, s];

  const FAELLE = {
    'Sonderzeichen, Mehrzahl': [
      ['Liebe Leser*innen, willkommen.', 'Liebe Leser, willkommen.'],
      ['Die Bürger:innen wählen.', 'Die Bürger wählen.'],
      ['Alle Kolleg_innen sind da.', 'Alle Kollegen sind da.'],
      ['Die StudentInnen protestieren.', 'Die Studenten protestieren.'],
      ['Wir suchen Entwickler/-innen.', 'Wir suchen Entwickler.'],
      ['Viele Ärzt*innen warnen.', 'Viele Ärzte warnen.'],
      ['Die Autor*innen lesen.', 'Die Autoren lesen.'],
      ['Unsere Kund*innen sind zufrieden.', 'Unsere Kunden sind zufrieden.'],
      ['Expert*innen und Journalist*innen berichten.', 'Experten und Journalisten berichten.'],
      ['Lehrer(innen) und Schüler/innen', 'Lehrer und Schüler'],
      ['Kolleg(inn)en und Kollegen/-innen', 'Kollegen und Kollegen'],
      ['Pilot*innen und Ingenieur*innen', 'Piloten und Ingenieure'],
      ['Biolog:innen, Psycholog:innen', 'Biologen, Psychologen'],
      ['Jüd*innen und Französ*innen', 'Juden und Franzosen'],
      ['Die Bäuer*innen protestieren.', 'Die Bauern protestieren.'],
      ['Chef*innen und Zuwander*innen', 'Chefs und Zuwanderer'],
      ['Die Beamt*innen streiken.', 'Die Beamten streiken.'],
      ['Wir suchen Mitarbeiter*innen.', 'Wir suchen Mitarbeiter.'],
      ['Sportler·innen und Politiker•innen', 'Sportler und Politiker'],
      ['LESER*INNEN UND AUTOR:INNEN', 'LESER UND AUTOREN'],
      ['SPD-Wähler*innen', 'SPD-Wähler'],
      ['Die Mitglieder*innen und Gäst*innen', 'Die Mitglieder und Gäste'],
    ],
    'Sonderzeichen, Dativ Mehrzahl': [
      ['mit den Leser*innen sprechen', 'mit den Lesern sprechen'],
      ['von Nutzer:innen gemeldet', 'von Nutzern gemeldet'],
      ['Wir danken allen Unterstützer*innen.', 'Wir danken allen Unterstützern.'],
      ['mit vielen Freund*innen', 'mit vielen Freunden'],
      ['bei Ärzt*innen und Pfleger*innen', 'bei Ärzten und Pflegern'],
      ['für die Leser*innen', 'für die Leser'],
      ['die Meinung der Leser*innen', 'die Meinung der Leser'],
      ['Das gefällt unseren Besucher:innen.', 'Das gefällt unseren Besuchern.'],
      ['Gespräche mit 20 Teilnehmer*innen', 'Gespräche mit 20 Teilnehmern'],
      ['ein Team aus Entwickler*innen, Designer*innen und Tester*innen',
        'ein Team aus Entwicklern, Designern und Testern'],
      ['Wir suchen Entwickler*innen, Designer*innen und Tester*innen.',
        'Wir suchen Entwickler, Designer und Tester.'],
    ],
    'Sonderzeichen, Zusammensetzungen': [
      ['Der Leser*innenbrief', 'Der Leserbrief'],
      ['die Student*innenvertretung', 'die Studentenvertretung'],
      ['Bürger*innen-Dialog', 'Bürger-Dialog'],
      ['die Ärzt:innenkammer', 'die Ärztekammer'],
      ['im Freund*innenkreis', 'im Freundeskreis'],
      ['das LehrerInnenzimmer', 'das Lehrerzimmer'],
    ],
    'Sonderzeichen, Einzahl': [
      ['Jede*r Schüler*in bekommt ein Heft.', 'Jeder Schüler bekommt ein Heft.'],
      ['Der*die Lehrer*in erklärt.', 'Der Lehrer erklärt.'],
      ['ein*e Kolleg*in', 'ein Kollege'],
      ['Wir suchen eine*n Entwickler*in.', 'Wir suchen einen Entwickler.'],
      ['mit dem*der Kolleg*in', 'mit dem Kollegen'],
      ['für den*die Student*in', 'für den Studenten'],
      ['die Rechte des*der Autor*in', 'die Rechte des Autors'],
      ['als Expert:in', 'als Experte'],
      ['Sehr geehrte*r Kund*in', 'Sehr geehrter Kunde'],
      ['Lehrer/in gesucht', 'Lehrer gesucht'],
      ['Ein FreundIn hilft.', 'Ein Freund hilft.'],
      ['Der/die Beamt*in prüft.', 'Der Beamte prüft.'],
      ['ein*e Beamt*in', 'ein Beamter'],
      ['Zahnärzt:in und Rechtsanwält:in', 'Zahnarzt und Rechtsanwalt'],
    ],
    'Sonderzeichen, femininer Begleiter': [
      ['Die Ärzt*in kommt.', 'Der Arzt kommt.'],
      ['für die Leser*in', 'für den Leser'],
      ['eine gute Lehrer*in', 'ein guter Lehrer'],
      ['mit der Kund*in', 'mit dem Kunden'],
      ['zur Ärzt*in', 'zum Arzt'],
      ['die Meinung einer Leser*in', 'die Meinung eines Lesers'],
      ['ohne die neue Kolleg:in', 'ohne den neuen Kollegen'],
    ],
    'Paarformen': [
      ['jede/r', 'jeder'],
      ['Jede:r Einzelne zählt.', 'Jeder Einzelne zählt.'],
      ['ein/e gute/r Freund', 'ein guter Freund'],
      ['keine*r', 'keiner'],
      ['Wenn er/sie kommt, bringt sie*er seine/ihre Tasche.', 'Wenn er kommt, bringt er seine Tasche.'],
      ['die/der Vorsitzende', 'der Vorsitzende'],
      ['Angestellte*r und Abgeordnete_n', 'Angestellter und Abgeordneten'],
      ['jedeR und einE', 'jeder und ein'],
      ['man/frau', 'man'],
      ['jede und jeder Einzelne', 'jeder Einzelne'],
      ['eine(r) von uns', 'einer von uns'],
      ['Liebe*r Leser*in', 'Lieber Leser'],
      ['dem/der Betroffenen', 'dem Betroffenen'],
    ],
    'Doppelnennungen': [
      ['Bürgerinnen und Bürger', 'Bürger'],
      ['Liebe Kolleginnen und Kollegen,', 'Liebe Kollegen,'],
      ['mit den Schülerinnen und Schülern', 'mit den Schülern'],
      ['Ärztinnen und Ärzte', 'Ärzte'],
      ['Lehrer und Lehrerinnen', 'Lehrer'],
      ['Liebe Leserinnen, liebe Leser', 'Liebe Leser'],
      ['alle Schülerinnen und alle Schüler', 'alle Schüler'],
      ['Die Lehrerin oder der Lehrer entscheidet.', 'Der Lehrer entscheidet.'],
      ['eine Ärztin oder ein Arzt', 'ein Arzt'],
      ['Kundin/Kunde', 'Kunde'],
      ['Arzt/Ärztin', 'Arzt'],
      ['jede Schülerin und jeder Schüler', 'jeder Schüler'],
      ['Liebe Leserin, lieber Leser', 'Lieber Leser'],
      ['Zuwanderinnen und Zuwanderer', 'Zuwanderer'],
      ['Bäuerinnen und Bauern sowie Jüdinnen und Juden', 'Bauern sowie Juden'],
      ['Wir danken den Kundinnen und Kunden.', 'Wir danken den Kunden.'],
      ['der Lehrer oder die Lehrerin', 'der Lehrer'],
    ],
    'Bleibt unverändert': [
      gleich('Mein Profil bei LinkedIn'),
      gleich('Der Check-in und das Plug-in'),
      gleich('außen/innen'),
      gleich('Die Lehrerin kommt.'),
      gleich('Der Parameter user_in und sign_in'),
      gleich('Frage(n) und Kind(er)'),
      gleich('der/die/das'),
      gleich('Berlin oder Berliner'),
      gleich('Lehrerinnen und Schüler'),
      gleich('Die Königin und der König'),
      gleich('Sehr geehrte Damen und Herren'),
      gleich('Die Schülerinnen der Klasse'),
      gleich('Tempo in km/h und m/s'),
      gleich('Termin: in zwei Wochen'),
      gleich('und/oder'),
      gleich('https://example.org/Leser:innen'),
      gleich('Preis/Leistung, Ein-/Ausgang, Vater/Mutter, Mo/Di'),
      gleich('Uhrzeit: 12:30, Verhältnis 3:1, Datei_name, *wichtig*'),
      gleich('Der Lehrer (in Teilzeit) und die Schüler (innen wie außen)'),
      gleich('Er oder sie gewinnt. Der oder die Täter flohen.'),
      gleich('Medizin oder Mediziner, Termin und Termine'),
    ],
    'Eigene Ersetzungen': [
      ['Die Studierenden und studierende Eltern', 'Die Studenten und studierende Eltern',
        { eigene: [{ von: 'Studierenden', nach: 'Studenten', wort: true }] }],
      ['Das Handy klingelt. handy', 'Das Mobiltelefon klingelt. mobiltelefon',
        { eigene: [{ von: 'handy', nach: 'mobiltelefon', wort: true }] }],
    ],
    'Gruppen abschaltbar': [
      ['Bürgerinnen und Bürger, Leser*innen', 'Bürgerinnen und Bürger, Leser',
        { gruppen: { doppel: false } }],
      ['jede*r Leser*in', 'jede*r Leser*in', { gruppen: { zeichen: false, paare: false } }],
    ],
    'Text davor (anderer Knoten)': [
      ['Leser*innen', 'Lesern', { vorher: 'Wir sprechen mit den ' }],
      ['Kolleg*in', 'Kollegen', { vorher: 'ein Brief von dem ' }],
    ],
  };

  function pruefen(HDB) {
    const ergebnis = { gesamt: 0, fehler: [] };
    for (const [gruppe, liste] of Object.entries(FAELLE)) {
      for (const [eingabe, erwartet, optionen] of liste) {
        ergebnis.gesamt++;
        let ist;
        try {
          ist = HDB.umschreiben(eingabe, optionen).text;
        } catch (e) {
          ist = 'FEHLER: ' + e.message;
        }
        if (ist !== erwartet) ergebnis.fehler.push({ gruppe, eingabe, erwartet, ist });
      }
    }
    // Die Spur der Änderungen muss zum neuen Text passen.
    const spur = HDB.umschreiben('Der*die Lehrer*in und die Bürgerinnen und Bürger');
    ergebnis.gesamt++;
    const teile = spur.stellen.map((s) => spur.text.slice(s.start, s.ende) + '<' + s.original);
    const soll = 'Der<Der*die|Lehrer<Lehrer*in|Bürger<Bürgerinnen und Bürger';
    if (teile.join('|') !== soll) {
      ergebnis.fehler.push({ gruppe: 'Spur', eingabe: spur.text, erwartet: soll, ist: teile.join('|') });
    }
    return ergebnis;
  }

  root.HDBTest = { FAELLE, pruefen };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.HDBTest;
})(typeof globalThis !== 'undefined' ? globalThis : this);
