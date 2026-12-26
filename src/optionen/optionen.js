/* Hochdeutsch bitte – Einstellungsseite */
(async function () {
  'use strict';

  const E = globalThis.HDBEinstellungen;
  const HDB = globalThis.HochdeutschBitte;
  const $ = (id) => document.getElementById(id);

  let einstellungen = await E.laden();
  let hinweis = 0;

  const api = globalThis.browser || globalThis.chrome;
  $('version').textContent = 'Hochdeutsch bitte, Version ' + api.runtime.getManifest().version;

  async function speichern() {
    await E.speichern(einstellungen);
    $('gespeichert').textContent = 'Gespeichert';
    clearTimeout(hinweis);
    hinweis = setTimeout(() => { $('gespeichert').textContent = ''; }, 1500);
    probeZeigen();
  }

  // --- Schalter -----------------------------------------------------------

  for (const feld of document.querySelectorAll('[data-gruppe]')) {
    feld.checked = einstellungen.gruppen[feld.dataset.gruppe] !== false;
    feld.addEventListener('change', () => {
      einstellungen.gruppen[feld.dataset.gruppe] = feld.checked;
      speichern();
    });
  }
  $('markieren').checked = einstellungen.markieren;
  $('markieren').addEventListener('change', (e) => {
    einstellungen.markieren = e.target.checked;
    speichern();
  });

  // --- Ausprobieren -------------------------------------------------------

  function probeZeigen() {
    const erg = HDB.umschreiben($('probe').value, {
      gruppen: einstellungen.gruppen,
      eigene: einstellungen.eigene.filter((e) => e.von),
    });
    const ziel = $('ergebnis');
    ziel.textContent = '';
    let p = 0;
    for (const s of erg.stellen) {
      ziel.append(erg.text.slice(p, s.start));
      const marke = document.createElement('span');
      marke.title = 'Original: ' + s.original;
      marke.textContent = erg.text.slice(s.start, s.ende);
      ziel.append(marke);
      p = s.ende;
    }
    ziel.append(erg.text.slice(p));
  }
  $('probe').addEventListener('input', probeZeigen);
  // ohne Maus kein Tooltip: Antippen blendet das Original ein und wieder aus
  $('ergebnis').addEventListener('click', (e) => {
    if (e.target.title) e.target.classList.toggle('offen');
  });

  // --- Eigene Ersetzungen -------------------------------------------------

  function zeile(eintrag) {
    const div = document.createElement('div');
    div.className = 'zeile';

    const von = document.createElement('input');
    von.type = 'text';
    von.value = eintrag.von || '';
    von.setAttribute('aria-label', 'Suchen');
    von.spellcheck = false;

    const nach = document.createElement('input');
    nach.type = 'text';
    nach.value = eintrag.nach || '';
    nach.setAttribute('aria-label', 'Ersetzen durch');
    nach.spellcheck = false;

    const wortLabel = document.createElement('label');
    const wort = document.createElement('input');
    wort.type = 'checkbox';
    wort.checked = eintrag.wort !== false;
    wortLabel.append(wort, 'nur ganzes Wort');

    const weg = document.createElement('button');
    weg.textContent = 'Entfernen';

    const uebernehmen = () => {
      eintrag.von = von.value;
      eintrag.nach = nach.value;
      eintrag.wort = wort.checked;
      // neue Liste, damit das Regelwerk seine Muster neu aufbaut
      einstellungen.eigene = einstellungen.eigene.slice();
      speichern();
    };
    von.addEventListener('change', uebernehmen);
    nach.addEventListener('change', uebernehmen);
    wort.addEventListener('change', uebernehmen);
    weg.addEventListener('click', () => {
      einstellungen.eigene = einstellungen.eigene.filter((e) => e !== eintrag);
      div.remove();
      speichern();
    });

    div.append(von, nach, wortLabel, weg);
    return div;
  }

  for (const eintrag of einstellungen.eigene) $('eigene').append(zeile(eintrag));
  $('neu').addEventListener('click', () => {
    const eintrag = { von: '', nach: '', wort: true };
    einstellungen.eigene = [...einstellungen.eigene, eintrag];
    const div = zeile(eintrag);
    $('eigene').append(div);
    div.querySelector('input').focus();
  });

  // --- Ausnahmen ----------------------------------------------------------

  $('ausnahmen').value = einstellungen.ausnahmen.join('\n');
  $('ausnahmen').addEventListener('change', (e) => {
    einstellungen.ausnahmen = e.target.value
      .split(/\s+/)
      .map((z) => z.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, ''))
      .filter(Boolean);
    e.target.value = einstellungen.ausnahmen.join('\n');
    speichern();
  });

  probeZeigen();
})();
