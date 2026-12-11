/**
 * PRESUPUESTO EN PDF, EN PRODUCTOS (11/12/2026).
 *
 * Pedido de Thiago: un botón "Presupuesto" en Productos. Se buscan productos, se ponen cantidades y se
 * baja un PDF. No registra nada. (Primero estuvo en la venta; pidió pasarlo a Productos.)
 *
 * Lo que importa: que cobre lo mismo que la venta. Se compara producto por producto contra
 * addVentaItem, addVentaMayItem, aplicarGranelVenta, calcularTotalesVenta y calcVentaMayTotales de
 * verdad. Y que el costo no salga, y que no escriba en la base. El PDF es de mentira: anota los textos.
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
  { id: 'ofe', nombre: 'Harina de arroz', codigo: '000077', codigoBarras: '7790001112223', tipoVenta: 'unidad', precio: 5130, precioMayorista: 3510, costo: 2700, descuento: 15, stock: 25 },
  { id: 'caj', nombre: 'Barrita x20', tipoVenta: 'unidad', cajaCerrada: true, precio: 20000, precioMayorista: 15000, costo: 11000, descuento: 10, stock: 3 },
  { id: 'pof', nombre: 'Mix tropical', tipoVenta: 'peso', precio: 16530, precioMayorista: 12000, costo: 9000, descuento: 15, stock: 900 },
  { id: 'ocu', nombre: 'Harina oculta', tipoVenta: 'unidad', precio: 100, costo: 50, oculto: true },
  { id: 'dep', nombre: 'Harina depurada', tipoVenta: 'unidad', precio: 100, costo: 50, depurado: true },
  { id: 'via', nombre: 'Tarta de espinaca', tipoVenta: 'unidad', precio: 22000, precioMayorista: 15000, costo: 12000, lista: 'coc' },
  { id: 'y1', nombre: 'Yerba x 1 kg', gramaje: '1 kg', tipoVenta: 'peso', precio: 5001, precioMayorista: 4000, costo: 3000, stock: 1000 },
  { id: 'y3', nombre: 'Yerba x 3 kg', gramaje: '3 kg', gramajePadreId: 'y1', tipoVenta: 'peso', descuento: 5, precio: 4667, precioMayorista: 3800, costo: 2800, stock: 2500 },
];

function panel(o) {
  const nodos = {};
  const focos = [];
  const nodo = id => nodos[id] || (nodos[id] = { id, value: '', innerHTML: '', hidden: false, disabled: false, clases: new Set(), focus() { focos.push(id); }, select() {},
    classList: { add: c => nodos[id].clases.add(c), remove: c => nodos[id].clases.delete(c), contains: c => nodos[id].clases.has(c) } });
  ['presupuestoModal', 'preBusca', 'preRes', 'preLista', 'preAvisos', 'preCuentas', 'preTotal', 'preVaciar', 'preBajar', 'ventaDescuentoPct', 'ventaMayDescuentoPct', 'ventaMayBuscaProd'].forEach(nodo);
  for (let k = 0; k < 8; k++) ['preCant-', 'prePrecio-', 'preSub-', 'preKg-'].forEach(x => nodo(x + k));
  const avisos = [], escrito = [], guardado = {};
  const tocaBase = () => { throw new Error('tocó la base'); };
  const ctx = { console, Math, Number, String, Object, Array, Set, Map, Date, JSON, Intl, Promise, parseInt, parseFloat, isNaN, RegExp,
    allProducts: PRODS, nodos, avisos, escrito, focos, confirma: true,
    document: { getElementById: id => nodos[id] || null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({}) },
    localStorage: { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = v; } }, guardado,
    showAdminToast: (m, c) => avisos.push([m, c]), logAction: tocaBase, batch: tocaBase, facturaConfig: { nombre: 'BROTES DIETETICA', direccion: 'Manuel de Falla, X5021 Córdoba', telefono: '351 687 2770' },
    web: { telefonoDisplay: '+54 9 351 7534851' },
    /* Solo se puede leer config/siteContent: cualquier otra cosa, o escribir, revienta. */
    db: { batch: tocaBase, runTransaction: tocaBase, collection: c => ({ add: tocaBase, get: tocaBase, doc: i => ({ set: tocaBase, update: tocaBase, delete: tocaBase,
      get: async () => { if (c !== 'config' || i !== 'siteContent') tocaBase(); if (ctx.web === 'cae') throw new Error('sin red'); return { exists: !!ctx.web, data: () => ctx.web }; } }) }) },
    pedirConfirmacion: async () => ctx.confirma, esVianda: p => p.lista === 'coc',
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
  vm.runInContext('let ventaItems=[],ventaMayItems=[],ventaTipoEntrega="retiro",ventaMayTipoEntrega="retiro",ENVIO_PRECIO=2000,ENVIO_GRATIS_DESDE=100000,HACE_ENVIOS=false,' +
    'editingVentaId=null,editingVentaMayId=null,ventasData=[];function renderVentaItems(){}function renderVentaMayItems(){}' +
    ['esPorPeso', 'fmtPeso', 'fmtCantidad', 'precioConDsc', 'subtotalItem', 'costoItem', 'calcularTotalesVenta', 'calcVentaMayTotales', 'addVentaItem', 'addVentaMayItem'].map(n => cuerpo(HTML, n)).join('') +
    cuerpo(leer('admin-costos.js'), '_mayoristaSinGanancia') + cuerpo(leer('admin-reporte-costos.js'), '_rcCampo') + cuerpo(leer('admin-reporte-costos.js'), '_rcNorm'), ctx);
  vm.runInContext(leer('admin-variantes.js'), ctx);
  vm.runInContext(leer('admin-escalas.js'), ctx);
  vm.runInContext(PRE, ctx);
  ctx.evalua = s => vm.runInContext(s, ctx);
  ctx.abrirPresupuesto();
  /* Carga como lo hace una persona: agregar y escribir la cantidad. */
  ctx.cargar = lista => lista.forEach(([id, n]) => {
    ctx.presupuestoAgregar(id);
    ctx.presupuestoCantidad(ctx.evalua('_pre.items.length') - 1, String(n));
  });
  if (o) ctx.cargar(o);
  return ctx;
}
const textos = p => p.escrito.map(x => x.s);

