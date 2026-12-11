/* ==========================================================================
   PRESUPUESTO EN PDF  —  Brotes Dietética
   ==========================================================================
   Pedido de Thiago (11/12/2026), la versión simple: en la venta (mostrador y
   mayorista), el botón "Presupuesto" baja un PDF con lo que está cargado, para
   mandarlo por WhatsApp o imprimirlo.

   NO REGISTRA NADA: no crea la venta, no toca el stock ni la caja, no escribe en
   la base. La venta queda abierta como estaba, para seguirla o cancelarla.

   LOS NÚMEROS SON LOS DE LA VENTA, no se calculan acá: los renglones salen de
   vistaItemsVenta (un granel que sale de dos bolsas es una sola línea), cada
   subtotal de subtotalItem, y el total de calcularTotalesVenta o
   calcVentaMayTotales. Así el papel no puede decir otra cosa que la pantalla.

   Lo que es de puertas adentro (el costo, de qué bolsa sale, lo que falta de stock)
   nunca va en el PDF. Los avisos de la ventana (un precio en $0, uno sin mayorista,
   uno que no deja ganancia) son para quien lo arma.
   ========================================================================== */

const PRESUPUESTO_DIAS = [1, 3, 7, 15, 30];
const _PRE_LS = 'brotesPresupuestoDias';
/* Lo que se va a bajar: se fija al abrir la ventana, para que el PDF sea lo que se vio. */
let _pre = null;

function _preEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _prePesos(n) { return '$' + Math.round(Number(n) || 0).toLocaleString('es-AR'); }

/* Las letras del PDF (Helvetica) no tienen emojis ni comillas tipográficas: con uno solo
   adentro, jsPDF escribe mal el renglón entero. */
function _preTexto(s) {
  return String(s == null ? '' : s)
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').replace(/…/g, '...')
    .replace(/\s+/g, ' ').replace(/[^\x20-\x7E\xA1-\xFF]/g, '').trim();
}

/* El nombre que lee el cliente, como en la lista de precios: al público el nombre público,
   en la mayorista el interno; con su tamaño si tiene ("Mani RC x 80 g"). Una línea de granel
   con bolsas ya trae el nombre del producto. */
function presupuestoNombre(linea, may) {
  const dicho = String((linea && linea.nombre) || '');
  if (!linea || linea.__sub != null || linea.escalaId) return dicho;
  const prods = typeof allProducts !== 'undefined' ? allProducts : [];
  const p = prods.find(x => x && x.id === linea.id);
  if (!p) return dicho;
  /* Una presentación sin nombre público propio usa el de su producto, como en la tienda. */
  const ppal = typeof principalDeVariante === 'function' ? principalDeVariante(p, prods) : p;
  const base = may ? dicho : (p.nombreMostrado || (ppal && ppal.nombreMostrado) || dicho);
  const n = typeof _nombreConPresentacion === 'function' ? _nombreConPresentacion(Object.assign({}, p, { nombre: base }), base) : base;
  const g = String(p.gramaje || '').trim();
  const junto = s => String(s).toLowerCase().replace(/\s+/g, '');
  return g && !esPorPeso(linea) && junto(n).indexOf(junto(g)) < 0 ? n + ' ' + g : n;
}

/* Todo lo que dice el PDF, armado de la venta que está abierta. */
function presupuestoDatos(ctx) {
  const may = ctx === 'may';
  const items = may ? ventaMayItems : ventaItems;
  const tot = may ? calcVentaMayTotales() : calcularTotalesVenta();
  const entrega = may ? ventaMayTipoEntrega : ventaTipoEntrega;
  const campo = document.getElementById(may ? 'ventaMayCliente' : 'ventaCliente');
  const cli = campo ? String(campo.value || '').trim() : '';
  const lineas = (typeof vistaItemsVenta === 'function' ? vistaItemsVenta(items) : items).map(i => {
    const d = Number(i.descuento || 0);
    return {
      nombre: presupuestoNombre(i, may),
      cantidad: fmtCantidad(i),
      peso: esPorPeso(i),
      lista: Number(i.precio || 0),
      descuento: d,
      precio: precioConDsc(i),
      subtotal: i.__sub != null ? Number(i.__sub) : subtotalItem(i),
    };
  });
  return {
    may: may,
    cliente: /^consumidor final$/i.test(cli) ? '' : cli,
    lineas: lineas,
    subtotal: tot.subtotal,
    descuentoPct: tot.descuentoPct || 0,
    descuentoMonto: tot.descuentoMonto || 0,
    cuponMonto: tot.cuponMonto || 0,
    envia: entrega === 'envio',
    envio: tot.envio || 0,
    total: tot.total,
  };
}

