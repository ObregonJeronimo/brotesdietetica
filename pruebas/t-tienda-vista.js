/* El diseño optativo nunca se activa en la tienda publicada ni en el panel.
   Se ejecuta la selección de recursos del sandbox, no hay conexión a Firebase. */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const leer = path => fs.readFileSync(path,'utf8');
let ok = 0;
function prueba(nombre,condicion) { assert(condicion,nombre); ok++; }
const sandbox = leer('firebase-config.sandbox.js');
const activar = sandbox.slice(sandbox.indexOf('// Vista de diseño optativa'));
function recursos(url) {
  const rutas = [];
  vm.runInNewContext(activar, {
    location: new URL(url,'http://localhost:5180'), URLSearchParams,
    document: {
      createElement: () => ({}),
      head: {append: (...elementos) => rutas.push(...elementos.map(e => e.href || e.src))}
    }
  });
  return rutas;
}
for (const url of ['/sandbox','/sandbox?vista=nueva','/sandbox/index','/sandbox/index?vista=anterior','/index?vista=nueva']) {
  prueba('queda intacto '+url,recursos(url).length===0);
}
const nuevos = recursos('/sandbox/index?vista=nueva');
prueba('se carga la nueva vista', nuevos.length===2 && nuevos.every(p=>p.startsWith('/sandbox/tienda/') && fs.existsSync(p.slice(1))));
prueba('el index original no incluye la propuesta',!leer('index.html').includes('sandbox/tienda/'));
const css=leer('sandbox/tienda/vista.css');
prueba('el desplazamiento fijo de escritorio no empuja filtros sobre las fotos en móvil', /products-sidebar\s*\{ position:relative; top:auto/.test(css));
const script=leer('sandbox/tienda/muestras.js');
const altas=[];
vm.runInNewContext(script, {fetch:async (ruta,opts)=>{
  altas.push({ruta,opts});
  return {ok:true};
},console});
setImmediate(()=>{
  prueba('una página completa',altas.length===12);
  prueba('solo altas de prueba locales', altas.every(a=>a.opts.method==='POST' &&
    a.ruta.startsWith('http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/productos?documentId=demoTienda')));
  prueba('cada producto tiene foto',altas.every(a=>fs.existsSync(JSON.parse(a.opts.body).fields.imagen.stringValue.slice(1))));
  console.log(ok+' pasaron, 0 fallaron');
});
