const assert = require('node:assert/strict');
const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'admin.html'), 'utf8');
for (const [accion, texto] of [['openEtiquetasModal', 'Código de barra'], ['openEtiquetaPesoModal', 'Código de barra por peso']]) {
  const botones = html.split('onclick="' + accion + '()"');
  assert.equal(botones.length, 2);
  const visible = botones[1].split('</button>')[0].split('</i>').pop().trim().replace(/&oacute;/g, 'ó');
  assert.equal(visible, texto);
}
console.log('4 pasaron, 0 fallaron');
