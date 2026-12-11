/* ==========================================================================
   PRESUPUESTO EN PDF  —  Brotes Dietética
   ==========================================================================
   Pedido de Thiago (11/12/2026): el botón "Presupuesto" de Productos. Abre una ventana
   donde se buscan productos, se ponen las cantidades y se baja un PDF para mandar por
   WhatsApp o imprimir. Primero estuvo en la venta; pidió pasarlo acá.

   NO REGISTRA NADA: no es una venta, no toca el stock ni la caja, no escribe en la base.
   Lo que se carga queda en memoria: si se cierra sin querer, al volver a abrir sigue ahí.
   Después de bajarlo, la próxima vez arranca vacío.

   COBRA LO MISMO QUE LA VENTA: cada producto se arma como lo arma la venta (presupuestoItem:
   la oferta en mostrador, la caja cerrada al mayorista, el granel según los gramos) y las
   cuentas son subtotalItem y el redondeo de calcVentaMayTotales. Lo compara t-presupuesto.js
   contra las funciones de la venta.

   El costo nunca va en el PDF. Los avisos (algo en $0, sin precio mayorista, sin ganancia)
   son para quien lo arma.
   ========================================================================== */

const PRESUPUESTO_DIAS = [1, 3, 7, 15, 30];
const _PRE_LS = 'brotesPresupuestoDias';
const _PRE_MAX = 25;
/* items: [{ id, cantidad }], gramos en los de peso. El precio no se guarda: sale de la ficha
   cada vez, así cambiar de mostrador a mayorista, o corregir un precio, lo actualiza. */
let _pre = null;

function _preNuevo() {
  let d = 7;
  try { d = parseInt(localStorage.getItem(_PRE_LS), 10); } catch (e) { /* sin localStorage: 7 */ }
  return { items: [], may: false, cliente: '', nota: '', dsc: 0, dias: PRESUPUESTO_DIAS.indexOf(d) >= 0 ? d : 7, bajado: false };
}
function _preProds() { return typeof allProducts !== 'undefined' && Array.isArray(allProducts) ? allProducts : []; }
function _preEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _prePesos(n) { return '$' + Math.round(Number(n) || 0).toLocaleString('es-AR'); }
function _preFoco(id) { const e = document.getElementById(id); if (e) { e.focus(); if (e.select) e.select(); } }

/* Las letras del PDF (Helvetica) no tienen emojis ni comillas tipográficas: con uno solo
   adentro, jsPDF escribe mal el renglón entero. */
function _preTexto(s) {
  return String(s == null ? '' : s)
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').replace(/…/g, '...')
    .replace(/[^\s\x20-\x7E\xA1-\xFF]/g, '').replace(/\s+/g, ' ').trim();
}

/* ============================ LOS NÚMEROS ============================ */

/* Las bolsas de un granel que se cobra según la cantidad, o ninguna. */
function _preEscalas(p) { return typeof escalasDe === 'function' ? escalasDe(p, _preProds()) : []; }

/* El nombre que lee el cliente, como en la lista de precios: al público el nombre público,
   en la mayorista el interno; con su tamaño si tiene ("Mani RC x 80 g"). Un granel con
   bolsas lleva el nombre del producto, sin el tamaño de ninguna. */
function presupuestoNombre(p, may) {
  if (_preEscalas(p).length) return nombreDeGrupo(principalDeVariante(p, _preProds()));
  /* Una presentación sin nombre público propio usa el de su producto, como en la tienda. */
  const ppal = typeof principalDeVariante === 'function' ? principalDeVariante(p, _preProds()) : p;
  const base = may ? (p.nombre || '') : (p.nombreMostrado || (ppal && ppal.nombreMostrado) || p.nombre || '');
  const n = typeof _nombreConPresentacion === 'function' ? _nombreConPresentacion(Object.assign({}, p, { nombre: base }), base) : base;
  const g = String(p.gramaje || '').trim();
  const junto = s => String(s).toLowerCase().replace(/\s+/g, '');
  return g && !esPorPeso(p) && junto(n).indexOf(junto(g)) < 0 ? n + ' ' + g : n;
}

