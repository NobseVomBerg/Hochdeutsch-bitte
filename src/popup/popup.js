/* Hochdeutsch bitte – Aufklappfenster am Symbol */
(async function () {
  'use strict';

  const api = globalThis.browser || globalThis.chrome;
  const E = globalThis.HDBEinstellungen;
  const $ = (id) => document.getElementById(id);

  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const host = E.hostVon((tab && tab.url) || '');
  let einstellungen = await E.laden();

  $('version').textContent = 'v' + api.runtime.getManifest().version;

  function zeigen() {
    $('aktiv').checked = einstellungen.aktiv;
    $('markieren').checked = einstellungen.markieren;
    $('seite').checked = !E.ausgenommen(host, einstellungen.ausnahmen);
    $('seite').disabled = !host;
    $('host').textContent = host || 'Hier nicht verfügbar';
  }

  async function geaendert() {
    await E.speichern(einstellungen);
    $('neuladen').hidden = !tab;
    zeigen();
  }

  async function standZeigen() {
    const stand = $('stand');
    if (!host) { stand.textContent = 'Auf dieser Seite arbeitet die Erweiterung nicht.'; return; }
    if (!einstellungen.aktiv) { stand.textContent = 'Ausgeschaltet.'; return; }
    if (E.ausgenommen(host, einstellungen.ausnahmen)) {
      stand.textContent = 'Auf dieser Website ausgeschaltet.';
      return;
    }
    let anzahl = 0;
    try {
      const antwort = await api.runtime.sendMessage({ typ: 'stand', tabId: tab.id });
      anzahl = (antwort && antwort.anzahl) || 0;
    } catch (e) {
      anzahl = 0;
    }
    stand.textContent = '';
    const zahl = document.createElement('strong');
    zahl.textContent = String(anzahl);
    stand.append(zahl, anzahl === 1 ? ' Stelle auf dieser Seite geändert' : ' Stellen auf dieser Seite geändert');
  }

  $('aktiv').addEventListener('change', (e) => {
    einstellungen.aktiv = e.target.checked;
    geaendert();
  });
  $('markieren').addEventListener('change', (e) => {
    einstellungen.markieren = e.target.checked;
    geaendert();
  });
  $('seite').addEventListener('change', (e) => {
    const ohne = einstellungen.ausnahmen.filter((a) => !(host === a || host.endsWith('.' + a)));
    einstellungen.ausnahmen = e.target.checked ? ohne : [...ohne, host];
    geaendert();
  });
  $('neuladen').addEventListener('click', async () => {
    await api.tabs.reload(tab.id);
    window.close();
  });
  $('optionen').addEventListener('click', async () => {
    await api.runtime.openOptionsPage();
    window.close();
  });

  zeigen();
  standZeigen();
})();
