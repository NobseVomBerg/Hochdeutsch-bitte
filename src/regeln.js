/*
 * Hochdeutsch bitte – Regelwerk.
 *
 * Reine Textfunktionen ohne Browser-Abhängigkeiten. Die Datei läuft als
 * Content-Script, auf den Einstellungsseiten und in Node (für Tests).
 *
 * Regelgruppen:
 *   paare   – Paarformen bei Artikeln, Pronomen, Adjektiven (der*die, jede:r, ein/e)
 *   doppel  – Doppelnennungen (Bürgerinnen und Bürger, die Ärztin oder der Arzt)
 *   zeichen  – Substantive mit Sonderzeichen (Leser*innen, Kolleg:in, LehrerInnen)
 *   partizip  – Partizipformen aus einer Wortliste (Studierende, Mitarbeitende)
 *   feiertage – »an Weihnachten« → »zu Weihnachten«, »an Karfreitag« → »am Karfreitag«
 *   jahreszahl – »in 2024« → »im Jahr 2024«, nur in deutschem Text
 *   eigene    – Ersetzungsliste des Nutzers, läuft vor allen anderen
 *
 * Deutsch lässt sich nicht fehlerfrei mit Mustern umschreiben. Wo der Fall
 * (Dativ, Genitiv) aus dem Umfeld nicht sicher ablesbar ist, wählt das
 * Regelwerk die häufigere Form.
 */