/* Lo que hay entre los renglones y el total, para la ventana y el PDF. Vacío si el total es la
   suma de los renglones. */
function presupuestoCuentas(d) {
  const c = [];
  if (d.descuentoMonto > 0) c.push(['Descuento (' + String(d.descuentoPct).replace('.', ',') + '%)', '-' + _prePesos(d.descuentoMonto)]);
  if (d.cuponMonto > 0) c.push(['Cupón', '-' + _prePesos(d.cuponMonto)]);
  if (d.envia) c.push(['Envío', d.envio > 0 ? _prePesos(d.envio) : 'gratis']);
  return c.length ? [['Subtotal', _prePesos(d.subtotal)]].concat(c) : c;
}

/* Lo que conviene mirar antes de mandarlo. Solo se ve en la ventana. */
function presupuestoAvisos(ctx, datos) {
  const may = ctx === 'may';
  const items = may ? ventaMayItems : ventaItems;
  const prods = typeof allProducts !== 'undefined' ? allProducts : [];
  const out = [];
  const juntar = l => l.slice(0, 4).join(', ') + (l.length > 4 ? ' y ' + (l.length - 4) + ' más' : '');
  const enCero = datos.lineas.filter(l => !(l.precio > 0)).map(l => l.nombre);
  if (enCero.length) out.push((enCero.length === 1 ? 'Está en $0: ' : 'Están en $0: ') + juntar(enCero) + '.');
  const vistos = new Set();
  const sinMay = [], sinGanar = [];
  items.forEach(i => {
    if (!i || vistos.has(i.id)) return;
    vistos.add(i.id);
    const p = prods.find(x => x && x.id === i.id);
    if (may && p && !(Number(p.precioMayorista) > 0)) sinMay.push(i.nombre);
    const cobra = precioConDsc(i) * (1 - datos.descuentoPct / 100);
    if (cobra > 0 && typeof _mayoristaSinGanancia === 'function' && _mayoristaSinGanancia(cobra, i.costo)) {
      sinGanar.push(i.nombre + ' (' + _prePesos(cobra) + ', costó ' + _prePesos(i.costo) + ')');
    }
  });
  if (sinMay.length) out.push((sinMay.length === 1 ? 'No tiene precio mayorista y va al de mostrador: ' : 'No tienen precio mayorista y van al de mostrador: ') + juntar(sinMay) + '.');
  if (sinGanar.length) out.push('Con este precio no ganás nada (o casi nada): ' + juntar(sinGanar) + '.');
  return out;
}

/* ============================ LA VENTANA ============================ */

function _preDiasGuardados() {
  let d = 7;
  try { d = parseInt(localStorage.getItem(_PRE_LS), 10); } catch (e) { /* sin localStorage: 7 */ }
  return PRESUPUESTO_DIAS.indexOf(d) >= 0 ? d : 7;
}