(async () => {
  console.log('\n-- cobra lo mismo que la venta --');
  const casos = [['ace', 3], ['chi', 250], ['gra', 2], ['ofe', 7], ['caj', 2], ['pof', 330], ['m80', 1], ['m160', 4], ['alf', 1]];
  for (const may of [false, true]) {
    const mal = [];
    for (const [id, n] of casos) {
      const p = panel([[id, n]]);
      p.presupuestoPrecios(may);
      p.evalua(may ? "addVentaMayItem('" + id + "')" : "addVentaItem('" + id + "')");
      p.evalua((may ? 'ventaMayItems' : 'ventaItems') + '[0].cantidad=' + n);
      const v = JSON.parse(p.evalua('JSON.stringify((i=>({lista:i.precio,descuento:i.descuento,precio:precioConDsc(i),subtotal:subtotalItem(i),costo:i.costo,cantidad:fmtCantidad(i)}))(' + (may ? 'ventaMayItems' : 'ventaItems') + '[0]))'));
      const l = p.presupuestoDatos().lineas[0];
      if (!Object.keys(v).every(k => v[k] === l[k])) mal.push({ id, v, l });
    }
    t((may ? 'mayorista' : 'mostrador') + ': unidad, peso, con oferta, caja cerrada y presentaciones (' + casos.length + ')', !mal.length, mal);
    /* El granel con bolsas: el precio de la que toca, con su oferta. Con stock en esa bolsa la venta es un solo renglón. */
    const malG = [];
    for (const g of [100, 700, 1000, 2900, 3000, 3100, 12345]) {
      const p = panel([['y3', g]]);
      p.presupuestoPrecios(may);
      p.evalua("(()=>{const e=escalasDe(allProducts.find(x=>x.id==='y1'));const c=escalaPara(e," + g + ");aplicarGranelVenta(e,c,[{escala:c,gramos:" + g + "}],'" + (may ? 'may' : 'min') + "');})()");
      const lista = may ? 'ventaMayItems' : 'ventaItems';
      const v = JSON.parse(p.evalua('JSON.stringify([' + lista + '.length,' + lista + '[0].precio,' + lista + '[0].descuento,subtotalItem(' + lista + '[0]),' + lista + '[0].costo,' + lista + '[0].nombre])'));
      const l = p.presupuestoDatos().lineas[0];
      if (JSON.stringify(v) !== JSON.stringify([1, l.lista, l.descuento, l.subtotal, l.costo, l.nombre])) malG.push({ g, v, l });
    }
    t('  y el granel con bolsas, de 100 g a 12 kg', !malG.length, malG);
  }
  let p = panel(casos);
  p.presupuestoDescuento('13,5');
  casos.forEach(([id, n], k) => p.evalua("addVentaItem('" + id + "');ventaItems[" + k + '].cantidad=' + n));
  p.nodos.ventaDescuentoPct.value = '13.5';
  let d = p.presupuestoDatos(), v = p.evalua('calcularTotalesVenta()');
  t('el total con un 13,5% de descuento, igual al de la venta', d.subtotal === v.subtotal && d.descuentoMonto === v.descuentoMonto && d.total === v.total && d.descuentoMonto > 0, [d.total, v.total]);
  p.presupuestoPrecios(true);
  casos.forEach(([id, n], k) => p.evalua("addVentaMayItem('" + id + "');ventaMayItems[" + k + '].cantidad=' + n));
  p.nodos.ventaMayDescuentoPct.value = '13.5';
  d = p.presupuestoDatos(); v = p.evalua('calcVentaMayTotales()');
  t('  y en la mayorista', d.subtotal === v.subtotal && d.descuentoMonto === v.descuentoMonto && d.total === v.total, [d.total, v.total]);
  t('el descuento: vacío o mal escrito es 0, y no pasa de 100', (() => { const r = []; for (const x of ['', 'abc', '-5', '250', '7.5']) { p.presupuestoDescuento(x); r.push(p.presupuestoDatos().descuentoPct); } return JSON.stringify(r) === '[0,0,0,100,7.5]'; })());

  console.log('\n-- los nombres --');
  p = panel([['ace', 1], ['gra', 1], ['m80', 1], ['m160', 1], ['alf', 1], ['y1', 500]]);
  let n = p.presupuestoDatos().lineas.map(l => l.nombre);
  t('el público, con el tamaño que falte', JSON.stringify(n) === JSON.stringify(['Aceite de oliva', 'Granola 500 g', 'Mani RC x 80 g', 'Mani RC x 160 g', 'Alfajor de algarroba x12', 'Yerba']), n);
  p.presupuestoPrecios(true);
  t('en la mayorista el interno, como en su lista de precios', p.presupuestoDatos().lineas[0].nombre === 'ACEITE OLIVA INT' && p.presupuestoDatos().lineas[4].nombre === 'Alfajor ALG x12', p.presupuestoDatos().lineas.map(l => l.nombre));

  console.log('\n-- el buscador --');
  p = panel();
  const ids = q => JSON.parse(p.evalua('JSON.stringify(presupuestoResultados(' + JSON.stringify(q) + ').map(x=>x.id))'));
  t('sin tildes ni mayúsculas, palabra por palabra', JSON.stringify(ids('CHÍA semilla')) === '["chi"]' && JSON.stringify(ids('arroz')) === '["ofe"]', [ids('CHÍA semilla'), ids('arroz')]);
  t('por el nombre público, el interno, el código o el de barras', ids('aceite de oliva')[0] === 'ace' && ids('oliva int')[0] === 'ace' && ids('000077')[0] === 'ofe' && ids('7790001112223')[0] === 'ofe');
  t('una presentación, también por el nombre público de su producto', JSON.stringify(ids('algarroba')) === '["al1","alf"]', ids('algarroba'));
  t('sin los ocultos ni los depurados', JSON.stringify(ids('harina')) === '["ofe"]', ids('harina'));
  t('un granel con bolsas es un solo resultado; las presentaciones, una por una', JSON.stringify(ids('yerba')) === '["y1"]' && JSON.stringify(ids('mani')) === '["m80","m160"]', [ids('yerba'), ids('mani')]);
  p.nodos.preBusca.value = 'yer'; p.presupuestoBuscar();
  t('muestra el precio y las bolsas', !p.nodos.preRes.hidden && /Yerba/.test(p.nodos.preRes.innerHTML) && /\$5\.001 el kilo/.test(p.nodos.preRes.innerHTML) && />3 kg</.test(p.nodos.preRes.innerHTML), p.nodos.preRes.innerHTML);
  p.nodos.preBusca.value = 'mani'; p.presupuestoEnter();
  t('Enter con varios no agrega', p.evalua('_pre.items.length') === 0);
  const otros = panel();
  otros.allProducts = PRODS.concat([{ id: 'of2', nombre: 'Barra con harina de arroz', tipoVenta: 'unidad', precio: 1 }, { id: 'of3', nombre: 'Harina de arroz tostada', tipoVenta: 'unidad', precio: 1 }]).reverse();
  otros.nodos.preBusca.value = 'Harina de  ARROZ';
  t('el que se llama tal cual sale primero, después los que empiezan así', otros.evalua("presupuestoResultados('Harina de  ARROZ').map(x=>x.id).join()") === 'ofe,of3,of2');
  otros.presupuestoEnter();
  t('  y Enter lo agrega aunque haya otros parecidos', otros.evalua('JSON.stringify(_pre.items)') === '[{"id":"ofe","cantidad":1}]');
  p.nodos.preBusca.value = 'arroz'; p.presupuestoEnter();
  t('Enter con uno solo lo agrega, limpia el buscador y sigue ahí', p.evalua('_pre.items.length') === 1 && p.nodos.preBusca.value === '' && p.nodos.preRes.hidden && p.focos[p.focos.length - 1] === 'preBusca');
  p.presupuestoAgregar('ofe');
  t('el mismo otra vez suma uno', p.evalua('JSON.stringify(_pre.items)') === '[{"id":"ofe","cantidad":2}]');
  p.presupuestoAgregar('chi');
  t('por peso entra sin cantidad y va derecho a los gramos', p.evalua('_pre.items[1].cantidad') === 0 && p.focos[p.focos.length - 1] === 'preCant-1' && /Falta la cantidad/.test(p.nodos['preSub-1'].innerHTML));
  p.presupuestoAgregar('y3'); p.presupuestoCantidad(2, '500'); p.presupuestoAgregar('y1');
  t('las dos bolsas de un granel son el mismo renglón, y no le cambia los gramos', p.evalua('_pre.items.length') === 3 && p.evalua('_pre.items[2].cantidad') === 500);

  console.log('\n-- los avisos (no salen en el PDF) --');
  const av = q => JSON.parse(q.evalua('JSON.stringify(presupuestoAvisos(presupuestoDatos()))'));
  p = panel([['ace', 10], ['chi', 1000], ['gra', 2], ['via', 1]]);
  t('en mostrador, con todo bien, ninguno', av(p).length === 0 && p.nodos.preAvisos.hidden, av(p));
  p.presupuestoPrecios(true); p.presupuestoDescuento('5');
  let a = av(p);
  t('sin precio mayorista', a.some(x => x === 'No tiene precio mayorista y va al de mostrador: Semilla de chía.'), a);
  t('sin ganancia con el descuento, con los números', a.some(x => /^Con este precio no ganás nada.*Granola 500 g \(\$3\.420, costó \$3\.500\)\.$/.test(x)), a);
  t('una vianda en la mayorista', a.some(x => /no se venden por mayor: Tarta de espinaca\./.test(x)), a);
  p = panel([['cero', 1], ['ace', 1]]);
  t('algo en $0', JSON.stringify(av(p)) === '["Está en $0: Sin precio."]' && /Sin precio/.test(p.nodos.preAvisos.innerHTML), av(p));

  console.log('\n-- la ventana y el PDF --');
  p = panel();
  t('abre vacía, con Bajar apagado', p.nodos.presupuestoModal.clases.has('show') && p.nodos.preBajar.disabled && /Todavía no agregaste/.test(p.nodos.preLista.innerHTML));
  t('dice que no es una venta', /No es una venta/.test(p.nodos.presupuestoModal.innerHTML));
  await p.presupuestoBajar();
  t('sin productos no baja', !p.archivo && /Agregá al menos un producto/.test(p.avisos[0][0]));
  p.presupuestoAgregar('ace'); p.presupuestoAgregar('chi');
  await p.presupuestoBajar();
  t('con una cantidad sin poner no baja: dice cuál y va ahí', !p.archivo && p.avisos[1][0] === 'Falta la cantidad de Semilla de chía' && p.focos[p.focos.length - 1] === 'preCant-1', p.avisos);

  p = panel([['ace', 2], ['chi', 250], ['ofe', 1], ['y1', 3200]]);
  p.presupuestoDescuento('5');
  p.presupuestoCambio('cliente', 'Ana Nuñez 🌱 <b>'); p.presupuestoCambio('nota', 'Entrega el “martes”'); p.presupuestoDias('15');
  /* 16.000 + 5.398 + 4.361 + 3,2 kg a 4.434 (4.667 - 5%) = 14.189 -> 39.948; 5% = 1.997 */
  t('la ventana: cuentas y total', p.nodos.preTotal.innerHTML === 'TOTAL: $37.951' && p.nodos.preCuentas.innerHTML === 'Subtotal $39.948 · Descuento (5%) -$1.997', [p.nodos.preTotal.innerHTML, p.nodos.preCuentas.innerHTML]);
  t('  debajo de los gramos dice cuánto es', p.nodos['preKg-3'].innerHTML === '3,2 kg' && p.nodos['preKg-1'].innerHTML === '250 g' && p.nodos['preKg-0'].innerHTML === '');
  await p.presupuestoBajar();
  let x = textos(p);
  t('el PDF: los renglones', ['Aceite de oliva', '$8.000', '$16.000', 'Semilla de chía', '250 g', '$21.590 el kilo', '$5.398', '15% de descuento (antes $5.130)', '$4.361', 'Yerba', '3,2 kg', '$4.434 el kilo', '$14.189'].every(s => x.includes(s)), x);
  t('  las cuentas y el total', ['Subtotal', '$39.948', 'Descuento (5%)', '-$1.997', 'TOTAL', '$37.951'].every(s => x.includes(s)), x);
  t('  el nombre sin el emoji que rompe la letra, y la aclaración', x.includes('Ana Nuñez <b>') && x.includes('Entrega el "martes"'), x);
  const f = k => { const q = new Date(); q.setDate(q.getDate() + k); return String(q.getDate()).padStart(2, '0') + '/' + String(q.getMonth() + 1).padStart(2, '0') + '/' + q.getFullYear(); };
  t('  la fecha y hasta cuándo vale (15 días)', x.includes('Fecha: ' + f(0)) && x.includes('Válido hasta el ' + f(15)), x);
  t('  "No válido como factura" y el retiro', x.includes('Presupuesto. No válido como factura.') && x.some(s => /^Retiro en el local: Manuel de Falla/.test(s)));
  t('  el costo no sale por ningún lado', !x.some(s => /5\.000|13\.000|2\.700|2\.800|cost/i.test(s)), x);
  t('  el archivo, con el nombre del cliente', p.archivo === 'Presupuesto Brotes - Ana Nunez b - ' + f(0).replace(/\//g, '-') + '.pdf', p.archivo);
  t('  "Precios mayoristas" solo en la mayorista', !x.includes('Precios mayoristas'));
  t('los 15 días quedan para la próxima', p.guardado.brotesPresupuestoDias === '15');
  p.presupuestoPrecios(true); p.escrito.length = 0; await p.presupuestoBajar();
  t('  y en la mayorista sí', textos(p).includes('Precios mayoristas'));

  const conWeb = async w => { const q = panel([['ace', 1]]); q.web = w; await q.presupuestoBajar(); return textos(q).find(s => /^Manuel de Falla.*·/.test(s)); };
  t('el teléfono es el de la tienda, no el viejo de la Factura', /351 7534851/.test(await conWeb({ telefonoDisplay: '+54 9 351 7534851' })) && !/687/.test(await conWeb({ telefonoDisplay: '+54 9 351 7534851' })));
  t('  si no se puede leer, va sin teléfono (no con uno equivocado)', !/351 /.test(await conWeb('cae')), await conWeb('cae'));
  t('  si la tienda no tiene uno propio, el de la Factura', /351 687 2770/.test(await conWeb(null)) && /351 687 2770/.test(await conWeb({})));

  console.log('\n-- cerrar y volver --');
  p = panel([['ace', 2]]); p.presupuestoCambio('cliente', 'Ana "la de enfrente"');
  p.cerrarPresupuesto(); p.abrirPresupuesto();
  t('cerrado sin bajarlo, sigue todo ahí (y el nombre va escapado)', p.evalua('_pre.items.length') === 1 && p.nodos.presupuestoModal.innerHTML.includes('value="Ana &quot;la de enfrente&quot;"'));
  await p.presupuestoBajar(); p.cerrarPresupuesto(); p.abrirPresupuesto();
  t('después de bajarlo, el próximo arranca vacío', p.evalua('_pre.items.length') === 0 && p.evalua('_pre.cliente') === '');
  p.cargar([['ace', 2]]); await p.presupuestoBajar(); p.presupuestoCantidad(0, '5'); p.cerrarPresupuesto(); p.abrirPresupuesto();
  t('pero si se cambió algo después de bajarlo, se conserva', p.evalua('_pre.items[0].cantidad') === 5);
  p.presupuestoAgregar('gra'); p.confirma = false; await p.presupuestoVaciar();
  t('"Empezar de nuevo" pregunta si hay varios', p.evalua('_pre.items.length') === 2);
  p.confirma = true; await p.presupuestoVaciar();
  t('  y los saca', p.evalua('_pre.items.length') === 0);
  p.cargar([['ace', 2], ['gra', 3]]); p.presupuestoSacar(0);
  t('sacar uno deja el otro con su cantidad', p.evalua('JSON.stringify(_pre.items)') === '[{"id":"gra","cantidad":3}]');

  console.log('\n-- un presupuesto largo --');
  const muchos = []; for (let i = 0; i < 60; i++) muchos.push({ id: 'x' + i, nombre: 'Producto con un nombre bastante largo para ocupar dos renglones numero ' + i, precio: 1000 + i, costo: 500, tipoVenta: 'unidad' });
  p = panel(); p.allProducts = muchos; p.cargar(muchos.map(q => [q.id, 2]));
  await p.presupuestoBajar();
  x = p.escrito;
  const hojas = Math.max(...x.map(o => o.hoja));
  t('pasa a otra hoja y repite los títulos', hojas > 1 && x.filter(o => o.s === 'Producto').length >= 2 && x.some(o => o.s === 'Hoja 1 de ' + hojas), hojas);
  t('  están los 60, y nada se escribe fuera de la hoja', [...Array(60).keys()].every(i => x.some(o => o.s === '$' + (2 * (1000 + i)).toLocaleString('es-AR'))) && x.every(o => o.y > 0 && o.y <= 289), Math.max(...x.map(o => o.y)));
  t('  el total, en la última', x.find(o => o.s === 'TOTAL').hoja === hojas);

  console.log('\n-- en el panel --');
  const prodsHtml = HTML.slice(HTML.indexOf('id="sec-products"'), HTML.indexOf('id="sec-stock"'));
  t('el botón está en Productos', /onclick="abrirPresupuesto\(\)"[^>]*>.{0,60}Presupuesto<\/button>/.test(prodsHtml));
  t('  y en ningún otro lado: salió de las dos ventas', (HTML.match(/abrirPresupuesto\(/g) || []).length === 1);
  t('el módulo no mira la venta abierta', !/ventaItems|ventaMayItems|calcularTotalesVenta\(|_pedidoCuponVenta/.test(PRE));
  t('se carga después del reporte de costos (usa sus campos)', HTML.indexOf('<script src="admin-presupuesto.js">') > HTML.indexOf('<script src="admin-reporte-costos.js">'));
  t('el módulo no escribe en la base: solo lee config/siteContent', (PRE.match(/\bdb\./g) || []).length === 1 && !/logAction|firebase\.|\.set\(|\.add\(\{|\.update\(|runTransaction|batch\(/.test(PRE));

  console.log('\n' + ok + ' pasaron, ' + fail + ' fallaron');
  process.exit(fail ? 1 : 0);
})();
