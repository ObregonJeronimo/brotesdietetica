/**
 * PRESUPUESTO EN PDF (11/12/2026).
 *
 * Pedido de Thiago, la versión simple: un botón "Presupuesto" en la venta de mostrador y en la
 * mayorista que baja un PDF con lo cargado. No registra nada.
 *
 * Lo que importa: que los números sean los de la venta (renglones, descuentos, cupón, envío y
 * total), que el costo y lo de puertas adentro no salgan, y que no escriba en la base.
 * Corre admin-presupuesto.js, admin-variantes.js, admin-escalas.js y las cuentas de admin.html de
 * verdad, con un PDF de mentira que anota lo que se escribe.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const HTML = leer('admin.html');
const PRE = leer('admin-presupuesto.js');

let ok = 0, fail = 0;
const t = (d, c, det) => {
  if (c) { ok++; console.log('  OK   ' + d); } else { fail++; console.log('  FALLA ' + d + (det !== undefined ? '   [' + JSON.stringify(det).slice(0, 400) + ']' : '')); }
};
function cuerpo(src, n) {
  const i = src.indexOf('function ' + n + '(');
  if (i < 0) throw new Error('no encontre ' + n);
  let p = 0, k;
  for (k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') p++;
    else if (src[k] === '}') { p--; if (!p) break; }
  }
  return src.slice(i, k + 1) + '\n';
}

const PRODS = [
  { id: 'ace', nombre: 'ACEITE OLIVA INT', nombreMostrado: 'Aceite de oliva', tipoVenta: 'unidad', precio: 8000, precioMayorista: 6500, costo: 5000, stock: 10 },
  { id: 'chi', nombre: 'Semilla de chía', tipoVenta: 'peso', precio: 21590, precioMayorista: 0, costo: 13000, stock: 5000 },
  { id: 'gra', nombre: 'Granola', gramaje: '500 g', tipoVenta: 'unidad', precio: 4500, precioMayorista: 3600, costo: 3500, stock: 4 },
  { id: 'cero', nombre: 'Sin precio', tipoVenta: 'unidad', precio: 0, precioMayorista: 0, costo: 900, stock: 4 },
  { id: 'm80', nombre: 'Mani RC', gramaje: '80 g', tipoVenta: 'unidad', precio: 1000, precioMayorista: 800, costo: 500, stock: 9 },
  { id: 'm160', nombre: 'Mani RC', gramaje: '160 g', gramajePadreId: 'm80', tipoVenta: 'unidad', precio: 1800, precioMayorista: 1500, costo: 900, stock: 9 },
  { id: 'al1', nombre: 'Alfajor ALG', nombreMostrado: 'Alfajor de algarroba', gramaje: 'x1', tipoVenta: 'unidad', precio: 1100, costo: 700, stock: 9 },
  { id: 'alf', nombre: 'Alfajor ALG x12', gramaje: 'x12', gramajePadreId: 'al1', tipoVenta: 'unidad', precio: 12000, costo: 8000, stock: 9 },
  { id: 'y1', nombre: 'Yerba x 1 kg', gramaje: '1 kg', tipoVenta: 'peso', precio: 5001, precioMayorista: 4000, costo: 3000, stock: 1000 },
  { id: 'y3', nombre: 'Yerba x 3 kg', gramaje: '3 kg', gramajePadreId: 'y1', tipoVenta: 'peso', precio: 4667, precioMayorista: 3800, costo: 2800, stock: 2500 },
];

function panel(o) {
  const nodos = {};
  const nodo = id => nodos[id] || (nodos[id] = { id, value: '', innerHTML: '', clases: new Set(),
    classList: { add: c => nodos[id].clases.add(c), remove: c => nodos[id].clases.delete(c), contains: c => nodos[id].clases.has(c) } });
  ['presupuestoModal', 'ventaCliente', 'ventaMayCliente', 'ventaDescuentoPct', 'ventaMayDescuentoPct', 'preCliente', 'preDias', 'preNota', 'preBajar'].forEach(nodo);
  const avisos = [], escrito = [], guardado = {};
  const tocaBase = () => { throw new Error('tocó la base'); };
  const ctx = { console, Math, Number, String, Object, Array, Set, Map, Date, JSON, Intl, Promise, parseInt, parseFloat, isNaN, RegExp,
    allProducts: PRODS, nodos, avisos, escrito,
    document: { getElementById: id => nodos[id] || null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({}) },
    localStorage: { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = v; } }, guardado,
    showAdminToast: (m, c) => avisos.push([m, c]), logAction: tocaBase, db: { collection: tocaBase, batch: tocaBase, runTransaction: tocaBase },
    NEGOCIO: { nombre: 'Brotes Dietética', direccionCompleta: 'Manuel de Falla, X5021 Córdoba', telefonoDisplay: '351', email: 'a@b', instagram: 'brotes' },
    setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.Image = class { set src(v) { setTimeout(() => this.onerror(), 0); } };
  ctx.jspdf = { jsPDF: function () {
    const d = { hojas: 1, hoja: 1, internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 }, getNumberOfPages: () => d.hojas },
      setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setFillColor() {}, setLineWidth() {}, line() {}, rect() {}, addImage() {},
      addPage() { d.hojas++; d.hoja = d.hojas; }, setPage(n) { d.hoja = n; },
      splitTextToSize: (s, w) => { const r = []; let x = ''; String(s).split(' ').forEach(p => { if ((x + ' ' + p).length * 1.8 > w && x) { r.push(x); x = p; } else x = x ? x + ' ' + p : p; }); r.push(x); return r; },
      text(s, x, y) { if (typeof s !== 'string') throw new Error('texto no es texto: ' + JSON.stringify(s)); escrito.push({ s, x, y, hoja: d.hoja }); },
      save(n) { ctx.archivo = n; } };
    return d; } };
  vm.createContext(ctx);
  const V = o || {};
  vm.runInContext('let ventaItems=' + JSON.stringify(V.min || []) + ';let ventaMayItems=' + JSON.stringify(V.may || []) + ';' +
    'let ventaTipoEntrega=' + JSON.stringify(V.entrega || 'retiro') + ';let ventaMayTipoEntrega=' + JSON.stringify(V.entrega || 'retiro') + ';' +
    'let ENVIO_PRECIO=2000,ENVIO_GRATIS_DESDE=100000,HACE_ENVIOS=false,editingVentaId=null,editingVentaMayId=null,ventasData=[];' +
    ['esPorPeso', 'fmtPeso', 'fmtCantidad', 'precioConDsc', 'subtotalItem', 'costoItem', 'calcularTotalesVenta', 'calcVentaMayTotales'].map(n => cuerpo(HTML, n)).join('') +
    cuerpo(leer('admin-costos.js'), '_mayoristaSinGanancia') + cuerpo(leer('admin-reporte-costos.js'), '_rcCampo'), ctx);
  vm.runInContext(leer('admin-variantes.js'), ctx);
  vm.runInContext(leer('admin-escalas.js'), ctx);
  vm.runInContext(PRE, ctx);
  if (V.dsc) { nodos.ventaDescuentoPct.value = String(V.dsc); nodos.ventaMayDescuentoPct.value = String(V.dsc); }
  if (V.cupon) ctx._pedidoCuponVenta = { codigo: 'X', monto: V.cupon };
  nodos.ventaCliente.value = V.cliente || ''; nodos.ventaMayCliente.value = V.cliente || '';
  ctx.evalua = s => vm.runInContext(s, ctx);
  return ctx;
}
const it = (id, cantidad, mas) => { const p = PRODS.find(x => x.id === id); return Object.assign({ id, nombre: p.nombre, precio: p.precio, costo: p.costo, cantidad, descuento: 0, tipoVenta: p.tipoVenta }, mas || {}); };
const textos = p => p.escrito.map(x => x.s);
const suma = d => d.lineas.reduce((s, l) => s + l.subtotal, 0);

(async () => {
  console.log('\n-- los números son los de la venta --');
  let p = panel({ min: [it('ace', 2, { descuento: 10 }), it('chi', 250), it('gra', 3)], cliente: 'Juan Pérez' });
  let d = p.presupuestoDatos('min');
  t('cada renglón con su cantidad, precio y subtotal', JSON.stringify(d.lineas.map(l => [l.cantidad, l.precio, l.subtotal])) ===
    JSON.stringify([['2', 7200, 14400], ['250 g', 21590, 5398], ['3', 4500, 13500]]), d.lineas);
  t('el total es el de la venta', d.total === p.evalua('calcularTotalesVenta().total') && d.total === 33298 && suma(d) === d.subtotal, d);
  t('el nombre público, y el tamaño si no lo dice', JSON.stringify(d.lineas.map(l => l.nombre)) === JSON.stringify(['Aceite de oliva', 'Semilla de chía', 'Granola 500 g']), d.lineas.map(l => l.nombre));
  t('el cliente de la venta', d.cliente === 'Juan Pérez');
  t('"Consumidor Final" no va como nombre', panel({ min: [it('gra', 1)], cliente: 'Consumidor Final' }).presupuestoDatos('min').cliente === '');

  p = panel({ min: [it('ace', 5), it('gra', 1)], dsc: 13.5, cupon: 1000, entrega: 'envio' });
  p.evalua('HACE_ENVIOS=true');
  d = p.presupuestoDatos('min');
  t('descuento general, cupón y envío: 44.500 - 6.008 - 1.000 + 2.000 = 39.492', d.subtotal === 44500 && d.descuentoMonto === 6008 && d.cuponMonto === 1000 && d.envio === 2000 && d.total === 39492, d);

  p.abrirPresupuesto('min');
  t('  la ventana dice las cuentas al lado del total', p.nodos.presupuestoModal.innerHTML.includes('Subtotal $44.500 · Descuento (13,5%) -$6.008 · Cupón -$1.000 · Envío $2.000</span>'), p.nodos.presupuestoModal.innerHTML.slice(-700));
  await p.presupuestoBajar();
  const tc = textos(p);
  t('  y el PDF también', ['Subtotal', '$44.500', 'Descuento (13,5%)', '-$6.008', 'Cupón', '-$1.000', 'Envío', '$2.000', '$39.492'].every(s => tc.includes(s)) && !tc.some(s => /Retiro/.test(s)), tc);

  p = panel({ min: [it('m80', 1), it('m160', 2)] });
  t('presentaciones: dice cuál es', JSON.stringify(p.presupuestoDatos('min').lineas.map(l => l.nombre)) === JSON.stringify(['Mani RC x 80 g', 'Mani RC x 160 g']), p.presupuestoDatos('min').lineas);

  p = panel({ min: [it('m80', 1), it('alf', 1)] });
  t('una presentación sin nombre público usa el de su producto', p.presupuestoDatos('min').lineas[1].nombre === 'Alfajor de algarroba x12', p.presupuestoDatos('min').lineas);

  const g = [it('y3', 2500, { nombre: 'Yerba', precio: 4667, escala: '3 kg', escalaId: 'y3' }), it('y1', 700, { nombre: 'Yerba', precio: 4667, escala: '3 kg', escalaId: 'y3' })];
  p = panel({ min: g });
  d = p.presupuestoDatos('min');
  t('un granel que sale de dos bolsas es una sola línea, con la suma', d.lineas.length === 1 && d.lineas[0].cantidad === '3,2 kg' && d.lineas[0].nombre === 'Yerba' && d.lineas[0].subtotal === 11668 + 3267 && d.total === 14935, d);

  console.log('\n-- mayorista --');
  p = panel({ may: [it('ace', 10, { precio: 6500 }), it('chi', 1000), it('gra', 2, { precio: 3600 })], dsc: 5, cliente: 'Almacén Sol' });
  d = p.presupuestoDatos('may');
  t('con sus precios y su descuento', d.may && d.subtotal === 65000 + 21590 + 7200 && d.total === p.evalua('calcVentaMayTotales().total') && d.total === 93790 - 4690, d);
  t('el nombre, como en la lista mayorista', d.lineas[0].nombre === 'ACEITE OLIVA INT');

  console.log('\n-- los avisos de la ventana (no salen en el PDF) --');
  let a = p.evalua("presupuestoAvisos('may',presupuestoDatos('may'))");
  t('sin precio mayorista, lo dice', a.some(x => /No tiene precio mayorista y va al de mostrador: Semilla de chía\./.test(x)), a);
  t('con el descuento no deja ganancia, lo dice con los números', a.some(x => /no ganás nada.*Granola \(\$3\.420, costó \$3\.500\)/.test(x)), a);
  p = panel({ min: [it('cero', 1), it('ace', 1)] });
  a = p.evalua("presupuestoAvisos('min',presupuestoDatos('min'))");
  t('un precio en $0, lo dice', a.length === 1 && /Está en \$0: Sin precio\./.test(a[0]), a);
  p = panel({ min: [it('ace', 1)] });
  t('si está todo bien, ninguno', p.evalua("presupuestoAvisos('min',presupuestoDatos('min'))").length === 0);

  console.log('\n-- la ventana y el PDF --');
  p = panel({});
  p.abrirPresupuesto('min');
  t('sin productos avisa y no abre', !p.nodos.presupuestoModal.clases.has('show') && /Agregá al menos un producto/.test(p.avisos[0][0]));

  p = panel({ min: [it('ace', 2, { descuento: 10 }), it('chi', 250)], cliente: 'Juan <b>Pérez</b>' });
  const antes = p.evalua('JSON.stringify(ventaItems)');
  p.abrirPresupuesto('min');
  const v = p.nodos.presupuestoModal.innerHTML;
  t('abre con el total de la venta', p.nodos.presupuestoModal.clases.has('show') && v.includes('TOTAL: $19.798'), v.slice(-600));
  t('dice que no registra la venta', /No registra la venta/.test(v));
  t('el nombre va escapado', v.includes('value="Juan &lt;b&gt;Pérez&lt;/b&gt;"') && !v.includes('<b>Pérez'));
  t('arranca en 7 días', /<option value="7" selected>/.test(v));
  p.nodos.preCliente.value = 'Ana Nuñez 🌱'; p.nodos.preDias.value = '15'; p.nodos.preNota.value = 'Entrega el “martes”';
  /* Si entra algo a la venta con la ventana abierta (la pistola), el PDF es lo que se vio. */
  p.evalua("ventaItems.push({id:'gra',nombre:'Granola',precio:4500,cantidad:1,descuento:0,tipoVenta:'unidad'})");
  await p.presupuestoBajar();
  let x = textos(p);
  t('baja el PDF con el total que se vio', x.includes('$19.798') && !x.some(s => /Granola/.test(s)), x);
  t('los renglones', ['Aceite de oliva', '2', '$7.200', '$14.400', '10% de descuento (antes $8.000)', 'Semilla de chía', '250 g', '$21.590 el kilo', '$5.398'].every(s => x.includes(s)), x);
  t('a nombre de quien se escribió, sin el emoji que rompe la letra', x.includes('Ana Nuñez'), x);
  t('la aclaración, con comillas comunes', x.includes('Entrega el "martes"'), x);
  const f = n => { const q = new Date(); q.setDate(q.getDate() + n); return String(q.getDate()).padStart(2, '0') + '/' + String(q.getMonth() + 1).padStart(2, '0') + '/' + q.getFullYear(); };
  t('la fecha y hasta cuándo vale (15 días)', x.includes('Fecha: ' + f(0)) && x.includes('Válido hasta el ' + f(15)), x);
  t('"No válido como factura" y el retiro', x.includes('Presupuesto. No válido como factura.') && x.some(s => /^Retiro en el local: Manuel de Falla/.test(s)));
  t('el costo no sale por ningún lado', !x.some(s => /5\.000|13\.000|costo|costó/i.test(s)), x);
  t('el archivo, con el nombre del cliente', p.archivo === 'Presupuesto Brotes - Ana Nunez - ' + f(0).replace(/\//g, '-') + '.pdf', p.archivo);
  t('se cierra y avisa que la venta no se registró', !p.nodos.presupuestoModal.clases.has('show') && /no se registró/.test(p.avisos[p.avisos.length - 1][0]) && p.avisos[p.avisos.length - 1][1] === 'success', p.avisos);
  t('los 15 días quedan para la próxima', p.guardado.brotesPresupuestoDias === '15');
  t('no tocó los renglones de la venta', p.evalua('JSON.stringify(ventaItems.slice(0,2))') === antes);

  console.log('\n-- un presupuesto largo --');
  const muchos = []; for (let i = 0; i < 60; i++) muchos.push({ id: 'x' + i, nombre: 'Producto con un nombre bastante largo para ocupar dos renglones numero ' + i, precio: 1000 + i, costo: 500, cantidad: 2, descuento: 0, tipoVenta: 'unidad' });
  p = panel({ min: muchos });
  p.abrirPresupuesto('min'); p.nodos.preDias.value = '7';
  await p.presupuestoBajar();
  x = p.escrito;
  const hojas = Math.max(...x.map(o => o.hoja));
  t('pasa a otra hoja y repite los títulos', hojas > 1 && x.filter(o => o.s === 'Producto').length >= 2 && x.some(o => o.s === 'Hoja 1 de ' + hojas), hojas);
  t('  están los 60, y nada se escribe fuera de la hoja', [...Array(60).keys()].every(i => x.some(o => o.s === '$' + (2 * (1000 + i)).toLocaleString('es-AR'))) && x.every(o => o.y > 0 && o.y <= 289), Math.max(...x.map(o => o.y)));
  t('  el total, en la última', x.find(o => o.s === 'TOTAL').hoja === hojas);

  console.log('\n-- en el panel --');
  t('el botón en la venta y en la mayorista', /onclick="abrirPresupuesto\('min'\)"/.test(HTML) && /onclick="abrirPresupuesto\('may'\)"/.test(HTML));
  t('la ventana está después de las dos ventas (queda encima, y Escape cierra esa primero)',
    HTML.indexOf('id="presupuestoModal"') > HTML.indexOf('id="ventaMayModal"') && HTML.indexOf('id="ventaMayModal"') > HTML.indexOf('id="ventaModal"'));
  t('se carga después del reporte de costos (usa sus campos)', HTML.indexOf('<script src="admin-presupuesto.js">') > HTML.indexOf('<script src="admin-reporte-costos.js">'));
  t('en el celular la lista no recorta los números', /@media\(max-width:700px\)\{\.rc-tabla\.pre-tabla\{table-layout:auto/.test(HTML) && /class="rc-tabla pre-tabla"/.test(PRE));
  t('el módulo no escribe en la base', !/\bdb\.|logAction|\.add\(\{|firebase/.test(PRE));

  console.log('\n' + ok + ' pasaron, ' + fail + ' fallaron');
  process.exit(fail ? 1 : 0);
})();
