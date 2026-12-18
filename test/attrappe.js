/*
 * Attrappe der Erweiterungs-Schnittstelle, damit Content-Script, Aufklappfenster
 * und Einstellungsseite ohne installierte Erweiterung im Browser laufen
 * (test/seite.html, test/vorschau.html). Gehört nicht zur Erweiterung.
 */
(function () {
  'use strict';

  const parameter = new URLSearchParams(location.search);
  const lager = {
    async get(k) {
      const v = localStorage.getItem('hdb:' + k);
      return v ? { [k]: JSON.parse(v) } : {};
    },
    async set(o) {
      for (const [k, v] of Object.entries(o)) localStorage.setItem('hdb:' + k, JSON.stringify(v));
    },
    async remove() {},
  };

  globalThis.browser = {
    storage: { local: lager, session: lager },
    runtime: {
      async sendMessage(n) {
        if (n.typ === 'start') {
          return {
            aktiv: true,
            einstellungen: {
              markieren: parameter.has('markieren'),
              gruppen: { zeichen: true, paare: true, doppel: true, partizip: true,
                feiertage: true, jahreszahl: true, eigene: true },
              eigene: [],
            },
          };
        }
        if (n.typ === 'zaehler') document.documentElement.dataset.zaehler = String(n.anzahl);
        if (n.typ === 'stand') return { anzahl: 17 };
        return undefined;
      },
      openOptionsPage() {},
      getManifest() { return { version: '0.0.0' }; },
    },
    tabs: {
      async query() { return [{ id: 1, url: 'https://www.beispiel.de/artikel' }]; },
      async reload() {},
    },
  };
})();
