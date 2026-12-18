// Gibt den Abschnitt einer Version aus CHANGELOG.md aus, als Text für das
// Release bei GitHub:  node .github/notizen.js 0.4.1
const fs = require('fs');

const version = process.argv[2];
const zeilen = fs.readFileSync('CHANGELOG.md', 'utf8').split(/\r?\n/);
const start = zeilen.findIndex((z) => z === '## ' + version || z.startsWith('## ' + version + ' '));
if (!version || start < 0) {
  console.error('CHANGELOG.md hat keinen Abschnitt »## ' + version + '«.');
  process.exit(1);
}
let ende = zeilen.findIndex((z, i) => i > start && z.startsWith('## '));
if (ende < 0) ende = zeilen.length;
process.stdout.write(zeilen.slice(start + 1, ende).join('\n').trim() + '\n');
