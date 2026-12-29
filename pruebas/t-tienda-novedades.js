/**
 * LA TIENDA: CATEGORÍAS AL COSTADO, NOVEDADES Y PROMOCIONES, EL MAPA Y LA LETRA (09/12/2026).
 *
 * Pedido de Thiago:
 * - las categorías en una columna a la izquierda y las tarjetas de productos más grandes;
 * - dos filtros nuevos: Novedades (cargados en los últimos 30 días) y Promociones (con % de
 *   oferta; antes era "Ofertas", que solo aparecía si había alguno);
 * - sin la sección de Opiniones (no tenía ninguna) y con "Encontranos acá": el mapa de Google
 *   con el pin en Manuel de Falla 6924;
 * - la letra de toda la tienda a 17 px, salvo el título grande del inicio;
 * - la paleta "Bosque y oro".
 */
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');

let ok = 0, fail = 0;
const t = (d, c, extra) => {
  if (c) { ok++; console.log('  OK   ' + d); }
  else { fail++; console.log('  FALLA ' + d + (extra !== undefined ? '   [' + JSON.stringify(extra).slice(0, 300) + ']' : '')); }
};
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const app = leer('app.js');
const min = leer('app.min.js');
const html = leer('index.html');
const css = leer('styles.css');
const tool = leer('toolbar.css');

/* Saca una función de arriba de todo de app.js, contando llaves. */
function fuente(nombre) {
  const i = app.indexOf('function ' + nombre + '(');
  if (i < 0) throw new Error('no está ' + nombre);
  let j = app.indexOf('{', i), n = 0;
  for (; j < app.length; j++) { if (app[j] === '{') n++; else if (app[j] === '}' && --n === 0) break; }
  return app.slice(i, j + 1);
}

console.log('\n-- Novedades y Promociones: el filtro --');
const linNov = app.split(/\r?\n/).filter(l => /^const NOVEDADES_DIAS = 30;$/.test(l));
t('Novedades son los últimos 30 días', linNov.length === 1);
const crear = new Function('productos', 'estado', linNov[0] + '\n' + fuente('esNovedad') + '\n' +
  'let categoriaActual=estado.cat, subcategoriaActual=null, busquedaTexto=estado.q||"", ordenAlfa=estado.alfa||null, ordenPrecio=null;\n' +
  'let salida=null; const renderProductsPaginated=(r)=>{salida=r;}; const updateSortButtonUI=()=>{}; const revelar=()=>{};\n' +
  'const _searchScore=(q,p)=>p.nombre.toLowerCase().includes(q.toLowerCase())?1:0; const precioFinal=(p)=>p.precio;\n' +
  'const document={};\n' + fuente('aplicarFiltros') + '\naplicarFiltros(); return {salida, esNovedad};');
