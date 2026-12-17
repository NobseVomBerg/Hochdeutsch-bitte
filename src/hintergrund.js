/*
 * Hochdeutsch bitte – Hintergrundskript.
 * Gibt den Content-Scripts ihre Einstellungen und führt den Zähler am Symbol.
 */
(function () {
  'use strict';

  const api = globalThis.browser || globalThis.chrome;
  const E = globalThis.HDBEinstellungen;
  const schluessel = (tabId) => 'tab' + tabId;

  // Zähler je Tab und Rahmen; liegt im Sitzungsspeicher, weil das
  // Hintergrundskript zwischendurch entladen wird.
  let kette = Promise.resolve();
  const nacheinander = (fn) => {
    kette = kette.then(fn, fn);
    return kette;
  };

  async function summe(tabId) {
    const k = schluessel(tabId);
    const stand = (await api.storage.session.get(k))[k] || {};
    return Object.values(stand).reduce((a, b) => a + b, 0);
  }

  async function zaehlerSetzen(tabId, frameId, anzahl, neuBeginnen) {
    const k = schluessel(tabId);
    const stand = neuBeginnen ? {} : (await api.storage.session.get(k))[k] || {};
    stand[frameId] = anzahl;
    await api.storage.session.set({ [k]: stand });
    const gesamt = Object.values(stand).reduce((a, b) => a + b, 0);
    const text = gesamt === 0 ? '' : gesamt > 999 ? '999+' : String(gesamt);
    await api.action.setBadgeBackgroundColor({ color: '#475569', tabId });
    await api.action.setBadgeText({ text, tabId });
  }

  async function start(sender) {
    const einstellungen = await E.laden();
    const tab = sender.tab;
    const host = E.hostVon((tab && tab.url) || sender.url || '');
    const aktiv = einstellungen.aktiv && !E.ausgenommen(host, einstellungen.ausnahmen);
    if (tab && sender.frameId === 0) {
      await nacheinander(() => zaehlerSetzen(tab.id, 0, 0, true));
    }
    return { aktiv, einstellungen };
  }

  api.runtime.onMessage.addListener((nachricht, sender, antworten) => {
    if (!nachricht || typeof nachricht.typ !== 'string') return false;
    if (nachricht.typ === 'start') {
      start(sender).then(antworten, () => antworten({ aktiv: false }));
      return true;
    }
    if (nachricht.typ === 'zaehler' && sender.tab) {
      const anzahl = Math.max(0, Number(nachricht.anzahl) || 0);
      nacheinander(() => zaehlerSetzen(sender.tab.id, sender.frameId || 0, anzahl, false));
      return false;
    }
    if (nachricht.typ === 'stand') {
      summe(nachricht.tabId).then((anzahl) => antworten({ anzahl }), () => antworten({ anzahl: 0 }));
      return true;
    }
    return false;
  });

  api.tabs.onRemoved.addListener((tabId) => {
    api.storage.session.remove(schluessel(tabId));
  });
})();