/* Un producto con su cantidad, como lo arma la venta: en mostrador el precio de mostrador (la
   caja cerrada, al mayorista) con su oferta; en la mayorista el mayorista, o el de mostrador si
   no tiene, sin oferta. Un granel con bolsas, al precio de la que toca por los gramos. */
function presupuestoItem(p, cantidad, may) {
  const ctx = may ? 'may' : 'min';
  const esc = _preEscalas(p);
  const cobra = esc.length ? escalaPara(esc, cantidad) : null;
  const q = cobra ? cobra.producto : p;
  return {
    id: p.id,
    precio: cobra ? precioKgEscala(cobra, ctx)
      : may ? Number(p.precioMayorista || p.precio || 0)
      : (typeof precioMostradorDe === 'function' ? precioMostradorDe(p) : Number(p.precio || 0)),
    descuento: cobra ? descuentoEscala(cobra, ctx) : may ? 0 : Number(p.descuento || 0),
    costo: Number(q.costo || 0),
    sinMayorista: may && !(Number(q.precioMayorista) > 0),
    cantidad: cantidad,
    tipoVenta: p.tipoVenta || 'unidad',
  };
}

/* Todo lo que dice el PDF. */
function presupuestoDatos() {
  const prods = _preProds();
  const lineas = _pre.items.map(it => {
    const p = prods.find(x => x && x.id === it.id);
    if (!p) return null;
    const ok = it.cantidad > 0;
    const i = presupuestoItem(p, ok ? it.cantidad : 0, _pre.may);
    return {
      ok: ok,
      nombre: presupuestoNombre(p, _pre.may),
      cantidad: fmtCantidad(i),
      peso: esPorPeso(i),
      lista: i.precio,
      descuento: i.descuento,
      precio: precioConDsc(i),
      subtotal: subtotalItem(i),
      costo: i.costo,
      sinMayorista: i.sinMayorista,
      vianda: _pre.may && typeof esVianda === 'function' && esVianda(p),
    };
  }).filter(Boolean);
  const subtotal = lineas.reduce((s, l) => s + l.subtotal, 0);
  const descuentoMonto = Math.round(subtotal * _pre.dsc / 100);
  return { may: _pre.may, cliente: _pre.cliente, nota: _pre.nota, lineas: lineas,
    subtotal: subtotal, descuentoPct: _pre.dsc, descuentoMonto: descuentoMonto, total: subtotal - descuentoMonto };
}

/* Lo que hay entre los renglones y el total, para la ventana y el PDF. Vacío si el total es la
   suma de los renglones. */
function presupuestoCuentas(d) {
  if (!(d.descuentoMonto > 0)) return [];
  return [['Subtotal', _prePesos(d.subtotal)],
    ['Descuento (' + String(d.descuentoPct).replace('.', ',') + '%)', '-' + _prePesos(d.descuentoMonto)]];
}

/* Lo que conviene mirar antes de mandarlo. Solo se ve en la ventana. */
function presupuestoAvisos(d) {
  const out = [];
  const juntar = l => l.slice(0, 4).join(', ') + (l.length > 4 ? ' y ' + (l.length - 4) + ' más' : '');
  const decir = (l, uno, varios) => { if (l.length) out.push((l.length === 1 ? uno : varios) + juntar(l) + '.'); };
  decir(d.lineas.filter(l => !(l.precio > 0)).map(l => l.nombre), 'Está en $0: ', 'Están en $0: ');
  decir(d.lineas.filter(l => l.sinMayorista && l.precio > 0).map(l => l.nombre),
    'No tiene precio mayorista y va al de mostrador: ', 'No tienen precio mayorista y van al de mostrador: ');
  decir(d.lineas.filter(l => l.vianda).map(l => l.nombre), 'Es una vianda, y las viandas no se venden por mayor: ', 'Son viandas, y no se venden por mayor: ');
  const cobra = l => l.precio * (1 - d.descuentoPct / 100);
  decir(d.lineas.filter(l => cobra(l) > 0 && typeof _mayoristaSinGanancia === 'function' && _mayoristaSinGanancia(cobra(l), l.costo))
    .map(l => l.nombre + ' (' + _prePesos(cobra(l)) + ', costó ' + _prePesos(l.costo) + ')'),
  'Con este precio no ganás nada (o casi nada): ', 'Con estos precios no ganás nada (o casi nada): ');
  return out;
}

