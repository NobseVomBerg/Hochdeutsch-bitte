/*
 * Hochdeutsch bitte – Einstellungen: Vorgaben, Laden, Speichern.
 * Gemeinsam genutzt von Hintergrundskript, Aufklappfenster und Einstellungsseite.
 */
(function (root) {
  'use strict';

  const api = root.browser || root.chrome;

  const STANDARD = {
    aktiv: true,
    markieren: false, // geänderte Stellen unterstreichen, Original beim Überfahren
    gruppen: { zeichen: true, paare: true, doppel: true, partizip: true, feiertage: true,
      jahreszahl: true, eigene: true },
    ausnahmen: [], // Hostnamen, auf denen nichts geändert wird
    eigene: [], // {von, nach, wort}
  };

  function ergaenzen(e) {
    const roh = e && typeof e === 'object' ? e : {};
    return {
      aktiv: roh.aktiv !== false,
      markieren: roh.markieren === true,
      gruppen: Object.assign({}, STANDARD.gruppen, roh.gruppen),
      ausnahmen: Array.isArray(roh.ausnahmen) ? roh.ausnahmen.filter(Boolean) : [],
      eigene: Array.isArray(roh.eigene) ? roh.eigene : [],
    };
  }

  async function laden() {
    const gespeichert = await api.storage.local.get('einstellungen');
    return ergaenzen(gespeichert.einstellungen);
  }

  async function speichern(einstellungen) {
    await api.storage.local.set({ einstellungen: ergaenzen(einstellungen) });
  }

  /** Hostname einer Webadresse ohne »www.«, sonst leer (about:, file: …). */
  function hostVon(adresse) {
    try {
      const u = new URL(adresse);
      return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : '';
    } catch (e) {
      return '';
    }
  }

  function ausgenommen(host, liste) {
    if (!host) return false;
    return liste.some((a) => host === a || host.endsWith('.' + a));
  }

  root.HDBEinstellungen = { STANDARD, ergaenzen, laden, speichern, hostVon, ausgenommen };
})(globalThis);
