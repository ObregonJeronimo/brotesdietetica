const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fuente = leer('busqueda-productos.js');
const html = leer('admin.html');
const lista = ['Maní tostado sin sal', 'Maní sin sal', 'Maní tostado salado', 'Maní con sal',
  'Maní con miel sin sal', 'Maní con salsa', 'Maní con sal sin azúcar'].map((nombre,id)=>({nombre,id}));
const ventas = html.slice(html.indexOf('function _coincideVenta('),html.indexOf('function _buscarProdVentaConEtiqueta('));
const crear = new Function('allProducts', fuente + '\n' + ventas + '\nreturn {buscar:_buscarProdVenta, ocultos:_ocultosVenta};');
const api = crear(lista);
let n = 0;
function igual(obtenido, esperado, caso) {
  assert.deepEqual(obtenido, esperado, caso);
  n++;
}
const ids = q => api.buscar(q).map(p => p.id);
igual(ids('  MANI   sal  ').slice(0,3), [3,6,2], 'primero los salados');
igual(ids('sal maní').slice(0,3), [3,6,2], 'orden inverso');
igual(ids('mani tost sal'), [2,0], 'fragmentos');
igual(ids('mani con sal').sort(), [2,3,6], 'con sal excluye sin sal, salsa y con miel sin sal');
igual(ids('mani sin sal').sort(), [0,1,4], 'sin sal es obligatorio');
igual(ids('sin azucar mani'), [6], 'sin azúcar y con sal');
igual(ids('mani con azucar'), [], 'no inventar atributos');
igual(ids('Mani de sal'), [], 'de no se elimina');
igual(ids('la mani'), [], 'la no se elimina');
igual(ids('mani y sal'), [], 'y no se elimina');
igual(ids('mani x sal'), [], 'x no se elimina');
igual(ids('con').sort(), [3,4,5,6], 'con solo no se elimina');
igual(ids('salado mani tostado'), [2], 'tres palabras en otro orden');
const chico = crear([{nombre:'Maní s/sal'}, {nombre:'Maní c/sal'}, {nombre:'Maní congelado'}]);
igual(chico.buscar('mani sin sal').map(p=>p.nombre), ['Maní s/sal'], 'abreviatura sin');
igual(chico.buscar('mani con sal').map(p=>p.nombre), ['Maní c/sal'], 'abreviatura con');
const muchos = crear([...Array.from({length:40}, (_, id)=>({nombre:'Maní tostado sin sal',id})),
  {nombre:'Maní salado', id:40}, {nombre:'Maní sal', id:41}, {nombre:'Maní sal', oculto:true, id:42},
  {nombre:'Maní sal', depurado:true, id:43}, {nombre:'Otro', codigo:'000320',codigoBarras:'7790001234567',id:44}]);
igual(muchos.buscar('mani sal').length, 25, 'tope');
igual(muchos.buscar('mani sal').slice(0,2).map(p=>p.id), [41,40], 'orden antes de limitar');
igual(muchos.buscar('mani sal',p=>p.id===40).map(p=>p.id), [40], 'contexto de venta');
igual(muchos.ocultos('sal mani').map(p=>p.id), [42], 'ocultos aparte');
igual(muchos.buscar('7790001234567')[0].id, 44, 'código de barras');
igual(muchos.buscar('77900012'), [], 'no confundir barras parciales');
igual(muchos.buscar('320')[0].id, 44, 'código interno parcial');
igual(muchos.buscar('otro 320')[0].id, 44, 'nombre y código');
const app = leer('app.js');
const desde = app.indexOf('function _levenshtein(');
const hasta = app.indexOf('const NOVEDADES_DIAS', desde);
const tienda = new Function('productos', 'busquedaTexto', 'ordenPrecio', fuente + '\n' + app.slice(desde, hasta) +
  '\nconst categoriaActual="Todos",subcategoriaActual="",ordenAlfa=null,document={},revelar=()=>{},updateSortButtonUI=()=>{};' +
  'let resultado;const precioFinal=p=>p.precio, renderProductsPaginated=r=>resultado=r.map(p=>p.id);aplicarFiltros();return resultado;');
const web = [
  {id:'s',nombre:'Maní sin sal',descripcion:'Ver también maní con sal',precio:1},
  {id:'c',nombre:'Maní tostado salado',descripcion:'Hay versión sin sal',precio:2},
  {id:'g',nombre:'Maní tostado salado',gramaje:'250 g',gramajePadreId:'c'},
  {id:'m',nombre:'Miel',categoria:'Orgánicos',descripcion:'Córdoba',codigo:'001967'},
  {id:'n',nombre:'Nueces',nombreMostrado:'Nuez mariposa'}
];
igual(tienda(web,'mani con sal'), ['c'], 'la descripción no contradice el nombre');
igual(tienda(web,'mani sin sal'), ['s'], 'sin sal excluye la otra variedad');
igual(tienda(web,'sal mani'), ['c','s'], 'tienda por relevancia');
igual(tienda(web,'sal mani','asc'), ['s','c'], 'tienda respeta orden por precio');
igual(tienda(web,'mani 250'), ['c'], 'una sola tarjeta del principal');
igual(tienda(web,'001967'), [], 'ningún código interno en la tienda');
igual(tienda(web,'miel cordoba organicos'), ['m'], 'descripción y categoría');
igual(tienda(web,'nueces'), ['n'], 'mantener plural');
igual(tienda(web,'maripossa'), ['n'], 'mantener tolerancia web a errores');
igual(tienda(web,'sin'), ['s'], 'no devolver todo el catálogo si sólo se busca sin');
igual(tienda(web,'Mani sin tacc'), [], 'no inferir sin TACC');
igual(tienda(web,'maní la'), [], 'no omitir la en web');
for (const [pagina,script] of [[html,'admin-compras.js'],[leer('index.html'),'app.min.js']]) {
  const pos = pagina.indexOf('src="busqueda-productos.js"');
  igual(pos >= 0 && pos < pagina.indexOf('src="'+script+'"'), true, 'orden de los scripts');
}
console.log(n + ' pasaron, 0 fallaron');