/* ============================ LA VENTANA ============================ */

function abrirPresupuesto() {
  const m = document.getElementById('presupuestoModal');
  if (!m) return;
  if (!_pre || _pre.bajado) _pre = _preNuevo();
  const op = (v, t, sel) => '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + t + '</option>';
  const ancho = h => h.replace('class="rc-campo"', 'class="rc-campo pre-ancho"');
  m.innerHTML = '<div class="modal-box rc-box"><div class="modal-header rc-cab">' +
    '<h3><span class="rc-cab-ico"><i class="bi bi-file-earmark-text"></i></span> Presupuesto</h3>' +
    '<button class="modal-close" onclick="cerrarPresupuesto()"><i class="bi bi-x-lg"></i></button></div>' +
    '<div class="rc-cuerpo">' +
    '<p class="rc-ayuda">Buscá los productos, poné las cantidades y bajá un PDF para mandar por WhatsApp o imprimir. <b>No es una venta</b>: no descuenta stock ni entra a la caja.</p>' +
    '<div class="rc-filtros">' +
    _rcCampo('preMay', 'bi-cash-coin', 'Precios', '<select id="preMay" class="form-input" onchange="presupuestoPrecios(this.value===\'may\')">' +
      op('min', 'De mostrador', !_pre.may) + op('may', 'Mayoristas', _pre.may) + '</select>') +
    ancho(_rcCampo('preBusca', 'bi-search', 'Agregar producto', '<input id="preBusca" class="form-input" type="text" placeholder="Nombre o código" autocomplete="off" ' +
      'oninput="presupuestoBuscar()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();presupuestoEnter()}">')) +
    '</div>' +
    '<div class="venta-prod-list pre-res" id="preRes" hidden></div>' +
    '<div class="rc-vista" id="preLista"></div>' +
    '<div class="pre-avisos" id="preAvisos" hidden></div>' +
    '<div class="rc-filtros pre-datos">' +
    _rcCampo('preCliente', 'bi-person', 'Para', '<input id="preCliente" class="form-input" type="text" maxlength="60" placeholder="Nombre (opcional)" autocomplete="off" value="' +
      _preEsc(_pre.cliente) + '" oninput="presupuestoCambio(\'cliente\',this.value.trim())">') +
    _rcCampo('preDias', 'bi-calendar-check', 'Válido por', '<select id="preDias" class="form-input" onchange="presupuestoDias(this.value)">' +
      PRESUPUESTO_DIAS.map(d => op(d, d + (d === 1 ? ' día' : ' días'), d === _pre.dias)).join('') + '</select>') +
    _rcCampo('preDsc', 'bi-tag', 'Descuento (%)', '<input id="preDsc" class="form-input" type="text" inputmode="decimal" maxlength="5" placeholder="Opcional" autocomplete="off" value="' +
      (_pre.dsc ? String(_pre.dsc).replace('.', ',') : '') + '" oninput="presupuestoDescuento(this.value)">') +
    _rcCampo('preNota', 'bi-chat-left-text', 'Aclaración', '<input id="preNota" class="form-input" type="text" maxlength="200" placeholder="Opcional" autocomplete="off" value="' +
      _preEsc(_pre.nota) + '" oninput="presupuestoCambio(\'nota\',this.value.trim())">').replace('class="rc-campo"', 'class="rc-campo pre-entero"') +
    '</div>' +
    '<div class="rc-pie"><button class="btn btn-secondary" onclick="cerrarPresupuesto()">Cerrar</button>' +
    '<span class="rc-pie-der"><button class="btn btn-secondary" id="preVaciar" onclick="presupuestoVaciar()"><i class="bi bi-trash"></i> Empezar de nuevo</button>' +
    '<button class="btn btn-primary" id="preBajar" onclick="presupuestoBajar()"><i class="bi bi-file-earmark-pdf"></i> Bajar en PDF</button></span></div>' +
    '</div></div>';
  m.classList.add('show');
  _prePintarLista();
  _preFoco('preBusca');
}

function cerrarPresupuesto() {
  const m = document.getElementById('presupuestoModal');
  if (m) m.classList.remove('show');
}

