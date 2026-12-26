/*
 * Hochdeutsch bitte – Content-Script.
 * Geht die Textknoten der Seite durch, schreibt sie um und bleibt per
 * MutationObserver an nachgeladenen Inhalten dran. Eingabefelder, Editoren
 * und Quelltext bleiben unangetastet.
 */
(function () {
  'use strict';

  const api = globalThis.browser || globalThis.chrome;
  const HDB = globalThis.HochdeutschBitte;
  if (!api || !api.runtime || !HDB) return;

  const XHTML = 'http://www.w3.org/1999/xhtml';
  const AUSLASSEN = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT',
    'OPTION', 'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'TT', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE',
    'CANVAS', 'MATH']);
  const EDITOR = '.CodeMirror, .cm-editor, .monaco-editor, .ace_editor, [role="textbox"], [data-hdb]';
  const INLINE = new Set(['A', 'ABBR', 'B', 'BDI', 'BDO', 'CITE', 'DFN', 'EM', 'FONT', 'I', 'INS',
    'DEL', 'MARK', 'Q', 'S', 'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'U', 'TIME']);
  const ZEITSCHEIBE_MS = 12;

  let cfg = null;
  let anzahl = 0;
  let meldung = 0;
  const erledigt = new WeakMap(); // Textknoten → Text, den wir hineingeschrieben haben
  const schlange = [];
  let kopf = 0;
  let geplant = false;

  function elementAuslassen(el) {
    return AUSLASSEN.has(el.nodeName.toUpperCase()) || el.isContentEditable === true ||
      (typeof el.matches === 'function' && el.matches(EDITOR));
  }

  function liegtImAusgelassenen(knoten) {
    for (let el = knoten.parentElement; el; el = el.parentElement) {
      if (elementAuslassen(el)) return true;
    }
    return false;
  }

  /** Text unmittelbar vor dem Knoten, über Inline-Elemente hinweg (für den Fall). */
  function textDavor(knoten) {
    let n = knoten;
    let s = '';
    for (let schritt = 0; schritt < 6 && s.length < 120; schritt++) {
      const v = n.previousSibling;
      if (!v) {
        const eltern = n.parentNode;
        if (!eltern || eltern.nodeType !== 1 || !INLINE.has(eltern.nodeName)) break;
        n = eltern;
        continue;
      }
      if (v.nodeType === 1 && !INLINE.has(v.nodeName)) break;
      if (v.nodeType === 1 || v.nodeType === 3) s = (v.textContent || '').slice(-120) + s;
      n = v;
    }
    return s.slice(-120);
  }

  /** lang-Angabe, die für das Element gilt (leer, wenn die Seite keine macht). */
  function spracheVon(el) {
    const traeger = el.nodeType === 1 && typeof el.closest === 'function' ? el.closest('[lang]') : null;
    return (traeger && traeger.getAttribute('lang')) || '';
  }

  function neuerText(text) {
    const k = document.createTextNode(text);
    erledigt.set(k, text);
    return k;
  }

  function verarbeite(knoten) {
    const text = knoten.data;
    if (text.length < 3 || erledigt.get(knoten) === text) return;
    const eltern = knoten.parentNode;
    if (!eltern || !knoten.isConnected) return;

    const mitUmfeld = HDB.brauchtKontext(text);
    const erg = HDB.umschreiben(text, {
      gruppen: cfg.gruppen,
      eigene: cfg.eigene,
      vorher: mitUmfeld ? textDavor(knoten) : '',
      sprache: mitUmfeld ? spracheVon(eltern) : '',
    });
    if (!erg.stellen.length) return;

    anzahl += erg.stellen.length;
    melden();

    const markierbar = cfg.markieren && eltern.nodeType === 1 &&
      eltern.namespaceURI === XHTML && eltern.nodeName !== 'TITLE';
    if (!markierbar) {
      erledigt.set(knoten, erg.text);
      knoten.data = erg.text;
      return;
    }
    const stueck = document.createDocumentFragment();
    let p = 0;
    for (const s of erg.stellen) {
      if (s.start > p) stueck.append(neuerText(erg.text.slice(p, s.start)));
      if (s.ende > s.start) {
        const marke = document.createElement('span');
        marke.setAttribute('data-hdb', '');
        marke.title = 'Original: ' + s.original;
        marke.textContent = erg.text.slice(s.start, s.ende);
        stueck.append(marke);
      }
      p = s.ende;
    }
    if (p < erg.text.length) stueck.append(neuerText(erg.text.slice(p)));
    eltern.replaceChild(stueck, knoten);
  }

  function einreihen(knoten) {
    if (knoten.nodeType === 3) {
      if (!liegtImAusgelassenen(knoten)) schlange.push(knoten);
      return;
    }
    if (knoten.nodeType !== 1 && knoten.nodeType !== 9) return;
    if (knoten.nodeType === 1 && (elementAuslassen(knoten) || liegtImAusgelassenen(knoten))) return;
    const lauf = document.createTreeWalker(knoten, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
        return elementAuslassen(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
      },
    });
    for (let n = lauf.nextNode(); n; n = lauf.nextNode()) schlange.push(n);
  }

  /** Arbeitet die Schlange in kurzen Zeitscheiben ab, damit große Seiten nicht stocken. */
  function abarbeiten() {
    geplant = false;
    const schluss = performance.now() + ZEITSCHEIBE_MS;
    // in Lesereihenfolge, damit der Text davor schon umgeschrieben ist
    while (kopf < schlange.length) {
      const knoten = schlange[kopf++];
      try {
        verarbeite(knoten);
      } catch (e) {
        // ein einzelner Knoten darf die Seite nicht aufhalten
      }
      if (kopf < schlange.length && performance.now() > schluss) {
        geplant = true;
        setTimeout(abarbeiten, 0);
        return;
      }
    }
    schlange.length = 0;
    kopf = 0;
  }

  function melden() {
    if (meldung) return;
    meldung = setTimeout(() => {
      meldung = 0;
      const p = api.runtime.sendMessage({ typ: 'zaehler', anzahl });
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }, 400);
  }

  /** Ohne Maus gibt es keinen Tooltip: Antippen blendet das Original ein und wieder aus. */
  function antippen(e) {
    const marke = e.target && typeof e.target.closest === 'function' && e.target.closest('span[data-hdb]');
    if (marke) marke.setAttribute('data-hdb', marke.getAttribute('data-hdb') ? '' : 'offen');
  }

  function los() {
    einreihen(document);
    abarbeiten();
    if (cfg.markieren) document.addEventListener('click', antippen, true);
    new MutationObserver((aenderungen) => {
      for (const a of aenderungen) {
        if (a.type === 'characterData') einreihen(a.target);
        else for (const n of a.addedNodes) einreihen(n);
      }
      if (schlange.length && !geplant) abarbeiten();
    }).observe(document, { childList: true, subtree: true, characterData: true });
  }

  Promise.resolve(api.runtime.sendMessage({ typ: 'start' })).then((antwort) => {
    if (!antwort || !antwort.aktiv || !antwort.einstellungen) return;
    cfg = antwort.einstellungen;
    los();
  }, () => {});
})();