const DIA = 864e5, ahora = Date.now();
const prods = [
  { id: 'nuevo', nombre: 'Yogurt griego', creadoMs: ahora - 2 * DIA, descuento: 0, precio: 100 },
  { id: 'viejo', nombre: 'Almendras', creadoMs: ahora - 90 * DIA, descuento: 15, precio: 200 },
  { id: 'sinfecha', nombre: 'Avena', creadoMs: 0, descuento: 0, precio: 50 },
  { id: 'padre', nombre: 'Maní', creadoMs: ahora - 200 * DIA, descuento: 0, precio: 80 },
  { id: 'bolsa', nombre: 'Maní x 5 kg', creadoMs: ahora - 3 * DIA, gramajePadreId: 'padre', descuento: 0, precio: 70 },
  { id: 'suelta', nombre: 'Nuez x 2 kg', creadoMs: ahora - 5 * DIA, gramajePadreId: 'oculto', descuento: 10, precio: 90 },
  { id: 'casi', nombre: 'Chía', creadoMs: ahora - 29.9 * DIA, descuento: 0, precio: 60 },
  { id: 'paso', nombre: 'Lino', creadoMs: ahora - 30.1 * DIA, descuento: 0, precio: 60 },
];
const ids = (r) => r.salida.map(p => p.id);
let r = crear(prods, { cat: 'Novedades', alfa: 'asc' });
t('esNovedad: sin fecha no es novedad', r.esNovedad({ creadoMs: 0 }) === false);
t('Novedades: los nuevos, por nombre como toda la tienda (arranca en A-Z)', JSON.stringify(ids(r)) === JSON.stringify(['casi', 'padre', 'suelta', 'nuevo']), ids(r));
t('  un producto con una bolsa nueva sale (su tarjeta es la del principal)', ids(r).includes('padre') && !ids(r).includes('bolsa'));
t('  una bolsa suelta (su principal no está en la tienda) sale sola', ids(r).includes('suelta'));
t('  29,9 días sí, 30,1 días no', ids(r).includes('casi') && !ids(r).includes('paso'));
t('  sin fecha de alta no sale', !ids(r).includes('sinfecha'));
r = crear(prods, { cat: 'Novedades', q: 'yogurt' });
t('Novedades con búsqueda', JSON.stringify(ids(r)) === JSON.stringify(['nuevo']), ids(r));
r = crear(prods, { cat: 'Promociones' });
t('Promociones: solo los que tienen % de oferta', JSON.stringify(ids(r).sort()) === JSON.stringify(['suelta', 'viejo']), ids(r));
r = crear(prods, { cat: 'Todos' });
t('Todos sigue igual (las bolsas con su principal en la tienda no tienen tarjeta)', ids(r).length === 7 && !ids(r).includes('bolsa'), ids(r));
t('ya no queda el filtro "Ofertas"', !/'Ofertas'/.test(app));