async function presupuestoVaciar() {
  if (_pre.items.length > 1 && typeof pedirConfirmacion === 'function' &&
      !(await pedirConfirmacion('Se sacan los ' + _pre.items.length + ' productos que cargaste.', { titulo: 'Empezar de nuevo', aceptar: 'Sacar todo' }))) return;
  _pre = _preNuevo();
  abrirPresupuesto();
}

/* Cualquier cambio después de bajarlo: ya no es el que se bajó, se conserva al cerrar. */
function presupuestoCambio(campo, valor) { _pre[campo] = valor; _pre.bajado = false; }
function presupuestoPrecios(may) { presupuestoCambio('may', !!may); _prePintarLista(); presupuestoBuscar(); }
function presupuestoDias(v) {
  presupuestoCambio('dias', parseInt(v, 10) || 7);
  try { localStorage.setItem(_PRE_LS, String(_pre.dias)); } catch (e) { /* no se acuerda la próxima, y listo */ }
}
function presupuestoDescuento(v) {
  const n = parseFloat(String(v).replace(',', '.'));
  presupuestoCambio('dsc', Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);
  _prePintarNumeros();
}

/* --- el buscador: nombre público o interno, tamaño y código, sin tildes, palabra por palabra.
   Los visibles, como en la venta. Un granel con bolsas es un solo resultado. --- */
function presupuestoResultados(q) {
  const palabras = _rcNorm(q).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  const barra = String(q).trim();
  const vistos = new Set();
  /* Una presentación también se encuentra por el nombre público de su producto, que es con el
     que se muestra: "algarroba" trae el alfajor suelto y la caja x12. */
  const ppal = p => (p.gramajePadreId && typeof principalDeVariante === 'function' ? principalDeVariante(p, _preProds()).nombreMostrado : '');
  return _preProds().filter(p => p && p.depurado !== true && p.oculto !== true &&
    ((p.codigoBarras && String(p.codigoBarras) === barra) ||
      palabras.every(w => _rcNorm([p.nombreMostrado, ppal(p), p.nombre, p.gramaje, p.codigo].filter(Boolean).join(' ')).includes(w))))
    .filter(p => {
      const esc = _preEscalas(p);
      const clave = esc.length ? esc[0].id : p.id;
      return !vistos.has(clave) && vistos.add(clave);
    })
    /* Primero el que se llama tal cual, después los que empiezan así: "mani" trae veinte. */
    .map(p => ({ p: p, n: _rcNorm(p.nombreMostrado || ppal(p) || p.nombre) }))
    .map(x => Object.assign(x, { orden: x.n === palabras.join(' ') ? 0 : x.n.startsWith(palabras.join(' ')) ? 1 : 2 }))
    .sort((a, b) => a.orden - b.orden)
    .map(x => x.p);
}

