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
    'Partizipformen, Mehrzahl': [
      ['Die Studierenden protestieren.', 'Die Studenten protestieren.'],
      ['Liebe Studierende, liebe Mitarbeitende', 'Liebe Studenten, liebe Mitarbeiter'],
      ['Informationen für Studierende und Lehrende', 'Informationen für Studenten und Lehrer'],
      ['Wir danken allen Mitarbeitenden.', 'Wir danken allen Mitarbeitern.'],
      ['von Teilnehmenden gemeldet', 'von Teilnehmern gemeldet'],
      ['die Meinung der Mitarbeitenden', 'die Meinung der Mitarbeiter'],
      ['Wir helfen den Nutzenden.', 'Wir helfen den Nutzern.'],
      ['viele Forschende und Dozierende', 'viele Forscher und Dozenten'],
      ['Wir suchen neue Mitarbeitende.', 'Wir suchen neue Mitarbeiter.'],
      ['für alle Mitarbeitenden', 'für alle Mitarbeiter'],
      ['mit vielen Teilnehmenden', 'mit vielen Teilnehmern'],
      ['sämtliche Mitarbeitenden', 'sämtliche Mitarbeiter'],
      ['unsere Mitarbeitenden und unseren Mitarbeitenden', 'unsere Mitarbeiter und unseren Mitarbeitern'],
      ['die Zahl Studierender', 'die Zahl der Studenten'],
      ['die Sorgen vieler Studierender', 'die Sorgen vieler Studenten'],
      ['Lehramtsstudierende und Radfahrende', 'Lehramtsstudenten und Radfahrer'],
      ['zu Fuß Gehende und Rad Fahrende', 'Fußgänger und Radfahrer'],
      ['Zuschauende, Besuchende und Anwohnende', 'Zuschauer, Besucher und Anwohner'],
      ['Liebe Teilnehmende, liebe Kolleg*innen', 'Liebe Teilnehmer, liebe Kollegen'],
    ],
    'Partizipformen, Einzahl': [
      ['Jeder Studierende erhält einen Ausweis.', 'Jeder Student erhält einen Ausweis.'],
      ['Ein Mitarbeitender berichtet.', 'Ein Mitarbeiter berichtet.'],
      ['mit einem Studierenden', 'mit einem Studenten'],
      ['die Rechte eines Mitarbeitenden', 'die Rechte eines Mitarbeiters'],
      ['für den Studierenden', 'für den Studenten'],
      ['vom Mitarbeitenden', 'vom Mitarbeiter'],
      ['Jede*r Studierende', 'Jeder Student'],
      ['ein*e Studierende*r', 'ein Student'],
      ['der*die Teilnehmende', 'der Teilnehmer'],
      ['Er ist Studierender der Informatik.', 'Er ist Student der Informatik.'],
      ['Keinem Mitarbeitenden wurde gekündigt.', 'Keinem Mitarbeiter wurde gekündigt.'],
    ],
    'Partizipformen, Zusammensetzungen': [
      ['das Studierendenwerk und der Studierendenausweis', 'das Studentenwerk und der Studentenausweis'],
      ['die Teilnehmendenliste', 'die Teilnehmerliste'],
      ['Studierenden-Vertretung', 'Studenten-Vertretung'],
      ['das Mitarbeitendengespräch', 'das Mitarbeitergespräch'],
    ],
    'Aus dem Praxistest': [
      // weiche Trennstellen (\u00ad) mitten im Wort
      ['Die Po\u00adli\u00adzis\u00adt:in\u00adnen und ihre Kol\u00adle\u00adg:in\u00adnen',
        'Die Polizisten und ihre Kollegen'],
      ['Ansprech\u00adpartner*innen vor Ort', 'Ansprechpartner vor Ort'],
      ['alle Bür\u00adge\u00adrin\u00adnen und Bür\u00adger', 'alle Bürger'],
      gleich('Am Don\u00adners\u00adtag ist Wo\u00adchen\u00admarkt.'),
      // Wortformen
      ['Uigur*innen und Jesid:innen', 'Uiguren und Jesiden'],
      ['Beratung Studierender mit Behinderungen', 'Beratung der Studenten mit Behinderungen'],
      ['Als Studierender zahlt er weniger.', 'Als Student zahlt er weniger.'],
      ['Betroffene, das Umfeld, Helfende.', 'Betroffene, das Umfeld, Helfer.'],
      ['ein Gesetz, durch das Forschenden der Zugang erleichtert wird',
        'ein Gesetz, durch das Forschern der Zugang erleichtert wird'],
      ['ein Mofa, das Radfahrende unterstützt', 'ein Mofa, das Radfahrer unterstützt'],
      ['Die Spielenden lösen das Rätsel.', 'Die Spieler lösen das Rätsel.'],
      ['Oft sind die Anrufenden nicht allein.', 'Oft sind die Anrufer nicht allein.'],
      ['Rentner, Geringverdienende und Familien', 'Rentner, Geringverdiener und Familien'],
      ['dem/der Bundestagspräsident/in gemeldet', 'dem Bundestagspräsidenten gemeldet'],
      ['den Rentnern und Pensionär*innen', 'den Rentnern und Pensionären'],
      // feste Wendungen sind keine Präposition zum Substantiv
      ['vor allem Geringverdiener*innen zahlen mehr', 'vor allem Geringverdiener zahlen mehr'],
      ['unter anderem Lehrer*innen und Schüler:innen', 'unter anderem Lehrer und Schüler'],
      ['Bis zu 100 Teilnehmer*innen kamen.', 'Bis zu 100 Teilnehmer kamen.'],
      ['Nach wie vor fehlen Erzieher*innen; nach wie vor Leser:innen', 'Nach wie vor fehlen Erzieher; nach wie vor Leser'],
      // bleibt
      gleich('die privat und professionell Pflegenden'),
      gleich('ehrenamtlich Helfende und beruflich Pendelnde'),
      gleich('2019_4_Alles_in_Allem.pdf'),
      gleich('Baden-WürttembergIn eigener Sache'),
      gleich('Hörerinnen und Leser'),
      gleich('Asylsuchende und Schutzsuchende'),
      gleich('die Leitende Redakteurin'),
      gleich('Die Miete steigt zum Mietende.'),
    ],
    'Partizipformen, bleibt unverändert': [
      gleich('Die Vorsitzende begrüßt die Reisenden.'),
      gleich('Alleinerziehende und Auszubildende'),
      gleich('Pflegende Angehörige brauchen Hilfe.'),
      gleich('Teilnehmende Schulen'),
      gleich('die studierende Mutter und forschende Unternehmen'),
      gleich('Die Studierende Anna Müller'),
      gleich('Sie ist Studierende im dritten Semester.'),
      gleich('am Wochenende und zum Mietende'),
      gleich('das Spielende'),
      gleich('Zunehmende Gewalt und steigende Preise'),
      gleich('Leidtragende sind die Kunden.'),
      gleich('Stellvertretende Vorsitzende'),
      gleich('Am Abend senden wir die Spende.'),
    ],
    'Feiertage': [
      ['An Weihnachten fahren wir zu den Eltern.', 'Zu Weihnachten fahren wir zu den Eltern.'],
      ['Was machst du an Ostern?', 'Was machst du zu Ostern?'],
      ['an Weihnachten und an Silvester', 'zu Weihnachten und zu Silvester'],
      ['Die Läden sind an Pfingsten und Neujahr geschlossen.',
        'Die Läden sind zu Pfingsten und Neujahr geschlossen.'],
      ['An Heiligabend und an Karfreitag', 'Am Heiligabend und am Karfreitag'],
      ['an Christi Himmelfahrt und an Silvesterabend', 'zu Christi Himmelfahrt und am Silvesterabend'],
      ['wie jedes Jahr an Weihnachten 2025', 'wie jedes Jahr zu Weihnachten 2025'],
      ['Ich denke, an Weihnachten schneit es.', 'Ich denke, zu Weihnachten schneit es.'],
      ['Auch an Neujahr bleibt das Bad offen.', 'Auch zu Neujahr bleibt das Bad offen.'],
      ['Er rief an Weihnachten an.', 'Er rief zu Weihnachten an.'],
      ['Besonders an Weihnachten ist die Kirche voll.', 'Besonders zu Weihnachten ist die Kirche voll.'],
      ['An Fasching wird gefeiert, an Aschermittwoch ist alles vorbei.',
        'Zu Fasching wird gefeiert, am Aschermittwoch ist alles vorbei.'],
      ['Ostern', 'Ostern', { vorher: 'Viele denken schon an ' }],
    ],
    'Feiertage, bleibt unverändert': [
      gleich('Ich denke gern an Weihnachten.'),
      gleich('weil sie sich an Ostern erinnert'),
      gleich('An Weihnachten denke ich oft.'),
      gleich('Das Schöne an Weihnachten ist die Ruhe.'),
      gleich('Was mir an Weihnachten gefällt'),
      gleich('Er glaubt nicht mehr an Weihnachten.'),
      gleich('Erinnerungen an Ostern'),
      gleich('Mir gefällt vieles an Weihnachten nicht.'),
      gleich('bis an Weihnachten heran'),
      gleich('an den Weihnachtstagen und an Ostermärkten'),
      gleich('Wir fahren zu Ostern an die See.'),
      gleich('Kritik an Halloween wird lauter.'),
      gleich('Der Brief an Silvester Meier'),
      gleich('Viele Geschäfte verdienen an Weihnachten am meisten.'),
      gleich('Das Paket kommt an. Weihnachten naht.'),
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
      ['Studierende und Leser*innen', 'Studierende und Leser', { gruppen: { partizip: false } }],
      ['an Ostern mit Leser*innen', 'an Ostern mit Lesern', { gruppen: { feiertage: false } }],
      // die eigene Liste hat Vorrang vor den eingebauten Regeln
      ['Lehrende und Studierende', 'Dozenten und Studenten',
        { eigene: [{ von: 'Lehrende', nach: 'Dozenten', wort: true }] }],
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