console.log('\n-- los botones --');
const rcf = fuente('renderCategoryFilters');
const orden = [...rcf.matchAll(/_especial\('(\w+)'/g)].map(m => m[1]);
t('arriba: Todos, Populares, Novedades, Promociones (siempre a la vista)', JSON.stringify(orden) === JSON.stringify(['Todos', 'Populares', 'Novedades', 'Promociones']), orden);
t('  después el título "Categorías" y las categorías', /filter-titulo[\s\S]*textContent = 'Categorías'[\s\S]*Object\.keys\(mapa\)/.test(rcf));
t('  Promociones ya no depende de que haya alguna', !/productos\.some\(p=>\(p\.descuento/.test(rcf));
const rp = fuente('renderProducts');
t('sin promociones: "Por ahora no hay promociones"', /categoriaActual==='Promociones'\)\?'Por ahora no hay promociones\. ¡Volvé pronto!'/.test(rp));
t('sin novedades: "Por ahora no hay novedades"', /categoriaActual==='Novedades'\)\?'Por ahora no hay novedades\. ¡Volvé pronto!'/.test(rp));
t('  buscando algo sigue "No se encontraron productos"', /!busquedaTexto&&categoriaActual==='Promociones'/.test(rp) && /'No se encontraron productos'/.test(rp));
t('la fecha de alta se lee del producto', /creadoMs:\(r\.creadoEn&&typeof r\.creadoEn\.toMillis==='function'\)\?r\.creadoEn\.toMillis\(\):0/.test(app));
t('en la compu, tocar una categoría sube al principio de los productos', app.includes("function _subirAlCatalogo() { if (!window.matchMedia || !window.matchMedia('(min-width: 992px)').matches) return;") && app.split('aplicarFiltros(); _subirAlCatalogo();').length - 1 === 3);
t('12 productos por página (3 o 2 por fila)', /^const PRODUCTS_PER_PAGE = 12;/m.test(app));
t('app.min.js está recompilado', min.includes('Promociones') && min.includes('Por ahora no hay novedades') && !min.includes('Ofertas'));

console.log('\n-- la página --');
t('la columna izquierda conserva las categorías y la ayuda antes del catálogo',
  /<div class="products-layout"><div class="catalogo-lateral"><aside class="products-sidebar" aria-label="Categorías"><div class="category-filters" id="categoryFilters"><\/div><\/aside>\s*<div class="ayuda-compra">[\s\S]*?<\/div>\s*<\/div><div class="products-main"><div class="products-toolbar">/.test(html));
t('  una sola lista de categorías', (html.match(/id="categoryFilters"/g) || []).length === 1);
t('Opiniones ya no está (ni en el menú)', !/id="resenas"/.test(html) && !/>Opiniones</.test(html) && !/id="reviewsGrid"/.test(html));
t('  y sin la lista, la tienda no lee las reseñas', /async function loadReviews\(\)\{\s*const grid=document\.getElementById\('reviewsGrid'\);if\(!grid\)return;/.test(app));
t('"Encontranos acá" con el mapa en Manuel de Falla 6924', /<section id="ubicacion" class="ubicacion-section">[\s\S]*Encontranos acá[\s\S]*<iframe src="https:\/\/www\.google\.com\/maps\?q=Manuel\+de\+Falla\+6924%2C\+X5021\+C%C3%B3rdoba%2C\+Argentina&amp;output=embed"/.test(html));
t('  el mapa carga recién al llegar (lazy) y tiene título', /<iframe [^>]*title="Mapa: Brotes Dietética, Manuel de Falla 6924, Córdoba" loading="lazy"/.test(html));
t('  "Cómo llegar" y la dirección salen de config-negocio', /data-negocio-href="mapaComoLlegar"/.test(html) && /data-negocio="mapaDireccion"/.test(html));
const neg = leer('config-negocio.js');
t('  config-negocio tiene la dirección con el número', /mapaDireccion: 'Manuel de Falla 6924',/.test(neg) && /mapaComoLlegar: 'https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Manuel\+de\+Falla\+6924/.test(neg));
t('  va donde estaba Opiniones: entre los productos y el cartel de abajo', html.indexOf('id="productos"') < html.indexOf('id="ubicacion"') && html.indexOf('id="ubicacion"') < html.indexOf('class="cta-section"'));
t('  el menú lleva a Ubicación', /<a class="nav-link" href="#ubicacion">Ubicación<\/a>/.test(html));
const csp = JSON.parse(leer('vercel.json')).headers.flatMap(h => h.headers).find(h => h.key === 'Content-Security-Policy').value;
t('  la seguridad del sitio deja mostrar el mapa (www.google.com)', /frame-src [^;]*https:\/\/\*\.google\.com/.test(csp));

console.log('\n-- la letra y los colores --');
t('la letra de la tienda a 17 px', /html \{ font-size: 106\.25%;/.test(css) && /body \{ font-family: var\(--font-body\); font-size: 1rem;/.test(css));
t('  el título grande del inicio queda igual (dividido por 1,0625)', /font-size: clamp\(2\.7294rem, 7\.4vw, 5\.2706rem\)/.test(css) && /\.hero-title \{ font-size: 1\.8824rem; \}/.test(css));
t('paleta Bosque y oro', /--brand-verde: #3a5230;/.test(css) && /--brand-mostaza: #b08a4e;/.test(css) && /--brand-crudo: #ebe3d1;/.test(css) && /--brand-negro: #1c2117;/.test(css));
t('  el texto secundario ya no es gris', /--color-text-light: #4f5a43;/.test(css));
for (const f of ['politicas.html', 'mayoristas.html', 'resena.html']) {
  const s = leer(f);
  t('  ' + f + ' con los mismos cuatro', s.includes('#3a5230') && s.includes('#b08a4e') && s.includes('#ebe3d1') && !/--brand-verde: ?#3d402f/.test(s));
}
t('la columna de categorías solo en la compu (desde 992 px), 3 por fila desde 1200', /@media \(min-width: 992px\) \{\r?\n    \.products-section \.container \{ max-width: 1480px; \}/.test(tool) && /@media \(min-width: 1200px\) \{\r?\n    \.products-layout \.products-grid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/.test(tool));
t('styles.min.css y toolbar.min.css recompilados', leer('styles.min.css').includes('font-size:106.25%') && leer('toolbar.min.css').includes('.products-sidebar'));

console.log('\n' + ok + ' pasaron, ' + fail + ' fallaron');
process.exit(fail ? 1 : 0);