function presupuestoBuscar() {
  const c = document.getElementById('preRes');
  const q = (document.getElementById('preBusca') || {}).value || '';
  if (!c) return;
  c.hidden = !q.trim();
  if (c.hidden) { c.innerHTML = ''; return; }
  const res = presupuestoResultados(q);
  if (!res.length) { c.innerHTML = '<div class="rc-vacio">Ningún producto visible coincide con esa búsqueda.</div>'; return; }
  c.innerHTML = res.slice(0, _PRE_MAX).map(p => {
    const esc = _preEscalas(p);
    const i = presupuestoItem(p, esc.length ? esc[0].desde : 1, _pre.may);
    const chips = (esc.length ? esc.map(e => e.etiqueta) : [esPorPeso(p) ? 'POR PESO' : '']).concat(i.descuento > 0 ? ['-' + i.descuento + '%'] : [], i.sinMayorista ? ['SIN PRECIO MAY.'] : []);
    return '<div class="vprod-row" onclick="presupuestoAgregar(\'' + _preEsc(p.id) + '\')" title="Agregar al presupuesto">' +
      '<div class="vprod-img-ph"><i class="bi bi-box"></i>' + (p.imagen ? '<img class="vprod-img" src="' + _preEsc(p.imagen) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
      '<div style="min-width:0"><div class="vprod-nom">' + _preEsc(presupuestoNombre(p, _pre.may)) + '</div>' +
      '<div class="vprod-sub">' + chips.filter(Boolean).map(t => '<span class="vprod-chip neutro">' + _preEsc(t) + '</span>').join('') + '</div></div>' +
      '<div class="vprod-precios"><div class="vprod-precio">' + _prePesos(precioConDsc(i)) + (esPorPeso(p) ? ' el kilo' : '') + '</div></div></div>';
  }).join('') + (res.length > _PRE_MAX ? '<div class="vprod-ocultos"><span>Se muestran ' + _PRE_MAX + ' de ' + res.length + ': escribí algo más para encontrar el que buscás.</span></div>' : '');
}

/* Enter agrega si no hay duda: uno solo, o uno solo que se llama tal cual lo escrito. */
function presupuestoEnter() {
  const q = (document.getElementById('preBusca') || {}).value || '';
  const res = presupuestoResultados(q);
  const tal = res.filter(p => _rcNorm(presupuestoNombre(p, _pre.may)) === _rcNorm(q).split(/\s+/).filter(Boolean).join(' '));
  if (res.length === 1 || tal.length === 1) presupuestoAgregar((tal[0] || res[0]).id);
}

/* Por unidad entra 1 (y suma si ya estaba). Por peso entra sin cantidad y se va derecho a
   escribir los gramos: poner un número por las dudas es cobrar algo que nadie pidió. */
function presupuestoAgregar(id) {
  const p = _preProds().find(x => x && x.id === id);
  if (!p) return;
  const esc = _preEscalas(p);
  const clave = esc.length ? esc[0].id : p.id;
  let k = _pre.items.findIndex(i => i.id === clave);
  if (k < 0) { _pre.items.push({ id: clave, cantidad: esPorPeso(p) ? 0 : 1 }); k = _pre.items.length - 1; }
  else if (!esPorPeso(p)) _pre.items[k].cantidad++;
  _pre.bajado = false;
  const b = document.getElementById('preBusca');
  if (b) b.value = '';
  presupuestoBuscar();
  _prePintarLista();
  _preFoco(esPorPeso(p) ? 'preCant-' + k : 'preBusca');
}
function presupuestoSacar(k) { _pre.items.splice(k, 1); _pre.bajado = false; _prePintarLista(); }
function presupuestoCantidad(k, v) {
  if (!_pre.items[k]) return;
  _pre.items[k].cantidad = Math.max(0, parseInt(v, 10) || 0);
  _pre.bajado = false;
  _prePintarNumeros();
}

/* La lista entera. Mientras se escribe una cantidad corre solo _prePintarNumeros: redibujar le
   sacaría el foco al casillero en cada tecla. */
function _prePintarLista() {
  const c = document.getElementById('preLista');
  if (!c) return;
  /* Uno que ya no está en el catálogo se va del presupuesto: no hay precio que ponerle. */
  _pre.items = _pre.items.filter(i => _preProds().some(p => p && p.id === i.id));
  const hay = _pre.items.length > 0;
  ['preBajar', 'preVaciar'].forEach(id => { const b = document.getElementById(id); if (b) b.disabled = !hay; });
  if (!hay) c.innerHTML = '<div class="rc-vacio"><i class="bi bi-basket"></i> Todavía no agregaste productos.</div>';
  else {
    c.innerHTML = '<div class="rc-tabla-caja pre-caja"><table class="rc-tabla pre-tabla"><colgroup><col class="pre-c-prod"><col class="pre-c-cant"><col class="pre-c-precio"><col class="pre-c-sub"><col class="pre-c-x"></colgroup>' +
      '<thead><tr><th>Producto</th><th class="rc-der">Cantidad</th><th class="rc-der">Precio</th><th class="rc-der">Subtotal</th><th></th></tr></thead><tbody>' +
      _pre.items.map((it, k) => {
        const p = _preProds().find(x => x && x.id === it.id);
        const peso = esPorPeso(p), n = _preEsc(presupuestoNombre(p, _pre.may));
        return '<tr><td title="' + n + '">' + n + '</td>' +
          '<td class="rc-der"><input class="vi-qty' + (peso ? ' vi-qty-peso' : '') + '" id="preCant-' + k + '" type="number" min="1" step="' + (peso ? 50 : 1) + '" value="' + (it.cantidad || '') + '"' +
            (peso ? ' placeholder="gramos"' : '') + ' aria-label="Cantidad de ' + n + '" oninput="presupuestoCantidad(' + k + ',this.value)" ' +
            'onkeydown="if(event.key===\'Enter\'){event.preventDefault();_preFoco(\'preBusca\')}"><span class="pre-kg" id="preKg-' + k + '"></span></td>' +
          '<td class="rc-der" id="prePrecio-' + k + '"></td><td class="rc-der" id="preSub-' + k + '"></td>' +
          '<td class="rc-der"><button type="button" class="vi-remove" title="Sacar" aria-label="Sacar ' + n + '" onclick="presupuestoSacar(' + k + ')"><i class="bi bi-x"></i></button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="rc-total"><span class="rc-total-txt" id="preCuentas"></span><span class="rc-pill rc-pill-total" id="preTotal"></span></div>';
  }
  _prePintarNumeros();
}

function _prePintarNumeros() {
  const d = presupuestoDatos();
  const pon = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  d.lineas.forEach((l, k) => {
    pon('preKg-' + k, !l.peso ? '' : l.ok ? _preEsc(l.cantidad) : 'en gramos');
    pon('prePrecio-' + k, (l.descuento > 0 ? '<b>-' + l.descuento + '%</b> ' : '') + _prePesos(l.precio) + (l.peso ? ' el kilo' : ''));
    pon('preSub-' + k, l.ok ? _prePesos(l.subtotal) : '<span class="pre-falta">Falta la cantidad</span>');
  });
  /* Las cuentas van al lado del total y no en la lista: ahí quedaban abajo de todo, sin verse. */
  pon('preCuentas', presupuestoCuentas(d).map(c => _preEsc(c[0]) + ' ' + c[1]).join(' · '));
  pon('preTotal', 'TOTAL: ' + _prePesos(d.total));
  const a = document.getElementById('preAvisos');
  if (a) {
    const avisos = presupuestoAvisos(d);
    a.hidden = !avisos.length;
    a.innerHTML = avisos.length ? '<b><i class="bi bi-exclamation-triangle"></i> Revisá antes de mandarlo</b> (esto no sale en el PDF)' +
      avisos.map(x => '<div>' + _preEsc(x) + '</div>').join('') : '';
  }
}

/* El logo, en el formato que entiende jsPDF. Si no carga, va el nombre en letras. */
function _preLogo() {
  return new Promise(res => {
    try {
      const im = new Image();
      im.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          cv.getContext('2d').drawImage(im, 0, 0);
          res({ src: cv.toDataURL('image/png'), prop: im.naturalWidth / im.naturalHeight });
        } catch (e) { res(null); }
      };
      im.onerror = () => res(null);
      im.src = 'img/logo-brotes.png';
    } catch (e) { res(null); }
  });
}

/* El teléfono que muestra la tienda: el del Editor Web, que es el que el comercio mantiene al
   día. El de la Factura quedó con el número viejo (visto el 11/12/2026: 351 687 2770 contra
   351 7534851), y este papel va a un cliente que va a llamar. Si no se puede leer, '' : el PDF
   sale sin teléfono, que es mejor que con uno equivocado. Es la única lectura del módulo. */
async function _preTelefono() {
  try {
    const snap = await Promise.race([db.collection('config').doc('siteContent').get(),
      new Promise((_, no) => setTimeout(() => no(new Error('tarda')), 5000))]);
    return String((snap.exists && snap.data().telefonoDisplay) || '').trim() || null;
  } catch (e) { return ''; }
}

/* Los datos del negocio: el teléfono de la tienda, y lo demás de la Factura, que lo cambia el
   comercio; si falta algo, lo de config-negocio.js. */
function _preNegocio(tel) {
  const f = typeof facturaConfig !== 'undefined' && facturaConfig ? facturaConfig : {};
  const n = typeof NEGOCIO !== 'undefined' && NEGOCIO ? NEGOCIO : {};
  return {
    nombre: f.nombre || n.nombre || 'Brotes Dietética',
    direccion: f.direccion || n.direccionCompleta || '',
    telefono: tel == null ? (f.telefono || n.telefonoDisplay || '') : tel,
    email: f.email || n.email || '',
    instagram: f.instagram || (n.instagram ? '@' + n.instagram : ''),
  };
}

async function presupuestoBajar() {
  const datos = presupuestoDatos();
  if (!datos.lineas.length) { showAdminToast('Agregá al menos un producto', 'error'); return; }
  const falta = datos.lineas.findIndex(l => !l.ok);
  if (falta >= 0) {
    showAdminToast('Falta la cantidad de ' + datos.lineas[falta].nombre, 'error');
    _preFoco('preCant-' + falta);
    return;
  }
  if (!window.jspdf || !window.jspdf.jsPDF) { showAdminToast('La librería de PDF no cargó. Recargue la página.', 'error'); return; }
  const hoy = new Date();
  Object.assign(datos, { fecha: hoy, vence: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + _pre.dias) });
  const btn = document.getElementById('preBajar');
  if (btn) btn.disabled = true;
  try {
    const pdf = presupuestoPDF(datos, _preNegocio(await _preTelefono()), await _preLogo());
    pdf.save(presupuestoArchivo(datos));
    _pre.bajado = true;
    showAdminToast('Presupuesto bajado', 'success');
  } catch (e) {
    showAdminToast('No se pudo armar el PDF: ' + e.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function _preFecha(d) {
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
}

/* El cliente ve el nombre del archivo en WhatsApp: "Presupuesto Brotes - Juan Perez - 11-12-2026.pdf". */
function presupuestoArchivo(d) {
  const c = String(d.cliente || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  return 'Presupuesto Brotes' + (c ? ' - ' + c : '') + ' - ' + _preFecha(d.fecha).replace(/\//g, '-') + '.pdf';
}

/* ============================== EL PDF ============================== */

function presupuestoPDF(d, neg, logo) {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight();
  const M = 15, PIE = 18;
  const VERDE = [58, 82, 48], OSCURO = [43, 61, 35], DORADO = [176, 138, 78], TEXTO = [28, 33, 23], SUAVE = [79, 90, 67], ARENA = [247, 244, 236];
  const letra = (estilo, tam, color) => { pdf.setFont('helvetica', estilo); pdf.setFontSize(tam); pdf.setTextColor(color[0], color[1], color[2]); };
  let y = M;

  /* --- la cabecera --- */
  if (logo) pdf.addImage(logo.src, 'PNG', M, y, 50, 50 / logo.prop);
  else { letra('bold', 18, OSCURO); pdf.text(_preTexto(neg.nombre), M, y + 8); }
  letra('bold', 17, VERDE);
  pdf.text('PRESUPUESTO', W - M, y + 6, { align: 'right' });
  letra('normal', 9.5, SUAVE);
  pdf.text('Fecha: ' + _preFecha(d.fecha), W - M, y + 12, { align: 'right' });
  pdf.text('Válido hasta el ' + _preFecha(d.vence), W - M, y + 17, { align: 'right' });
  y += 22;
  pdf.setDrawColor(DORADO[0], DORADO[1], DORADO[2]); pdf.setLineWidth(0.6); pdf.line(M, y, W - M, y);
  y += 5;
  letra('normal', 8.5, SUAVE);
  pdf.text([neg.direccion, neg.telefono, neg.email, neg.instagram].map(_preTexto).filter(Boolean).join('  ·  '), M, y);
  y += 9;
  if (_preTexto(d.cliente)) {
    letra('normal', 10, SUAVE); pdf.text('Para:', M, y);
    letra('bold', 11, TEXTO); pdf.text(_preTexto(d.cliente), M + 11, y);
    y += 7;
  }
  if (d.may) { letra('normal', 9.5, SUAVE); pdf.text('Precios mayoristas', M, y); y += 6; }

  /* --- la tabla --- */
  const xCant = 122, xPrecio = 158, xSub = W - M - 2, anchoNombre = 82;
  const cabeceraTabla = () => {
    pdf.setFillColor(VERDE[0], VERDE[1], VERDE[2]); pdf.rect(M, y, W - M * 2, 8, 'F');
    letra('bold', 9, [255, 255, 255]);
    pdf.text('Producto', M + 2, y + 5.4);
    pdf.text('Cantidad', xCant, y + 5.4, { align: 'right' });
    pdf.text('Precio', xPrecio, y + 5.4, { align: 'right' });
    pdf.text('Subtotal', xSub, y + 5.4, { align: 'right' });
    y += 8;
  };
  cabeceraTabla();
  d.lineas.forEach((l, n) => {
    letra('normal', 10, TEXTO);
    const nombre = pdf.splitTextToSize(_preTexto(l.nombre) || '-', anchoNombre);
    const nota = l.descuento > 0 ? l.descuento + '% de descuento (antes ' + _prePesos(l.lista) + (l.peso ? ' el kilo' : '') + ')' : '';
    const alto = nombre.length * 4.6 + (nota ? 4 : 0) + 3.4;
    if (y + alto > H - PIE) { pdf.addPage(); y = M; cabeceraTabla(); }
    if (n % 2) { pdf.setFillColor(ARENA[0], ARENA[1], ARENA[2]); pdf.rect(M, y, W - M * 2, alto, 'F'); }
    const b = y + 5;
    letra('normal', 10, TEXTO);
    nombre.forEach((s, k) => pdf.text(s, M + 2, b + k * 4.6));
    pdf.text(_preTexto(l.cantidad), xCant, b, { align: 'right' });
    pdf.text(_prePesos(l.precio) + (l.peso ? ' el kilo' : ''), xPrecio, b, { align: 'right' });
    letra('bold', 10, TEXTO);
    pdf.text(_prePesos(l.subtotal), xSub, b, { align: 'right' });
    if (nota) { letra('normal', 8, SUAVE); pdf.text(nota, M + 2, b + nombre.length * 4.6 - 0.4); }
    y += alto;
  });

  /* --- las cuentas, siempre juntas en la misma hoja --- */
  const cuentas = presupuestoCuentas(d);
  letra('normal', 9.5, TEXTO);
  const nota = _preTexto(d.nota) ? pdf.splitTextToSize(_preTexto(d.nota), W - M * 2) : [];
  if (y + 4 + cuentas.length * 6 + 12 + (nota.length ? 8 + nota.length * 4.6 : 0) + 16 > H - PIE) { pdf.addPage(); y = M; }
  pdf.setDrawColor(221, 211, 189); pdf.setLineWidth(0.3); pdf.line(M, y, W - M, y);
  y += 4;
  cuentas.forEach(c => {
    letra('normal', 10, SUAVE);
    pdf.text(c[0], xPrecio, y + 3, { align: 'right' });
    pdf.text(c[1], xSub, y + 3, { align: 'right' });
    y += 6;
  });
  pdf.setFillColor(OSCURO[0], OSCURO[1], OSCURO[2]); pdf.rect(W - M - 80, y, 80, 11, 'F');
  letra('bold', 12, [255, 255, 255]); pdf.text('TOTAL', W - M - 76, y + 7.3);
  letra('bold', 14, [255, 255, 255]); pdf.text(_prePesos(d.total), xSub, y + 7.5, { align: 'right' });
  y += 18;

  if (nota.length) {
    letra('bold', 9.5, TEXTO); pdf.text('Aclaración', M, y); y += 5;
    letra('normal', 9.5, TEXTO); nota.forEach(s => { pdf.text(s, M, y); y += 4.6; });
    y += 3;
  }
  letra('normal', 9, SUAVE);
  pdf.text('Precios válidos hasta el ' + _preFecha(d.vence) + ', sujetos a disponibilidad de stock.', M, y); y += 4.8;
  if (typeof HACE_ENVIOS === 'undefined' || !HACE_ENVIOS) pdf.text('Retiro en el local' + (_preTexto(neg.direccion) ? ': ' + _preTexto(neg.direccion) : '') + '.', M, y);

  /* --- el pie de cada hoja --- */
  const hojas = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= hojas; i++) {
    pdf.setPage(i);
    letra('normal', 8, SUAVE);
    pdf.text('Presupuesto. No válido como factura.', M, H - 9);
    if (hojas > 1) pdf.text('Hoja ' + i + ' de ' + hojas, W - M, H - 9, { align: 'right' });
  }
  return pdf;
}

if (typeof window !== 'undefined') {
  Object.assign(window, { abrirPresupuesto, cerrarPresupuesto, presupuestoBajar, presupuestoVaciar, presupuestoCambio, presupuestoPrecios,
    presupuestoDias, presupuestoDescuento, presupuestoBuscar, presupuestoEnter, presupuestoAgregar, presupuestoSacar, presupuestoCantidad,
    presupuestoDatos, presupuestoPDF, _preFoco });
}