(function (root) {
  'use strict';

  const R = String.raw;
  const VOR = R`(?<![\p{L}\p{N}])`;
  const NACH = R`(?![\p{L}\p{N}])`;
  const STERN = R`[*_:·•∙‧・⋆∗＊]`;
  const re = (muster) => new RegExp(muster, 'gu');

  const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const istGross = (s) => /^\p{Lu}/u.test(s);
  const wie = (vorlage, s) => (istGross(vorlage) ? gross(s) : s);
  const ohneUmlaut = (s) => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
  const endetAuf = (l, liste) => liste.some((e) => l.endsWith(e));
  const mitGrossVariante = (w) => '[' + w[0].toUpperCase() + w[0] + ']' + w.slice(1);
  const alternativen = (liste) =>
    [...liste].sort((a, b) => b.length - a.length).map(mitGrossVariante).join('|');

  // ---------------------------------------------------------------------
  // Fassung: der Text samt Spur der geänderten Stellen
  // ---------------------------------------------------------------------

  function Fassung(text) {
    this.t = text;
    this.marken = []; // {s, e, o}: Bereich im aktuellen Text und sein Original
  }

  /**
   * Lässt ein Muster über den Text laufen. fn(treffer, text, frei) liefert den
   * Ersatz, null (keine Änderung) oder {s, r}, wenn der Ersatz schon vor dem
   * Treffer beginnen soll (s = neuer Anfang, nicht vor »frei«).
   */
  Fassung.prototype.lauf = function (muster, fn) {
    const t = this.t;
    const aenderungen = [];
    let frei = 0;
    let m;
    muster.lastIndex = 0;
    while ((m = muster.exec(t)) !== null) {
      if (m[0] === '') { muster.lastIndex++; continue; }
      let r = fn(m, t, frei);
      let s = m.index;
      const e = m.index + m[0].length;
      if (r !== null && r !== undefined && typeof r === 'object') { s = r.s; r = r.r; }
      if (r === null || r === undefined || s < frei || r === t.slice(s, e)) {
        muster.lastIndex = m.index + 1; // im Treffer könnte ein anderer stecken
        continue;
      }
      aenderungen.push({ s, e, r });
      frei = e;
    }
    for (let i = aenderungen.length - 1; i >= 0; i--) this.aendere(aenderungen[i]);
  };

  Fassung.prototype.aendere = function (a) {
    const marken = this.marken;
    let i0 = -1;
    let i1 = -1;
    for (let i = 0; i < marken.length; i++) {
      if (marken[i].s < a.e && marken[i].e > a.s) { if (i0 < 0) i0 = i; i1 = i; }
    }
    let von = a.s;
    let bis = a.e;
    let original;
    if (i0 < 0) {
      original = this.t.slice(a.s, a.e);
    } else {
      // Überschneidung mit früheren Änderungen: zu einer Stelle verschmelzen
      von = Math.min(a.s, marken[i0].s);
      bis = Math.max(a.e, marken[i1].e);
      original = '';
      let p = von;
      for (let i = i0; i <= i1; i++) {
        original += this.t.slice(p, marken[i].s) + marken[i].o;
        p = marken[i].e;
      }
      original += this.t.slice(p, bis);
    }
    const neu = this.t.slice(von, a.s) + a.r + this.t.slice(a.e, bis);
    const delta = neu.length - (bis - von);
    this.t = this.t.slice(0, von) + neu + this.t.slice(bis);
    const marke = { s: von, e: von + neu.length, o: original };
    const aus = [];
    let gesetzt = false;
    for (let i = 0; i < marken.length; i++) {
      const k = marken[i];
      if (i0 >= 0 && i >= i0 && i <= i1) { if (!gesetzt) { aus.push(marke); gesetzt = true; } continue; }
      if (k.e <= von) { aus.push(k); continue; }
      if (!gesetzt) { aus.push(marke); gesetzt = true; }
      aus.push({ s: k.s + delta, e: k.e + delta, o: k.o });
    }
    if (!gesetzt) aus.push(marke);
    this.marken = aus;
  };

  // ---------------------------------------------------------------------
  // Wortformen: vom Stamm vor dem Sonderzeichen zur maskulinen Form
  // ---------------------------------------------------------------------

  // [Stammende, Einzahl, Mehrzahl, schwach gebeugt?, Form in Zusammensetzungen]
  const UNREGELMAESSIG = [
    ['mitglied', 'mitglied', 'mitglieder', false, 'mitglieder'],
    ['französ', 'franzose', 'franzosen', true],
    ['schwäger', 'schwager', 'schwäger'],
    ['bischöf', 'bischof', 'bischöfe', false, 'bischofs'],
    ['nachbar', 'nachbar', 'nachbarn', false, 'nachbar'],
    ['anwält', 'anwalt', 'anwälte', false, 'anwalts'],
    ['freund', 'freund', 'freunde', false, 'freundes'],
    ['feind', 'feind', 'feinde', false, 'feindes'],
    ['schwäb', 'schwabe', 'schwaben', true],
    ['sächs', 'sachse', 'sachsen', true],
    ['fränk', 'franke', 'franken', true],
    ['päpst', 'papst', 'päpste'],
    ['pröpst', 'propst', 'pröpste'],
    ['bäuer', 'bauer', 'bauern', false, 'bauern'],
    ['ungar', 'ungar', 'ungarn'],
    ['bayer', 'bayer', 'bayern'],
    ['ärzt', 'arzt', 'ärzte'],
    ['köch', 'koch', 'köche'],
    ['gäst', 'gast', 'gäste'],
    ['gast', 'gast', 'gäste'],
    ['gött', 'gott', 'götter'],
    ['vögt', 'vogt', 'vögte'],
    ['närr', 'narr', 'narren', true],
    ['gräf', 'graf', 'grafen', true],
    ['rät', 'rat', 'räte'],
    ['äbt', 'abt', 'äbte'],
    ['jüd', 'jude', 'juden', true],
  ];

  // Maskulinum auf -erer, das Femininum kürzt (Zauberin – Zauberer)
  const ERER = ['zauber', 'wander', 'förder', 'forder', 'bewunder', 'erober', 'ruder', 'kletter',
    'plauder', 'liefer', 'versicher', 'plünder', 'wilder', 'meuter', 'läster', 'erneuer',
    'verbesser', 'veränder', 'zauder', 'verhinder'];

  // Schwach gebeugt, Grundform auf -e (Kollege, Kunde, Biologe, Franzose)
  const SCHWACH_E = ['kolleg', 'kund', 'expert', 'zeug', 'genoss', 'kommiliton', 'insass',
    'nachkomm', 'sklav', 'schöff', 'matros', 'lots', 'gefährt', 'gesell', 'gatt', 'erb', 'bot',
    'pat', 'lai', 'bub', 'bursch', 'knab', 'ries', 'heid', 'nachfahr', 'vorfahr', 'bürg',
    'schurk', 'löw', 'kompliz', 'nomad', 'log', 'gog', 'franzos', 'türk', 'russ', 'schwed',
    'dän', 'finn', 'brit', 'schott', 'griech', 'tschech', 'slowak', 'kroat', 'serb', 'bulgar',
    'rumän', 'chines', 'portugies', 'vietnames', 'libanes', 'sudanes', 'kurd', 'afghan',
    'sachs', 'hess', 'schwab', 'fries', 'preuß', 'bask', 'katalan', 'mongol', 'tatar', 'jud',
    'lett', 'uigur', 'kasach', 'usbek', 'tschetschen', 'jesid', 'sorb', 'drus'];
  const SCHWACH_E_GENAU = new Set(['pol', 'ir', 'est']);

  // Schwach gebeugt ohne -e (Student, Journalist, Held)
  const SCHWACH = ['ent', 'ant', 'ist', 'at', 'et', 'ot', 'it', 'ast', 'aut', 'eut', 'and', 'ekt',
    'nom', 'soph', 'graf', 'graph', 'urg', 'arch', 'ad', 'path', 'throp', 'held', 'fürst',
    'prinz', 'narr', 'zar', 'bär', 'hirt', 'ahn', 'untertan', 'veteran', 'partisan', 'rival',
    'tyrann', 'katholik', 'barbar', 'husar', 'kadett', 'titan', 'vagabund', 'kosak', 'mensch',
    'depp'];

  const S_MEHRZAHL = ['chef', 'clown', 'nerd', 'fan', 'star', 'punk', 'freak', 'promi', 'profi',
    'azubi', 'studi', 'scout', 'cop', 'bankier', 'portier', 'croupier', 'hotelier', 'premier',
    'sommelier'];
  const E_MEHRZAHL_IER = ['pionier', 'offizier', 'passagier', 'juwelier', 'kavalier', 'kurier',
    'kanonier', 'grenadier', 'barbier', 'polier', 'kassier', 'musketier'];

  const istSchwachE = (l) => SCHWACH_E_GENAU.has(l) || endetAuf(l, SCHWACH_E);

  function ersetzeEnde(stamm, n, neu) {
    const kopf = stamm.slice(0, stamm.length - n);
    if (!kopf) return wie(stamm, neu);
    return kopf + (kopf.endsWith('-') ? gross(neu) : neu);
  }

  /** Liefert die maskulinen Formen zu einem Stamm wie »Leser«, »Kolleg«, »Ärzt«. */
  function formen(stamm) {
    const l = stamm.toLowerCase();
    const an = (s) => stamm + s;
    let f = null;

    if (l.endsWith('beamt')) {
      // wie ein Adjektiv gebeugt: der Beamte, ein Beamter, die Beamten
      return { adj: true, basis: stamm, fuge: an('en') };
    }
    for (const u of UNREGELMAESSIG) {
      if (!l.endsWith(u[0])) continue;
      const n = u[0].length;
      f = { sg: ersetzeEnde(stamm, n, u[1]), pl: ersetzeEnde(stamm, n, u[2]), schwach: !!u[3] };
      if (u[4]) f.fuge = ersetzeEnde(stamm, n, u[4]);
      break;
    }
    if (!f && endetAuf(l, ERER)) f = { sg: an('er'), pl: an('er'), fuge: an('er') };
    // Schrägstrichformen mit ausgeschriebener Mehrzahl: Kollegen/-innen, Ärzte/-innen
    if (!f && l.endsWith('en') && l.length > 4) f = { sg: stamm, pl: stamm, fuge: stamm };
    if (!f && l.endsWith('e')) {
      f = istSchwachE(l.slice(0, -1))
        ? { sg: stamm, pl: an('n'), schwach: true }
        : { sg: stamm, pl: stamm, fuge: stamm };
    }
    if (!f && istSchwachE(l)) f = { sg: an('e'), pl: an('en'), schwach: true };
    if (!f && endetAuf(l, SCHWACH)) f = { sg: stamm, pl: an('en'), schwach: true };
    if (!f && endetAuf(l, S_MEHRZAHL)) f = { sg: stamm, pl: an('s'), fuge: stamm };
    if (!f && endetAuf(l, E_MEHRZAHL_IER)) f = { sg: stamm, pl: an('e'), fuge: stamm };
    if (!f && /(?:er|el)$/.test(l)) f = { sg: stamm, pl: stamm, fuge: stamm };
    if (!f && l.endsWith('or')) f = { sg: stamm, pl: an('en') };
    if (!f) f = { sg: stamm, pl: an('e'), fuge: stamm, geraten: true }; // keine Regel griff

    f.datpl = /[ns]$/.test(f.pl) ? f.pl : f.pl + 'n';
    f.obl = f.schwach ? f.pl : f.sg; // Akkusativ und Dativ Einzahl
    f.gen = f.schwach ? f.pl : f.sg + (/(?:s|ß|x|z|st|zt)$/.test(f.sg) ? 'es' : 's');
    if (f.fuge === undefined) f.fuge = f.pl;
    return f;
  }

  const EIN_TYP = /^(?:ein|kein|mein|dein|sein|ihr|unser|euer)$/;

  function einzahlform(f, fall, einTyp) {
    if (f.adj) return f.basis + (fall === 'nom' ? (einTyp ? 'er' : 'e') : 'en');
    if (fall === 'nom') return f.sg;
    return fall === 'gen' ? f.gen : f.obl;
  }

  // ---------------------------------------------------------------------
  // Umfeld eines Substantivs: Begleiter, Präposition, Adjektive davor
  // ---------------------------------------------------------------------

  const DET = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'alle', 'allen', 'aller',
    'einige', 'einigen', 'einiger', 'mehrere', 'mehreren', 'mehrerer']);
  for (const b of ['ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser']) {
    for (const e of ['', 'e', 'en', 'em', 'er', 'es']) DET.add(b + e);
  }
  for (const w of ['euer', 'eure', 'euren', 'eurem', 'eurer', 'eures']) DET.add(w);
  for (const b of ['dies', 'jed', 'jen', 'manch', 'welch', 'solch']) {
    for (const e of ['e', 'er', 'en', 'em', 'es']) DET.add(b + e);
  }

  const PRAEP_DAT = new Set(['mit', 'von', 'bei', 'zu', 'aus', 'nach', 'seit', 'gegenüber',
    'außer', 'samt', 'nebst', 'unter', 'zwischen', 'neben', 'vor', 'laut', 'dank', 'gemäß']);
  const PRAEP_ORT = new Set([...PRAEP_DAT, 'in', 'an', 'auf', 'über', 'hinter']);
  const PRAEP = new Set([...PRAEP_ORT, 'für', 'durch', 'gegen', 'ohne', 'um', 'wegen', 'trotz',
    'statt', 'während']);
  const KONTRAKTION = { zum: ['zu', 'dem'], vom: ['von', 'dem'], beim: ['bei', 'dem'],
    im: ['in', 'dem'], am: ['an', 'dem'], zur: ['zu', 'der'] };
  const KONJ = new Set(['und', 'oder', 'sowie', 'bzw']);
  const ZAHL = new Set(['zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun',
    'zehn', 'elf', 'zwölf', 'hundert', 'tausend']);
  // Mengenwörter: stehen sie ohne Artikel auf -en, ist es Dativ Mehrzahl
  const MENGE_EN = new Set(['vielen', 'wenigen', 'beiden', 'zahlreichen', 'anderen',
    'sämtlichen', 'weiteren', 'etlichen', 'unzähligen']);
  // enden wie Adjektive, sind aber keine
  const KEIN_ADJ = new Set(['oder', 'aber', 'immer', 'wieder', 'weder', 'entweder', 'sondern',
    'leider', 'bisher', 'daher', 'vorher', 'nachher', 'eher', 'wie', 'heute', 'gerne', 'bitte',
    'danke', 'ihnen', 'denen', 'deren', 'dessen', 'wessen', 'wen', 'wem', 'eben', 'oben',
    'unten', 'hinten', 'vorne', 'außen', 'innen', 'drinnen', 'draußen', 'morgen', 'gestern',
    'seitdem', 'zudem', 'trotzdem', 'nachdem', 'indem', 'außerdem', 'alles', 'es', 'er', 'sie',
    'wer', 'hier', 'mehr', 'sehr', 'nie', 'je', 'ihre', 'ihren', 'ihrem', 'ihrer',
    // feste Wendungen: vor allem, unter anderem, bei weitem, seit langem
    'allem', 'anderem', 'weitem', 'kurzem', 'langem', 'längerem']);
  // großgeschrieben nur, weil sie am Satzanfang stehen
  const KEIN_NOMEN = new Set(['als', 'wie', 'wenn', 'ob', 'weil', 'dass', 'da', 'und', 'oder',
    'aber', 'denn', 'auch', 'nur', 'noch', 'schon', 'nicht', 'er', 'sie', 'es', 'ich', 'du', 'wir',
    'ihr', 'wer', 'was', 'ist', 'war', 'bin', 'bist', 'wird', 'wurde', 'bleibt', 'heute', 'jetzt',
    'dann', 'hier', 'dort', 'früher', 'einst', 'selbst', 'zugleich', 'außerdem', 'zudem']);
  const SATZANFANG = new Set(['.', '!', '?', ':', '„', '“', '"', '»', '«', '(', '–', '—']);
  const TOKEN = /[\p{L}\p{N}]+(?:[*_:·/][\p{L}]+)*|[^\s\p{L}\p{N}]/gu;

  function kontext(voll, pos) {
    const anfang = Math.max(0, pos - 120);
    const fenster = voll.slice(anfang, pos);
    const toks = [];
    let m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(fenster)) !== null) {
      toks.push({ w: m[0], s: anfang + m.index, e: anfang + m.index + m[0].length });
    }
    const k = { det: null, praep: null, adj: [], mengeEn: false, koord: 0, davor: null };
    const erstes = anfang > 0 ? 1 : 0; // das erste Wort im Fenster kann angeschnitten sein
    let i = toks.length - 1;
    while (i >= erstes) {
      const tok = toks[i];
      const w = tok.w.toLowerCase();
      if (tok.w === ',' || KONJ.has(w)) {
        // »mit Autoren, Lektoren und Lesern«: Begleiter und Präposition gelten für alle
        const v = toks[i - 1];
        if (k.koord < 4 && v && i - 1 >= erstes && istGross(v.w)) { k.koord++; i -= 2; continue; }
        break;
      }
      if (!/^[\p{L}\p{N}]/u.test(tok.w)) break;
      if (Object.prototype.hasOwnProperty.call(KONTRAKTION, w)) {
        k.praep = { w: KONTRAKTION[w][0] };
        k.det = { w: KONTRAKTION[w][1], s: tok.s, e: tok.e, kontraktion: tok.w };
        break;
      }
      if (DET.has(w)) {
        k.det = { w: tok.w, s: tok.s, e: tok.e };
        const v = i - 1 >= erstes ? toks[i - 1] : null;
        if (v) {
          if (PRAEP.has(v.w.toLowerCase())) k.praep = { w: v.w.toLowerCase() };
          else k.davor = v.w; // auch ein Komma: dann ist »das« ein Relativpronomen
        }
        break;
      }
      if (PRAEP.has(w)) {
        // »nach wie vor« und »bis zu 100 …« regieren das Substantiv nicht
        const v = i - 1 >= erstes ? toks[i - 1].w.toLowerCase() : '';
        if (!((w === 'vor' && v === 'wie') || (w === 'zu' && v === 'bis'))) k.praep = { w };
        break;
      }
      if (ZAHL.has(w) || /^\p{N}/u.test(w)) { i--; continue; }
      const satzanfang = (i === 0 && anfang === 0) || (i > 0 && SATZANFANG.has(toks[i - 1].w));
      if (k.adj.length < 3 && !KEIN_ADJ.has(w) && /(?:e|en|er|em|es)$/.test(w) &&
          (!istGross(tok.w) || satzanfang)) {
        k.adj.unshift(tok);
        if (MENGE_EN.has(w)) k.mengeEn = true;
        i--;
        continue;
      }
      break;
    }
    if (!k.det && !k.praep && i >= erstes) {
      // das Wort, an dem die Suche endete: mitten im Satz großgeschrieben = Substantiv
      const tok = toks[i];
      k.halt = tok.w.toLowerCase();
      const satzanfang = i === 0 ? anfang === 0 : SATZANFANG.has(toks[i - 1].w);
      k.haltNomen = istGross(tok.w) && !(satzanfang && KEIN_NOMEN.has(k.halt));
    }
    return k;
  }

  // ---------------------------------------------------------------------
  // Gruppe »zeichen«: Substantive mit Sonderzeichen
  // ---------------------------------------------------------------------

  // 1 Stamm · 2–5 »nen« je Schreibweise · 6 Marke für Kolleg(inn)en · 7 Rest einer Zusammensetzung
  const RE_NOMEN = re(VOR + R`(\p{Lu}[\p{L}\-]*?\p{Ll})(?:` + STERN +
    R`[iI]n(nen)?|\/-?[iI]n(nen)?|\(-?in(nen)?\)|In(nen)?|[(\/]inn[)\/]en())(\p{Ll}+)?` + NACH);
  const RE_NOMEN_VERSAL = re(VOR + R`(\p{Lu}[\p{Lu}\-]{2,})(?:[*:·•∙‧]|\/-?)IN(NEN)?` + NACH);
  const VERDACHT_ZEICHEN = /(?:[*_:·•∙‧・⋆∗＊]|\/-?|\(-?)[iI][nN]|\p{Ll}In/u;

  // englische Wörter auf -in, die wie eine Einzahlform aussehen (LinkedIn, Log/in)
  const AUSNAHMEN_EINZAHL = new Set(['linked', 'plug', 'log', 'check', 'sign', 'opt', 'stand',
    'drive', 'built', 'add', 'tune', 'fly', 'drop', 'walk', 'mix', 'zoom', 'sit', 'lock', 'pop',
    'cash', 'break', 'lead', 'all', 'tie', 'teach', 'buy', 'join', 'dial', 'fill', 'shut', 'lay',
    'trade', 'burn', 'move', 'pin', 'dock', 'fade', 'sleep', 'call', 'kick', 'lean', 'cut', 'tap',
    'type', 'key', 'weigh', 'dine', 'love', 'tuck', 'cave', 'give', 'chime', 'phone']);
  const AUSNAHMEN_MEHRZAHL = new Set(['außen', 'aussen', 'drinnen']);

  const FEM_NOM = { die: 'der' };
  const FEM_AKK = { die: 'den' };
  const FEM_EINER = {};
  const FEM_DER = { der: 'dem' };
  for (const b of ['ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser']) {
    FEM_NOM[b + 'e'] = b;
    FEM_AKK[b + 'e'] = b + 'en';
    FEM_EINER[b + 'er'] = b + 'em';
  }
  FEM_NOM.eure = 'euer'; FEM_AKK.eure = 'euren'; FEM_EINER.eurer = 'eurem';
  for (const b of ['dies', 'jed', 'jen', 'manch', 'welch', 'solch']) {
    FEM_NOM[b + 'e'] = b + 'er';
    FEM_AKK[b + 'e'] = b + 'en';
    FEM_DER[b + 'er'] = b + 'em';
  }
  const hat = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  /**
   * »die gute Lehrer*in« → »der gute Lehrer«: stellt einen femininen Begleiter
   * samt Adjektiven auf das Maskulinum um. Liefert {s, r} ab dem Begleiter.
   */
  function feminin(k, f, voll, pos) {
    const dw = k.det.w.toLowerCase();
    let det;
    let fall;
    let einTyp = false;
    if (k.det.kontraktion) {
      if (dw !== 'der') return null; // nur »zur«
      det = 'zum'; fall = 'dat';
    } else if (hat(FEM_NOM, dw)) {
      fall = k.praep ? 'akk' : 'nom'; // nach Präposition kann »die/eine« nur Akkusativ sein
      det = fall === 'akk' ? FEM_AKK[dw] : FEM_NOM[dw];
      einTyp = EIN_TYP.test(FEM_NOM[dw]);
    } else if (hat(FEM_EINER, dw)) {
      if (!k.praep && k.davor && istGross(k.davor)) {
        fall = 'gen'; det = FEM_EINER[dw].replace(/em$/, 'es'); // »die Meinung einer Leser*in«
      } else {
        fall = 'dat'; det = FEM_EINER[dw];
      }
    } else if (hat(FEM_DER, dw) && k.praep && PRAEP_ORT.has(k.praep.w)) {
      fall = 'dat'; det = FEM_DER[dw];
    } else {
      return null;
    }
    let r = wie(k.det.kontraktion || k.det.w, det);
    let p = k.det.e;
    for (const a of k.adj) {
      let w = a.w;
      if (/e$/.test(w)) {
        if (fall === 'akk') w += 'n';
        else if (fall === 'nom' && einTyp) w += 'r';
      }
      r += voll.slice(p, a.s) + w;
      p = a.e;
    }
    r += voll.slice(p, pos) + einzahlform(f, fall, einTyp);
    return { s: k.det.s, r };
  }

  function nomen(m, t, frei, vorher) {
    const stamm = m[1];
    if (stamm.length < 3) return null;
    const mehrzahl = !!(m[2] || m[3] || m[4] || m[5]) || m[6] !== undefined;
    const rest = m[7] || '';
    const kern = stamm.slice(stamm.lastIndexOf('-') + 1).toLowerCase();
    if (mehrzahl ? AUSNAHMEN_MEHRZAHL.has(kern) : AUSNAHMEN_EINZAHL.has(kern)) return null;
    if (!mehrzahl && rest) return null;
    // Webadressen nicht anfassen
    if (/(?:[a-z]+:\/\/|www\.)\S*$/i.test(t.slice(Math.max(0, m.index - 200), m.index))) return null;

    const f = formen(stamm);
    const ende = m.index + m[0].length;
    const vl = vorher.length;
    // Dateinamen und Bezeichner: 2019_Alles_in_Allem
    if (t[m.index - 1] === '_' || /^[_*:][\p{L}\p{N}]/u.test(t.slice(ende, ende + 2))) return null;
    // »WortIn« ohne erkennbare Personenbezeichnung ist eher ein Eigenname oder Satzfehler
    if (!mehrzahl && f.geraten && m[0].charAt(stamm.length) === 'I') return null;

    if (mehrzahl) {
      if (rest) return f.fuge + rest; // Leser*innenbrief → Leserbrief
      if (t[ende] === '-' && /\p{L}/u.test(t[ende + 1] || '')) return f.adj ? f.basis + 'en' : f.pl;
      const k = kontext(vorher + t, vl + m.index);
      const dativ = k.det
        ? /en$/i.test(k.det.w)
        : k.mengeEn || (!!k.praep && PRAEP_DAT.has(k.praep.w));
      if (f.adj) return f.basis + (k.det || dativ ? 'en' : 'e');
      return dativ ? f.datpl : f.pl;
    }

    const k = kontext(vorher + t, vl + m.index);
    const dw = k.det ? k.det.w.toLowerCase() : '';
    if (k.det && !k.koord && k.det.s - vl >= frei) {
      const fix = feminin(k, f, vorher + t, vl + m.index);
      if (fix) return { s: fix.s - vl, r: fix.r };
    }
    let fall = 'nom';
    if (/em$/.test(dw)) fall = 'dat';
    else if (/en$/.test(dw)) fall = 'akk';
    else if (/es$/.test(dw)) fall = 'gen';
    return einzahlform(f, fall, !dw || EIN_TYP.test(dw));
  }

  function nomenVersal(m) {
    const kern = m[1].slice(m[1].lastIndexOf('-') + 1).toLowerCase();
    if (AUSNAHMEN_EINZAHL.has(kern) || AUSNAHMEN_MEHRZAHL.has(kern)) return null;
    const f = formen(m[1].charAt(0) + m[1].slice(1).toLowerCase());
    if (f.adj) return (f.basis + (m[2] ? 'en' : 'er')).toUpperCase();
    return (m[2] ? f.pl : f.sg).toUpperCase();
  }

  function gruppeZeichen(fa, vorher) {
    fa.lauf(RE_NOMEN, (m, t, frei) => nomen(m, t, frei, vorher));
    fa.lauf(RE_NOMEN_VERSAL, nomenVersal);
  }

  // ---------------------------------------------------------------------
  // Gruppe »paare«: Artikel, Pronomen, Adjektive
  // ---------------------------------------------------------------------

  const PAARE = new Map();
  const paar = (mask, fem, ergebnis) => {
    PAARE.set(mask + '|' + fem, ergebnis || mask);
    PAARE.set(fem + '|' + mask, ergebnis || mask);
  };
  [['der', 'die'], ['den', 'die'], ['dem', 'der'], ['des', 'der'], ['er', 'sie'], ['ihn', 'sie'],
    ['ihm', 'ihr'], ['dessen', 'deren'], ['man', 'frau'], ['derjenige', 'diejenige'],
    ['denjenigen', 'diejenige'], ['demjenigen', 'derjenigen'], ['desjenigen', 'derjenigen'],
    ['derselbe', 'dieselbe']].forEach(([m, f]) => paar(m, f));
  for (const b of ['ein', 'kein', 'mein', 'dein', 'sein', 'unser']) {
    paar(b, b + 'e'); paar(b + 'er', b + 'e'); paar(b + 'en', b + 'e');
    paar(b + 'em', b + 'er'); paar(b + 'es', b + 'er');
  }
  for (const b of ['jed', 'dies', 'jen', 'welch', 'manch', 'solch']) {
    paar(b + 'er', b + 'e'); paar(b + 'en', b + 'e');
    paar(b + 'em', b + 'er'); paar(b + 'es', b + 'er');
  }
  for (const e of ['', 'e', 'en', 'em', 'er', 'es']) paar('sein' + e, 'ihr' + e);

  const EIN_BASEN = new Set(['ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser', 'euer']);
  const DET_E = new Set(['eine', 'keine', 'jede', 'diese', 'meine', 'deine', 'seine', 'ihre',
    'unsere', 'eure', 'welche', 'manche', 'jene', 'solche']);
  const ADJ_UNTERSTRICH = new Set(['liebe', 'geehrte', 'verehrte', 'werte']);

  // der*die, er/sie, seine:ihre – beide Wörter ausgeschrieben
  const RE_PAAR = re(R`(?<![\p{L}\p{N}]|\p{L}[*_:·•/])(\p{L}+)(?:[*_:·•]|\s?\/\s?)(\p{L}+)` +
    R`(?![\p{L}\p{N}]|[*_:·•/]\p{L})`);
  // jede und jeder, eine oder einer
  const PAARWORT = R`(?:[Jj]ede[rnms]?|[Kk]?[Ee]in(?:e[rnms]?)?|[Dd](?:er|ie|en|em|es)jenigen?)`;
  const RE_PAAR_KONJ = re(VOR + '(' + PAARWORT + R`)\s+(?:und|oder|bzw\.|beziehungsweise)\s+(` +
    PAARWORT + ')' + NACH);
  // jede*r, ein:e, eine_n
  const RE_ENDUNG_STERN = re(VOR + R`(\p{L}+)([*_:·•∙‧])(e[rnms]?|[rnms])(?:\2([rnms]))?` +
    R`(?![\p{L}\p{N}*_:·•∙‧])`);
  // jede/r, ein(e), eine/-n
  const RE_ENDUNG_STRICH = re(VOR + R`(\p{L}+)(?:\/-?(e[rnms]?|[rnms])|\((e[rnms]?|[rnms])\))` +
    R`(?![\p{L}\p{N}/])`);
  // jedeR, einE
  const RE_ENDUNG_BINNEN = re(VOR +
    R`(?:([Jj]ede|[Kk]?[Ee]ine|[Dd]iese|[Ww]elche|[Mm]anche)([RNMS])|([Kk]?[Ee]in|[Mm]ein|[Dd]ein|[Ss]ein)E)` +
    NACH);
  const VERDACHT_PAARE = /\p{L}(?:[*_:·•∙‧]|\s?\/\s?-?|\()\p{L}|\p{Ll}[ERNMS](?![\p{L}])/u;
  const VERDACHT_PAARE_KONJ =
    /(?:[Jj]ede[rnms]?|[Ee]in(?:e[rnms]?)?|jenigen?)\s+(?:und|oder|bzw\.|beziehungsweise)\s/u;

  function endung(wort, zeichen, endg, zweite) {
    const l = wort.toLowerCase();
    if (EIN_BASEN.has(l)) {
      if (endg === 'e') return zweite ? wort + 'e' + zweite : wort; // ein*e → ein, ein*e*n → einen
      if (endg.length === 2) return wort + endg; // ein*er → einer
      return null;
    }
    if (!l.endsWith('e') || endg.length !== 1 || l.length < 4) return null;
    const bekannt = DET_E.has(l);
    if (zeichen === '_' && !(bekannt || istGross(wort) || ADJ_UNTERSTRICH.has(l))) return null;
    if ((zeichen === '/' || zeichen === '(') && endg !== 'r' && !bekannt) return null; // Frage(n)
    return wort + endg; // jede*r → jeder, Angestellte*n → Angestellten
  }

  function gruppePaare(fa) {
    if (VERDACHT_PAARE.test(fa.t)) {
      fa.lauf(RE_PAAR, (m) => {
        const r = PAARE.get(m[1].toLowerCase() + '|' + m[2].toLowerCase());
        return r ? wie(m[1], r) : null;
      });
      fa.lauf(RE_ENDUNG_STERN, (m) => endung(m[1], m[2] === '_' ? '_' : '*', m[3], m[4]));
      fa.lauf(RE_ENDUNG_STRICH, (m) =>
        (m[2] ? endung(m[1], '/', m[2]) : endung(m[1], '(', m[3])));
      fa.lauf(RE_ENDUNG_BINNEN, (m) => (m[1] ? m[1] + m[2].toLowerCase() : m[3]));
    }
    if (VERDACHT_PAARE_KONJ.test(fa.t)) {
      fa.lauf(RE_PAAR_KONJ, (m) => {
        const r = PAARE.get(m[1].toLowerCase() + '|' + m[2].toLowerCase());
        return r ? wie(m[1], r) : null;
      });
    }
  }

  // ---------------------------------------------------------------------
  // Gruppe »doppel«: Doppelnennungen
  // ---------------------------------------------------------------------

  const REST_OK = new Set(['', 'e', 'en', 'n', 's', 'es']);

  /** Gehören »Ärzt(innen)« und »Ärzte«, »Kolleg(in)« und »Kollege« zusammen? */
  function passt(femStamm, mask) {
    const nf = ohneUmlaut(femStamm);
    const nm = ohneUmlaut(mask);
    if (nf.length < 3 || !nm.startsWith(nf)) return false;
    const rest = nm.slice(nf.length);
    return REST_OK.has(rest) || (nf.endsWith('er') && (rest === 'er' || rest === 'ern'));
  }
  const aehnlich = (a, b) => a.slice(0, 3).toLowerCase() === b.slice(0, 3).toLowerCase();

  const FEM_DET = alternativen(['die', 'der', 'eine', 'einer', 'keine', 'keiner', 'jede', 'jeder',
    'diese', 'dieser', 'meine', 'meiner', 'deine', 'deiner', 'seine', 'seiner', 'ihre', 'ihrer',
    'unsere', 'unserer', 'eure', 'eurer', 'zur']);
  const MASK_DET = alternativen(['der', 'den', 'dem', 'des', 'ein', 'einen', 'einem', 'eines',
    'kein', 'keinen', 'keinem', 'keines', 'jeder', 'jeden', 'jedem', 'jedes', 'dieser', 'diesen',
    'diesem', 'dieses', 'mein', 'meinen', 'meinem', 'meines', 'dein', 'deinen', 'deinem',
    'deines', 'sein', 'seinen', 'seinem', 'seines', 'ihr', 'ihren', 'ihrem', 'ihres', 'unser',
    'unseren', 'unserem', 'unseres', 'euer', 'euren', 'eurem', 'eures', 'zum']);
  const KONJ_PL = R`(?:\s+(?:und|oder|sowie|bzw\.|beziehungsweise|resp\.|und\/oder|&)\s+|\s?\/\s?)`;
  const KONJ_SG = R`(\s+(?:oder|bzw\.|beziehungsweise|resp\.|und)\s+|\s?\/\s?|,\s+)`;
  const FEM_PL = R`(\p{Lu}[\p{L}\-]*?)innen`;
  const FEM_SG = R`(\p{Lu}[\p{L}\-]*?)in`;

  // [Wort] Bürgerinnen und [wort] Bürger
  const RE_DOPPEL_PL_F = re(VOR + R`(?:(\p{L}+)(\s+))?` + FEM_PL + KONJ_PL +
    R`(?:(\p{Ll}\p{L}*)\s+)?(\p{Lu}\p{L}*)` + NACH);
  // Liebe Leserinnen, liebe Leser
  const RE_DOPPEL_PL_KOMMA = re(VOR + R`(\p{L}+)(\s+)` + FEM_PL +
    R`,\s+(\p{L}+)\s+(\p{Lu}\p{L}*)` + NACH);
  // Bürger und [wort] Bürgerinnen
  const RE_DOPPEL_PL_M = re(VOR + R`(\p{Lu}\p{L}*)` + KONJ_PL + R`(?:(\p{Ll}\p{L}*)\s+)?` +
    FEM_PL + NACH);
  // [die] [gute] Ärztin oder [der] [gute] Arzt
  const RE_DOPPEL_SG_F = re(VOR + '(?:(' + FEM_DET + R`)\s+)?(?:(\p{L}+en?)\s+)?` + FEM_SG +
    KONJ_SG + '(?:(' + MASK_DET + R`)\s+)?(?:(\p{Ll}\p{L}*)\s+)?(\p{Lu}\p{L}*)` + NACH);
  // [der] [gute] Arzt oder [die] [gute] Ärztin
  const RE_DOPPEL_SG_M = re(VOR + '((?:(' + MASK_DET + R`)\s+)?(?:(\p{L}+)\s+)?(\p{Lu}\p{L}*))` +
    KONJ_SG + '(?:(' + FEM_DET + R`)\s+)?(?:(\p{Ll}\p{L}*en?)\s+)?` + FEM_SG + NACH);
  const VERDACHT_DOPPEL = /\p{L}in(?:nen)?(?![\p{L}])/u;
  const VERDACHT_DOPPEL_KONJ = /\s(?:und|oder|sowie|bzw\.|beziehungsweise|resp\.|&)\s|[/,]/u;

  function gruppeDoppel(fa) {
    if (!VERDACHT_DOPPEL.test(fa.t) || !VERDACHT_DOPPEL_KONJ.test(fa.t)) return;

    fa.lauf(RE_DOPPEL_PL_KOMMA, (m) => {
      const [, w1, ws, fem, w2, mask] = m;
      if (w1.toLowerCase() !== w2.toLowerCase() || !passt(fem, mask)) return null;
      return { s: m.index + w1.length + ws.length, r: mask }; // das Wort davor bleibt stehen
    });
    fa.lauf(RE_DOPPEL_PL_F, (m) => {
      const [, w1, ws, fem, w2, mask] = m;
      if (!passt(fem, mask)) return null;
      if (w2 && (!w1 || w1.toLowerCase() !== w2.toLowerCase())) return null;
      return { s: m.index + (w1 ? w1.length + ws.length : 0), r: mask };
    });
    fa.lauf(RE_DOPPEL_PL_M, (m, t) => {
      const [, mask, w2, fem] = m;
      if (!passt(fem, mask)) return null;
      if (w2) {
        const davor = /([\p{L}]+)\s+$/u.exec(t.slice(Math.max(0, m.index - 40), m.index));
        if (!davor || davor[1].toLowerCase() !== w2.toLowerCase()) return null;
      }
      return mask;
    });
    fa.lauf(RE_DOPPEL_SG_F, (m) => {
      const [alles, fd, fadj, fem, konj, md, madj, mask] = m;
      if (!passt(fem, mask) || !!fd !== !!md) return null;
      const k = konj.trim();
      // »die Ärztin und der Arzt« können zwei bestimmte Personen sein
      if (k === 'und' && !(fd && /^jede/i.test(fd))) return null;
      if (madj && (!fadj || !aehnlich(fadj, madj))) return null;
      if (k === ',' && !madj) return null; // nur »Liebe Leserin, lieber Leser«
      if (fadj && !madj && fd) return null;
      if (fadj && !madj) {
        // kein Adjektiv, nur das Wort davor (»ohne Ärztin oder Arzt«): bleibt stehen
        return { s: m.index + alles.indexOf(fem, fadj.length), r: mask };
      }
      const teile = [];
      if (md) teile.push(md);
      if (madj) teile.push(madj);
      teile.push(mask);
      const r = teile.join(' ');
      return istGross(alles) ? gross(r) : r;
    });
    fa.lauf(RE_DOPPEL_SG_M, (m) => {
      const [, kopf, md, madj, mask, konj, fd, fadj, fem] = m;
      if (!passt(fem, mask) || !!fd !== !!md) return null;
      const k = konj.trim();
      if (k === ',') return null;
      if (k === 'und' && !(md && /^jede/i.test(md))) return null;
      if (fadj && (!madj || !aehnlich(fadj, madj))) return null;
      return kopf;
    });
  }

  // ---------------------------------------------------------------------
  // Gruppe »partizip«: Partizipformen (Studierende, Mitarbeitende)
  // ---------------------------------------------------------------------

  // [Partizip ohne Endung, Substantiv, nur mit Wort davor?]
  // Drittes Feld: true = nie allein (»Fahrende«, »Zahlende«), 'e' = allein nur
  // nicht mit der Endung -e (»das Spielende«, »zum Mietende« sind ein Ende).
  // Nur was hier steht, wird ersetzt. Eingebürgerte Wörter wie Vorsitzende,
  // Reisende, Auszubildende, Alleinerziehende bleiben, wie sie sind.
  const PARTIZIPIEN = [
    // Hochschule, Schule, Ausbildung
    ['studierend', 'Student'], ['dozierend', 'Dozent'], ['promovierend', 'Doktorand'],
    ['absolvierend', 'Absolvent'], ['lehrend', 'Lehrer'], ['unterrichtend', 'Lehrer'],
    ['lernend', 'Lerner'], ['forschend', 'Forscher'], ['prüfend', 'Prüfer'],
    ['begutachtend', 'Gutachter'], ['ausbildend', 'Ausbilder'], ['referierend', 'Referent'],
    ['assistierend', 'Assistent'], ['hospitierend', 'Hospitant'], ['anfangend', 'Anfänger'],
    ['abgehend', 'Abgänger', true],
    // Arbeit
    ['arbeitend', 'Arbeiter', true], ['teilnehmend', 'Teilnehmer'],
    ['arbeitnehmend', 'Arbeitnehmer'], ['auftragnehmend', 'Auftragnehmer'],
    ['versicherungsnehmend', 'Versicherungsnehmer'], ['kreditnehmend', 'Kreditnehmer'],
    ['arbeitgebend', 'Arbeitgeber'], ['auftraggebend', 'Auftraggeber'],
    ['herausgebend', 'Herausgeber'], ['gastgebend', 'Gastgeber'], ['geldgebend', 'Geldgeber'],
    ['einsteigend', 'Einsteiger'], ['aussteigend', 'Aussteiger'], ['umsteigend', 'Umsteiger'],
    ['bewerbend', 'Bewerber'], ['gründend', 'Gründer'], ['vertretend', 'Vertreter'],
    ['dienstleistend', 'Dienstleister'], ['antragstellend', 'Antragsteller'],
    ['empfangend', 'Empfänger'], ['beziehend', 'Bezieher', true], ['zahlend', 'Zahler', true],
    ['verdienend', 'Verdiener', true], ['interviewend', 'Interviewer'],
    // Verkehr
    ['fahrend', 'Fahrer', true], ['zufußgehend', 'Fußgänger'], ['fußgehend', 'Fußgänger'],
    ['fahrzeugführend', 'Fahrzeugführer'], ['pendelnd', 'Pendler'], ['radelnd', 'Radler'],
    // Publikum, Kundschaft, Nutzung
    ['besuchend', 'Besucher'], ['zuschauend', 'Zuschauer'], ['zuhörend', 'Zuhörer'],
    ['lesend', 'Leser'], ['nutzend', 'Nutzer'], ['anwendend', 'Anwender'],
    ['spielend', 'Spieler', 'e'], ['kaufend', 'Käufer'], ['anrufend', 'Anrufer'], ['konsumierend', 'Konsument'],
    ['verbrauchend', 'Verbraucher'], ['abonnierend', 'Abonnent'], ['rauchend', 'Raucher'],
    ['gewinnend', 'Gewinner'],
    // Wohnen
    ['wohnend', 'Wohner', true], ['mietend', 'Mieter', 'e'], ['besitzend', 'Besitzer', true],
    // Politik, Gesellschaft
    ['wählend', 'Wähler'], ['kandidierend', 'Kandidat'], ['demonstrierend', 'Demonstrant'],
    ['protestierend', 'Demonstrant'], ['wandernd', 'Wanderer'], ['mitstreitend', 'Mitstreiter'],
    // Pflege, Hilfe, Förderung
    ['pflegend', 'Pfleger'], ['erziehend', 'Erzieher'], ['betreuend', 'Betreuer'],
    ['beratend', 'Berater'], ['unterstützend', 'Unterstützer'], ['helfend', 'Helfer'],
    ['spendend', 'Spender'], ['fördernd', 'Förderer'],
    // Kultur, Medien, Veranstaltungen
    ['musizierend', 'Musiker'], ['kunstschaffend', 'Künstler'], ['musikschaffend', 'Musiker'],
    ['moderierend', 'Moderator'], ['organisierend', 'Organisator'],
    ['kommentierend', 'Kommentator'], ['veranstaltend', 'Veranstalter'],
    ['ausstellend', 'Aussteller'], ['verfassend', 'Verfasser'], ['übersetzend', 'Übersetzer'],
    ['dolmetschend', 'Dolmetscher'],
    // Wirtschaft, Technik
    ['anbietend', 'Anbieter'], ['herstellend', 'Hersteller'], ['betreibend', 'Betreiber'],
    ['produzierend', 'Produzent'], ['erzeugend', 'Erzeuger'], ['entwickelnd', 'Entwickler'],
    ['programmierend', 'Programmierer'], ['gestaltend', 'Gestalter'], ['planend', 'Planer'],
    // Freizeit
    ['sporttreibend', 'Sportler'], ['jagend', 'Jäger'], ['angelnd', 'Angler'],
  ];
  // Wo das Partizip sonst meist Adjektiv ist, nur in festen Zusammensetzungen
  for (const p of ['preis', 'verantwortungs', 'entscheidungs', 'amts', 'würden', 'funktions',
    'brillen', 'masken', 'bedenken']) PARTIZIPIEN.push([p + 'tragend', gross(p) + 'träger']);
  for (const p of ['tier', 'hunde', 'katzen', 'pferde', 'fahrzeug']) {
    PARTIZIPIEN.push([p + 'haltend', gross(p) + 'halter']);
  }
  for (const p of ['projekt', 'team', 'schul', 'gruppen', 'abteilungs', 'kurs', 'seminar',
    'spiel', 'einsatz', 'bau', 'übungs', 'sitzungs', 'versammlungs']) {
    PARTIZIPIEN.push([p + 'leitend', gross(p) + 'leiter']);
  }
  PARTIZIPIEN.sort((a, b) => b[0].length - a[0].length);
  const PARTIZIP_AUSNAHMEN = ['alleinerziehend', 'stellvertretend', 'zivildienstleistend',
    'wehrdienstleistend'];

  const RE_PARTIZIP = re(VOR +
    R`(?:([Zz]u[\s\-]+Fuß[\s\-]+[Gg]ehend|(?:Rad|Auto|Fahrrad|Motorrad|Ski)\s+Fahrend)(e[nrm]?)` +
    R`|(\p{Lu}[\p{L}\-]*end\p{Ll}+))` + NACH);
  const VERDACHT_PARTIZIP = /end(?:e[nrm]?(?![\p{L}])|en\p{Ll})/u;
  const DER_NOM = new Set(['der', 'dieser', 'jeder', 'jener', 'mancher', 'welcher', 'solcher']);
  const MEHRZAHL_E = new Set(['alle', 'einige', 'mehrere', 'manche', 'solche', 'welche']);
  const MENGE_ER = new Set(['vieler', 'zahlreicher', 'etlicher', 'sämtlicher', 'anderer',
    'weiterer', 'beider']);
  const PRAEP_AKK = new Set(['für', 'durch', 'gegen', 'ohne', 'um']);
  // enden wie Adverbien, stehen aber nicht beim Partizip
  const KEIN_ADVERB = new Set(['wenig', 'einig', 'übrig', 'natürlich', 'endlich', 'eigentlich',
    'hoffentlich', 'wahrscheinlich', 'plötzlich', 'lediglich', 'schließlich', 'nämlich',
    'bekanntlich', 'tatsächlich', 'hauptsächlich', 'ausschließlich', 'zusätzlich', 'möglich']);
  const KOPULA_EINZAHL = new Set(['ist', 'war', 'bin', 'bist', 'wird', 'wurde', 'bleibt', 'blieb',
    'sei', 'wäre']);

  function partizipEintrag(l, endung) {
    if (endetAuf(l, PARTIZIP_AUSNAHMEN)) return null;
    for (const e of PARTIZIPIEN) {
      if (!l.endsWith(e[0])) continue;
      if (l === e[0] && (e[2] === true || (e[2] === 'e' && endung === 'e'))) continue;
      return e;
    }
    return null;
  }

  function partizip(m, t, vorher) {
    let stamm;
    let endung;
    let rest = '';
    if (m[1]) {
      stamm = m[1].replace(/[\s-]+/g, ''); // »zu Fuß Gehend« → »zuFußGehend«
      endung = m[2];
    } else {
      // im Wort die Stelle suchen, an der ein bekanntes Partizip endet
      const w = m[3];
      const l = w.toLowerCase();
      for (let i = l.indexOf('end'); i >= 0 && !stamm; i = l.indexOf('end', i + 1)) {
        const schluss = /^(?:(e[nrm]?)|en(\p{Ll}+))$/u.exec(w.slice(i + 3));
        if (!schluss || !partizipEintrag(l.slice(0, i + 3), schluss[1] || 'en')) continue;
        stamm = w.slice(0, i + 3);
        endung = schluss[1] || 'en';
        rest = schluss[2] || '';
      }
      if (!stamm) return null;
    }
    const eintrag = partizipEintrag(stamm.toLowerCase(), endung);
    if (!eintrag) return null;
    const kopf = stamm.slice(0, stamm.length - eintrag[0].length);
    const wort = kopf
      ? kopf + (kopf.endsWith('-') ? eintrag[1] : eintrag[1].toLowerCase())
      : eintrag[1];
    const f = formen(wort);

    const ende = m.index + m[0].length;
    const voll = vorher + t;
    const pos = vorher.length + m.index;
    if (rest) return f.fuge + rest; // Studierendenwerk → Studentenwerk
    if (endung === 'en' && t[ende] === '-' && /\p{L}/u.test(t[ende + 1] || '')) return f.fuge;

    // »Pflegende Angehörige«, »Teilnehmende Schulen«: am Satzanfang ein Adjektiv
    const davor = voll.slice(Math.max(0, pos - 20), pos).trimEnd();
    const satzanfang = davor === '' || SATZANFANG.has(davor[davor.length - 1]);
    if (satzanfang && /^\s+\p{Lu}/u.test(t.slice(ende, ende + 12))) return null;

    // »professionell Pflegende«: mit Adverb davor ist das Partizip noch Verbform
    const adverb = /(?<!\p{L})(\p{Ll}+)$/u.exec(davor);
    if (adverb && /(?:ell|lich|ig|isch|los|bar|sam)$/.test(adverb[1]) &&
        !KEIN_ADVERB.has(adverb[1])) return null;

    const k = kontext(voll, pos);
    let dw = k.det ? k.det.w.toLowerCase() : '';
    const kontraktion = !!(k.det && k.det.kontraktion);
    if (dw === 'das') {
      // »das Spielende« ist ein Ende. Nach Komma, in einer Aufzählung oder mit
      // anderer Endung ist »das« kein Artikel zu diesem Wort.
      if (endung === 'e' && !k.koord && k.davor !== ',') return null;
      dw = '';
    }
    if (kontraktion && dw === 'der') return null; // »zur Studierenden«: eine bestimmte Frau
    const letztesAdj = k.adj.length ? k.adj[k.adj.length - 1].w.toLowerCase() : '';

    if (endung === 'e') {
      if (!dw && KOPULA_EINZAHL.has(k.halt)) return null; // »Sie ist Studierende«
      if (!dw) return f.pl; // Studierende, viele Studierende
      if (kontraktion) return null;
      if (DER_NOM.has(dw)) return f.sg; // der Studierende
      if (MEHRZAHL_E.has(dw)) return f.pl; // einige Studierende
      return null; // die/eine Studierende: eine bestimmte Frau
    }
    if (endung === 'em') return f.obl;
    if (endung === 'er') {
      if (EIN_TYP.test(dw)) return f.sg; // ein Studierender
      if (/^(?:aller|einiger|mehrerer)$/.test(dw)) return f.pl;
      if (dw) return null;
      if (MENGE_ER.has(letztesAdj)) return f.pl; // vieler Studierender
      if (!k.adj.length && k.haltNomen) return 'der ' + f.pl; // die Zahl Studierender
      return f.sg;
    }
    // Endung -en
    if (!dw) return /e$/.test(letztesAdj) ? f.pl : f.datpl; // sämtliche … / mit Studierenden
    if (dw === 'einer' || dw === 'jeder') return null; // einer Studierenden: eine Frau
    if (kontraktion || /em$/.test(dw)) return f.obl; // dem Studierenden
    if (/es$/.test(dw)) return f.gen; // des Studierenden
    if (/er$/.test(dw)) return f.pl; // der Studierenden: Genitiv Mehrzahl
    if (/en$/.test(dw)) {
      if (dw === 'einen') return f.obl;
      if (/^(?:allen|einigen|mehreren)$/.test(dw)) return f.datpl;
      const pr = k.praep ? k.praep.w : '';
      if (PRAEP_AKK.has(pr) || (dw === 'keinen' && !PRAEP_DAT.has(pr))) return f.obl;
      return f.datpl; // den Studierenden
    }
    return f.pl; // die, alle, unsere Studierenden
  }

  function gruppePartizip(fa, vorher) {
    fa.lauf(RE_PARTIZIP, (m, t) => partizip(m, t, vorher));
  }

  // ---------------------------------------------------------------------
  // Gruppe »feiertage«: an Weihnachten → zu Weihnachten
  // ---------------------------------------------------------------------

  // Feste stehen mit »zu«, einzelne Tage mit »am«.
  const FESTE = ['Weihnachten', 'Ostern', 'Pfingsten', 'S[iy]lvester', 'Neujahr', 'Allerheiligen',
    'Allerseelen', 'Fronleichnam', R`Christi\s+Himmelfahrt`, R`Mariä\s+Himmelfahrt`,
    'Himmelfahrt', 'Fasching', 'Fastnacht', 'Karneval', 'Halloween', 'Erntedank', 'Dreikönig',
    R`Heilige?\s+Drei\s+Könige`, 'Lichtmess', 'Chanukka', 'Pessach', 'Thanksgiving'];
  const FESTTAGE = ['Heiligabend', 'Karfreitag', 'Gründonnerstag', 'Aschermittwoch',
    'Rosenmontag', 'Ostersonntag', 'Ostermontag', 'Pfingstsonntag', 'Pfingstmontag',
    'Neujahrstag', 'S[iy]lvesterabend', 'Muttertag', 'Vatertag', 'Valentinstag',
    'Reformationstag', 'Totensonntag', 'Volkstrauertag', 'Nikolaustag', 'Dreikönigstag',
    'Martinstag'];
  const RE_FEIERTAG = re(VOR + R`([Aa]n)(\s+)(?:(` + FESTE.join('|') + ')|(' +
    FESTTAGE.join('|') + '))' + NACH);
  const VERDACHT_FEIERTAG = new RegExp(R`[Aa]n\s+(?:` + FESTE.concat(FESTTAGE).join('|') + ')', 'u');

  // »an« gehört hier zum Verb und bleibt: an Weihnachten denken, was mir an Ostern gefällt.
  // Nur ganze Wörter, sonst zählen auch »Teilnehmer«, »Denkmal« oder »gewöhnlich«.
  const AN_VERB = new RegExp(R`(?<!\p{L})(?:` +
    R`[Dd]enk(?:en?|s?t)?|[Dd]achte(?:n|st|t)?|gedacht|[Ee]rinner\p{L}*|[Gg]laub(?:en?|s?t|ten?)?|` +
    R`[Gg]ewöhn(?:en?|s?t|ten?)|[Zz]weif(?:le|el(?:n|s?t|ten?))|[Oo]rientier(?:en?|s?t|ten?)|` +
    R`[Vv]erdien(?:en?|s?t|ten?)|[Tt]eiln(?:ehmen?|immt|ahm(?:en)?)|teilzunehmen|teilgenommen|` +
    R`[Ff]esth(?:alten?|ält|ielt(?:en)?)|[Gg]efällt|[Gg]efiel(?:en)?|gefallen|` +
    R`[Ss]tört|stören|störten?|[Nn]ervt|nerven|nervten?|[Hh]asst|hassen?|hassten?|` +
    R`[Ss]chätzt|schätzen?|schätzten?|liebst|liebt|lieben?|liebten?|geliebt|` +
    R`mag|magst|mögen|mögt|mochten?|hängt|hängen|hing|ändert|ändern|änderte)(?!\p{L})`, 'u');
  // … oder zum Substantiv davor: Kindheitserinnerungen an Ostern, die Freude der Kinder an …
  const AN_NOMEN = new RegExp(R`(?:[Ee]rinnerung(?:en)?|[Gg]edanken?|[Ff]reude|[Ss]paß|[Ii]nteresse|` +
    R`[Kk]ritik|[Aa]nteil|[Mm]angel|[Bb]edarf|[Aa]nlehnung|[Zz]weifel|[Gg]ewöhnung|` +
    R`[Oo]rientierung|[Tt]eilnahme|Gefallen)(?:\s+(?:der|des|von|vieler)(?:\s+\p{L}+){1,2})?` +
    R`(?:\s+(?:mehr|auch|nur|selbst|gerade|besonders|hat|haben|hatten?|findet|finden|fand))*\s+$`, 'u');
  const AN_DAVOR = new Set(['bis', 'nah', 'nahe', 'näher', 'dicht', 'reich', 'schuld', 'vorbei',
    'dran', 'etwas', 'nichts', 'alles', 'viel', 'vieles', 'wenig', 'einiges', 'manches',
    'brief', 'mail', 'nachricht', 'gruß', 'grüße', 'dank', 'frage', 'karte', 'appell',
    'alternative', 'alternativen']); // »Alternative zu Silvester« hieße etwas anderes
  // »der Opfer gedenken« steht mit dem Genitiv, das »an« gehört dann nicht dazu
  const GEDENKEN = new RegExp(R`(?<!\p{L})(?:wird|wurde|soll|sollte)\s+` +
    R`(?:(?:auch|erneut|wieder|gemeinsam)\s+)?(?:der|des|aller|derer|ihrer)\s` +
    R`.*(?<!\p{L})gedacht(?!\p{L})`, 'u');
  // »Silvester« vor einem großgeschriebenen Wort ist meist der Tag (»an Silvester Böller
  // zünden«), selten ein Vorname: »der Preis ging an Silvester Meier«
  const PERSON_DAVOR = new RegExp(R`(?:(?<!\p{L})(?:geht|gehen|ging|gingen|schreibt|schrieb|` +
    R`(?:wende[nt]|wandten?|richtete?n?)\s+(?:\p{L}+\s+)?sich|` +
    R`(?:übergab|übergibt|überreichte?|verlieh|verleiht|vergab|vergibt)(?!\p{L}).*)|` +
    R`[Pp]reis|[Mm]edaille|[Aa]uszeichnung|[Uu]rkunde|[Hh]ommage|[Üü]bergabe|[Rr]olle|` +
    R`[Aa]uftrag|[Aa]nfrage|[Mm]ord)\s+$`, 'u');
  const PERSON_DANACH = new RegExp(R`^\s+(?:(?:Stallone|Groth|McCoy)|` +
    R`\p{Lu}[\p{L}\-]*\s+(?:verliehen|vergeben|übergeben|überreicht|gerichtet))(?!\p{L})`, 'u');
  const TEILSATZ = /[.!?;:,]|\s[-–—]\s/u;

  function feiertag(m, t, vorher) {
    const voll = vorher + t;
    const pos = vorher.length + m.index;
    const ende = pos + m[0].length;
    const fest = m[3] || m[4];
    // der Teilsatz um die Fundstelle, begrenzt durch Satzzeichen
    const rechts = voll.slice(ende, ende + 160);
    const davor = voll.slice(Math.max(0, pos - 160), pos).split(TEILSATZ).pop();
    const danach = rechts.split(TEILSATZ)[0];
    if ((AN_VERB.test(davor) || AN_VERB.test(danach)) && !GEDENKEN.test(davor + danach)) return null;
    if (AN_NOMEN.test(davor)) return null;
    const wortDavor = /([\p{L}]+)\s+$/u.exec(davor);
    if (wortDavor && AN_DAVOR.has(wortDavor[1].toLowerCase())) return null;
    if (/(?<!\p{L})[Dd]as\s+\p{Lu}\p{L}*e\s+$/u.test(davor)) return null; // das Schöne an …
    if (/^-\p{L}/u.test(rechts)) return null; // Teil einer Zusammensetzung
    if (/^S[iy]lvester$/.test(fest) && /^\s+\p{Lu}/u.test(rechts) &&
        (PERSON_DAVOR.test(davor) || PERSON_DANACH.test(rechts))) return null; // der Vorname
    return wie(m[1], m[3] ? 'zu' : 'am') + m[2] + fest;
  }

  function gruppeFeiertage(fa, vorher) {
    fa.lauf(RE_FEIERTAG, (m, t) => feiertag(m, t, vorher));
  }

  // ---------------------------------------------------------------------
  // Gruppe »jahreszahl«: in 2024 → im Jahr 2024
  // ---------------------------------------------------------------------

  const JAHR = R`(?:1[5-9]|20)\d\d`;
  // 1 in · 2 Leerraum · 3 Jahr · 4 weitere Jahre (», 2023 und 2024«) · 5 Bindewort
  const RE_JAHR = re(VOR + R`([Ii]n)(\s+)(` + JAHR + R`)((?:\s*,\s*` + JAHR +
    R`)*\s*(und|sowie|bis|oder|[-–/])\s*` + JAHR + R`)?(?![\p{L}\p{N}]|[.,:\-–]\d)`);
  const VERDACHT_JAHR = /[Ii]n\s+(?:1[5-9]|20)\d\d/;
  // Folgt ein Substantiv oder eine Einheit, kann die Zahl eine Menge sein oder
  // »in« zum Substantiv gehören: in 2000 Metern Höhe, in 2024 Fällen, in 2000 m
  const RE_MENGE = /^\s*(?:(?:m|km|cm|mm|kg|g|l|ha)(?![\p{L}])|[°%€$])|^\s+\p{Lu}/u;
  // »in 2024 erschienenen Büchern«: »in« gehört zum Substantiv dahinter
  const RE_ATTRIBUT = /^\s+(\p{Ll}+e[nr])\s+\p{Lu}/u;
  const KEIN_ATTRIBUT = new Set(['werden', 'wurden', 'haben', 'hatten', 'waren', 'sollen',
    'sollten', 'wollen', 'wollten', 'können', 'konnten', 'müssen', 'mussten', 'kamen', 'gingen',
    'stiegen', 'sanken', 'lagen', 'gaben', 'aber', 'oder', 'wieder', 'immer']);

  // »in 2024« ist auch gutes Englisch. Ersetzt wird nur in deutschem Text.
  const WOERTER_DE = new RegExp(R`(?<!\p{L})(?:der|die|das|und|ist|wurden?|haben|hat|wir|nicht|` +
    R`mit|für|auch|sich|eine?|den|dem|des|im|zu|von|auf|wird|sind|bei|nach|über|dass|oder|` +
    R`aber|noch|schon|mehr|als|wie|es|sie|er|ich)(?!\p{L})|[äöüß]`, 'giu');
  const WOERTER_EN = new RegExp(R`(?<!\p{L})(?:the|and|were|is|are|of|for|with|has|have|had|` +
    R`by|to|from|that|this|we|our|be|been|at|on|its|their|more|than|but)` +
    R`(?!\p{L})`, 'giu');

  function istDeutsch(voll, pos, ende, sprache) {
    const umfeld = voll.slice(Math.max(0, pos - 140), pos) + ' ' + voll.slice(ende, ende + 140);
    const de = (umfeld.match(WOERTER_DE) || []).length;
    const en = (umfeld.match(WOERTER_EN) || []).length;
    if (de !== en) return de > en;
    return !sprache || /^de/i.test(sprache); // kein Anhalt im Text: Sprache der Seite
  }

  function jahreszahl(m, t, vorher, sprache) {
    const voll = vorher + t;
    const pos = vorher.length + m.index;
    const ende = pos + m[0].length;
    const danach = voll.slice(ende, ende + 60);
    if (RE_MENGE.test(danach)) return null;
    const attribut = RE_ATTRIBUT.exec(danach);
    if (attribut && !DET.has(attribut[1]) && !KEIN_ATTRIBUT.has(attribut[1])) return null;
    if (!istDeutsch(voll, pos, ende, sprache)) return null;
    const mehrere = m[4] && m[5] !== 'oder';
    return wie(m[1], mehrere ? 'in den Jahren' : 'im Jahr') + m[2] + m[3] + (m[4] || '');
  }

  function gruppeJahreszahl(fa, vorher, sprache) {
    fa.lauf(RE_JAHR, (m, t) => jahreszahl(m, t, vorher, sprache));
  }

  // ---------------------------------------------------------------------
  // Gruppe »eigene«: Ersetzungsliste des Nutzers
  // ---------------------------------------------------------------------

  const maskiere = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
  const eigeneMuster = new WeakMap();

  function musterFuer(liste) {
    let fertig = eigeneMuster.get(liste);
    if (fertig) return fertig;
    fertig = [];
    for (const e of liste) {
      const von = String((e && e.von) || '').trim();
      if (!von) continue;
      const nach = String((e && e.nach) || '');
      const grossVon = gross(von);
      let muster = '(' + maskiere(von) + ')';
      if (grossVon !== von) muster += '|(' + maskiere(grossVon) + ')'; // auch am Satzanfang
      if (e.wort !== false) muster = VOR + '(?:' + muster + ')' + NACH;
      fertig.push({ muster: re(muster), nach });
    }
    eigeneMuster.set(liste, fertig);
    return fertig;
  }

  function gruppeEigene(fa, liste) {
    for (const regel of musterFuer(liste)) {
      fa.lauf(regel.muster, (m) => (m[2] !== undefined ? gross(regel.nach) : regel.nach));
    }
  }

  // ---------------------------------------------------------------------
  // Schnittstelle
  // ---------------------------------------------------------------------

  const UNSICHTBAR = /[\u00ad\u200b]/;
  const UNSICHTBAR_ALLE = /[\u00ad\u200b]/g;
  const GRUPPEN = { paare: true, doppel: true, zeichen: true, partizip: true, feiertage: true,
    jahreszahl: true, eigene: true };

  /**
   * Schreibt einen Text um.
   * optionen: { gruppen: {paare, doppel, zeichen, partizip, feiertage, jahreszahl, eigene},
   *             eigene: [{von, nach, wort}],
   *             sprache: lang-Angabe der Seite, falls bekannt (für »in 2024«),
   *             vorher: Text unmittelbar vor diesem Stück (nur zum Erkennen des Falls) }
   * Ergebnis: { text, stellen: [{start, ende, original}] } – Stellen im neuen Text.
   */
  function umschreiben(text, optionen) {
    const o = optionen || {};
    const g = Object.assign({}, GRUPPEN, o.gruppen);
    // Weiche Trennstellen und breitenlose Leerzeichen zerteilen Wörter unsichtbar
    // (»Po\u00adli\u00adzis\u00adt:in\u00adnen«). Die Regeln laufen über den Text ohne sie.
    const roh = String(text);
    const getrennt = UNSICHTBAR.test(roh);
    const vorher = (o.vorher || '').replace(UNSICHTBAR_ALLE, '');
    const fa = new Fassung(getrennt ? roh.replace(UNSICHTBAR_ALLE, '') : roh);
    // Die eigene Liste läuft zuerst: Was der Nutzer festlegt, hat Vorrang.
    if (g.eigene && Array.isArray(o.eigene) && o.eigene.length) gruppeEigene(fa, o.eigene);
    if (g.paare) gruppePaare(fa);
    if (g.doppel) gruppeDoppel(fa);
    if (g.zeichen && VERDACHT_ZEICHEN.test(fa.t)) gruppeZeichen(fa, vorher);
    if (g.partizip && VERDACHT_PARTIZIP.test(fa.t)) gruppePartizip(fa, vorher);
    if (g.feiertage && VERDACHT_FEIERTAG.test(fa.t)) gruppeFeiertage(fa, vorher);
    if (g.jahreszahl && VERDACHT_JAHR.test(fa.t)) gruppeJahreszahl(fa, vorher, o.sprache || '');
    if (getrennt && !fa.marken.length) return { text: roh, stellen: [] }; // nichts zu tun
    return {
      text: fa.t,
      stellen: fa.marken.map((k) => ({ start: k.s, ende: k.e, original: k.o })),
    };
  }

  const api = {
    umschreiben,
    /** Lohnt es, den Text davor mitzugeben? */
    brauchtKontext: (text) => UNSICHTBAR.test(text) || VERDACHT_ZEICHEN.test(text) ||
      VERDACHT_PARTIZIP.test(text) || VERDACHT_FEIERTAG.test(text) || VERDACHT_JAHR.test(text),
    formen,
  };

  root.HochdeutschBitte = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
