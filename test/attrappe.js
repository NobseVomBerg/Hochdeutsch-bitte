/*
 * Attrappe der Erweiterungs-Schnittstelle, damit Content-Script, Aufklappfenster
 * und Einstellungsseite ohne installierte Erweiterung im Browser laufen
 * (test/seite.html, test/vorschau.html). Gehört nicht zur Erweiterung.
 */
(function () {
  'use strict';

  const parameter = new URLSearchParams(location.search);

  // Für die Bildschirmfotos (mozilla/bilder.ps1):
  //   ?hell             helle Darstellung, auch wenn der Rechner dunkel eingestellt ist
  //   ?ab=ausprobieren  Abschnitte vor dem genannten ausblenden (ein Foto zeigt nur den Seitenanfang)
  if (parameter.has('hell')) document.documentElement.style.colorScheme = 'light';
  if (parameter.get('ab')) {
    document.addEventListener('DOMContentLoaded', () => {
      const ziel = document.getElementById(parameter.get('ab'));
      for (let v = ziel && ziel.previousElementSibling; v && v.tagName === 'SECTION';) {
        const davor = v.previousElementSibling;
        v.remove();
        v = davor;
      }
    });
  }
  const lager = {
    async get(k) {
      const v = localStorage.getItem('hdb:' + k);
      if (!v && k === 'einstellungen' && (parameter.has('beispiel') || parameter.has('markieren'))) {
        // Zustand für die Bildschirmfotos: Beispielzeilen, Markierung eingeschaltet
        return { einstellungen: {
          markieren: parameter.has('markieren'),
          eigene: parameter.has('beispiel') ? [
            { von: 'Lehrende', nach: 'Dozenten', wort: true },
            { von: 'Lernende', nach: 'Schüler', wort: true },
          ] : [],
        } };
      }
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
        if (n.typ === 'stand') return { anzahl: Number(parameter.get('stand')) || 17 };
        return undefined;
      },
      openOptionsPage() {},
      getManifest() {
        // die echte Versionsnummer, damit Vorschau und Bildschirmfotos stimmen
        try {
          const anfrage = new XMLHttpRequest();
          anfrage.open('GET', '/manifest.json', false);
          anfrage.send();
          return JSON.parse(anfrage.responseText);
        } catch (e) {
          return { version: '0.0.0' };
        }
      },
    },
    tabs: {
      async query() { return [{ id: 1, url: 'https://www.beispiel.de/artikel' }]; },
      async reload() {},
    },
  };
})();
