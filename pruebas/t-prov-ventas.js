/* El archivo compartible sólo refleja la mercadería del proveedor elegido. */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
let ok = 0;
const t = (nombre, condicion) => { assert(condicion,nombre); ok++; };
const ctx = { window:{} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('admin-proveedores.js','utf8'), ctx);
const fecha = new Date(2026,11,16,20,8);
for (const [dias,inicio] of [[30,'2026-11-17'],[90,'2026-09-18'],[180,'2026-06-20']]) {
  const {desde,hasta,fin} = ctx._provFechas(dias, fecha);
  t('incluye hoy sin sumar otro día · ' + dias, ctx._provFecha(desde) === inicio &&
    hasta === fecha && ctx._provFecha(fin) === '2026-12-17' && desde.getHours() === 0 && fin.getHours() === 0);
}
const prods = [{id:'p', nombre:'Maní', lista:'a', tipoVenta:'peso', costo:111, stock:999},
  {id:'u',nombre:'Galleta',lista:'a'}, {id:'z', nombre:'Otra lista', lista:'b'}];
const venta = (numero,items,total,envio=0) => ({ numero, items, total, envio, fecha:new Date(2026,11,5),
  cliente:'Nombre privado', usuario:'privado@test', cajaId:'privado' });
const linea = (id, cantidad, subtotal) => ({ id,cantidad,subtotal });
const datos = (...ventas) => ({desde:'2026-10-01', hasta:'2026-12-01',ventasNetas:ctx._provVentasNetas(ventas,prods)});
const exportar = (d,id='a') => ctx._provDocVentas({id,nombre:'Mi proveedor'},d);
const base = datos(
  venta(15,[linea('p',500,4000),linea('u',2,2000),linea('z',3,4000)],9500,1000),
  {...venta(25,[linea('u',1,1500)],1500),_tipo:'mayorista'});
const doc = exportar(base);
const [res, porProducto, detalle] = doc.bloques;
t('dos ventas y dos productos', res.filas[0][1] === 2 && res.filas[1][1] === 2);
t('neto sin envío y descuentos repartidos', res.filas[2][1] === '$6.600,00');
t('suma por producto',porProducto.filas[0].join('|') === 'Maní|500|g|3400' &&
  porProducto.filas[1].join('|') === 'Galleta|3|u|3200');
t('detalle de cada venta',detalle.filas.length === 3 && detalle.filas.some(f => f.join('|') === '2026-12-05|Mayorista|#25|Galleta|1|u|1500'));
t('sin datos ajenos ni internos',!/privado|Otra lista|stock|costo|deuda|ganancia|catálogo|compras|999|111/i.test(JSON.stringify(doc)));
t('el otro proveedor recibe su parte', exportar(base,'b').bloques[2].filas[0][6] === 3400);
const cent = datos(venta(1,[linea('p',1,1),linea('u',1,1),linea('z',1,1)],1));
t('el reparto cierra al centavo', [...cent.ventasNetas.values()].flatMap(d=>d.filas).reduce((a,f)=>a+f.importe,0)===100);
const sin = datos(venta(1,[linea('p',1,250),linea('borrado',1,750)],500));
t('no reasigna mercadería borrada', exportar(sin).bloques[2].filas[0][6]===125);
t('un cupón puede dejar la venta en cero', exportar(datos(venta(1,[linea('u',1,100)],0))).bloques[2].filas[0][6] === 0);
assert.throws(()=>exportar(datos()),/No hay ventas/); ok++;
assert.throws(()=>exportar(datos(venta(1,[linea('u',1,0)],500))),/Revisá/); ok++;
console.log(ok + ' pasaron, 0 fallaron');