function abrirPresupuesto(ctx) {
  const c = ctx === 'may' ? 'may' : 'min';
  if (!(c === 'may' ? ventaMayItems : ventaItems).length) { showAdminToast('Agregá al menos un producto', 'error'); return; }
  const m = document.getElementById('presupuestoModal');
  if (!m) return;
  _pre = presupuestoDatos(c);
  const avisos = presupuestoAvisos(c, _pre);
  const dias = _preDiasGuardados();
  /* Las cuentas van al lado del total y no en la lista: ahí quedaban abajo de todo, sin verse. */
  const cuentas = presupuestoCuentas(_pre).map(c => _preEsc(c[0]) + ' ' + c[1]).join(' · ');
  m.innerHTML = '<div class="modal-box rc-box"><div class="modal-header rc-cab">' +
    '<h3><span class="rc-cab-ico"><i class="bi bi-file-earmark-text"></i></span> Presupuesto' + (_pre.may ? ' mayorista' : '') + '</h3>' +
    '<button class="modal-close" onclick="cerrarPresupuesto()"><i class="bi bi-x-lg"></i></button></div>' +
    '<div class="rc-cuerpo">' +
    '<p class="rc-ayuda">Se baja un PDF para mandar por WhatsApp o imprimir. <b>No registra la venta</b>: no descuenta stock ni entra a la caja.</p>' +
    '<div class="rc-filtros">' +
    _rcCampo('preCliente', 'bi-person', 'Para', '<input id="preCliente" class="form-input" type="text" maxlength="60" placeholder="Nombre (opcional)" value="' +
      _preEsc(_pre.cliente) + '" autocomplete="off">') +
    _rcCampo('preDias', 'bi-calendar-check', 'Válido por', '<select id="preDias" class="form-input">' +
      PRESUPUESTO_DIAS.map(d => '<option value="' + d + '"' + (d === dias ? ' selected' : '') + '>' + d + (d === 1 ? ' día' : ' días') + '</option>').join('') + '</select>') +
    _rcCampo('preNota', 'bi-chat-left-text', 'Aclaración', '<input id="preNota" class="form-input" type="text" maxlength="200" placeholder="Opcional" autocomplete="off">') +
    '</div>' +
    (avisos.length ? '<div class="pre-avisos"><b><i class="bi bi-exclamation-triangle"></i> Revisá antes de mandarlo</b> (esto no sale en el PDF)' +
      avisos.map(a => '<div>' + _preEsc(a) + '</div>').join('') + '</div>' : '') +
    '<div class="rc-vista"><div class="rc-vista-cab"><span class="rc-vista-tit"><i class="bi bi-list-ul"></i> Lo que va a salir</span></div>' +
    '<div class="rc-tabla-caja"><table class="rc-tabla pre-tabla"><colgroup><col class="pre-c-prod"><col class="pre-c-cant"><col class="pre-c-precio"><col class="pre-c-sub"></colgroup>' +
    '<thead><tr><th>Producto</th><th class="rc-der">Cantidad</th><th class="rc-der">Precio</th><th class="rc-der">Subtotal</th></tr></thead><tbody>' +
    _pre.lineas.map(l => '<tr><td title="' + _preEsc(l.nombre) + '">' + _preEsc(l.nombre) + (l.descuento > 0 ? ' <b>-' + l.descuento + '%</b>' : '') + '</td>' +
      '<td class="rc-der">' + _preEsc(l.cantidad) + '</td><td class="rc-der">' + _prePesos(l.precio) + (l.peso ? ' el kilo' : '') + '</td>' +
      '<td class="rc-der">' + _prePesos(l.subtotal) + '</td></tr>').join('') +
    '</tbody></table></div>' +
    '<div class="rc-total"><span class="rc-total-txt">' + cuentas + '</span><span class="rc-pill rc-pill-total">TOTAL: ' + _prePesos(_pre.total) + '</span></div></div>' +
    '<div class="rc-pie"><button class="btn btn-secondary" onclick="cerrarPresupuesto()">Volver a la venta</button>' +
    '<span class="rc-pie-der"><button class="btn btn-primary" id="preBajar" onclick="presupuestoBajar()"><i class="bi bi-file-earmark-pdf"></i> Bajar en PDF</button></span></div>' +
    '</div></div>';
  m.classList.add('show');
}

function cerrarPresupuesto() {
  const m = document.getElementById('presupuestoModal');
  if (m) m.classList.remove('show');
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

/* Los datos del negocio: los de la factura (Editor), que los cambia el comercio, y si
   falta alguno, los de config-negocio.js. */
function _preNegocio() {
  const f = typeof facturaConfig !== 'undefined' && facturaConfig ? facturaConfig : {};
  const n = typeof NEGOCIO !== 'undefined' && NEGOCIO ? NEGOCIO : {};
  return {
    nombre: f.nombre || n.nombre || 'Brotes Dietética',
    direccion: f.direccion || n.direccionCompleta || '',
    telefono: f.telefono || n.telefonoDisplay || '',
    email: f.email || n.email || '',
    instagram: f.instagram || (n.instagram ? '@' + n.instagram : ''),
  };
}

async function presupuestoBajar() {
  if (!_pre) return;
  if (!window.jspdf || !window.jspdf.jsPDF) { showAdminToast('La librería de PDF no cargó. Recargue la página.', 'error'); return; }
  const val = id => { const e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  const dias = parseInt(val('preDias'), 10) || 7;
  try { localStorage.setItem(_PRE_LS, String(dias)); } catch (e) { /* no se acuerda la próxima, y listo */ }
  const hoy = new Date();
  const datos = Object.assign({}, _pre, {
    cliente: val('preCliente'),
    nota: val('preNota'),
    fecha: hoy,
    vence: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias),
  });
  const btn = document.getElementById('preBajar');
  if (btn) btn.disabled = true;
  try {
    const pdf = presupuestoPDF(datos, _preNegocio(), await _preLogo());
    pdf.save(presupuestoArchivo(datos));
    cerrarPresupuesto();
    showAdminToast('Presupuesto bajado. La venta no se registró.', 'success');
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
  const c = String(d.cliente || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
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
  if (!d.envia) pdf.text('Retiro en el local' + (_preTexto(neg.direccion) ? ': ' + _preTexto(neg.direccion) : '') + '.', M, y);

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
  window.abrirPresupuesto = abrirPresupuesto;
  window.cerrarPresupuesto = cerrarPresupuesto;
  window.presupuestoBajar = presupuestoBajar;
  window.presupuestoDatos = presupuestoDatos;
  window.presupuestoPDF = presupuestoPDF;
}
