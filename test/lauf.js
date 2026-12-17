// Regeltests in Node: node test/lauf.js
const HDB = require('../src/regeln.js');
const { pruefen } = require('./faelle.js');

const e = pruefen(HDB);
for (const f of e.fehler) {
  console.log(`[${f.gruppe}] ${f.eingabe}\n   erwartet: ${f.erwartet}\n   ist:      ${f.ist}`);
}
console.log(`${e.gesamt - e.fehler.length} von ${e.gesamt} bestanden`);
process.exit(e.fehler.length ? 1 : 0);
