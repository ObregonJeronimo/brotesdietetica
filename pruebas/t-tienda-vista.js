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
const pedidos=[];
const local='http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents';
const muestra={name:local+'/productos/prod001',updateTime:'hora',fields:{
  nombre:{stringValue:'Almendra'},codigo:{stringValue:'000001'},categoria:{stringValue:'Frutos secos'}
}};
vm.runInNewContext(leer('sandbox/tienda/categorias-demo.js'),{console,fetch:async (ruta,opts)=>{
  pedidos.push({ruta,body:opts.body && JSON.parse(opts.body)});
  return {ok:true,json:async()=>({documents:[muestra,{...muestra,name:local+'/productos/otro'}]})};
}});
setImmediate(()=>{
  prueba('la carga de categorías queda en demo-brotes',pedidos.every(p=>p.ruta.startsWith(local)));
  const ajustes=pedidos.flatMap(p=>p.body?.writes || []);
  prueba('solo se reetiqueta la muestra conocida',ajustes.length===1 && ajustes[0].update.name===muestra.name &&
    ajustes[0].currentDocument.updateTime===muestra.updateTime && ajustes[0].updateMask.fieldPaths.join(',')==='categoria,subcategoria');
  const items=pedidos.filter(p=>p.ruta.startsWith(local+'/productos?documentId=demoVista')).map(p=>p.body.fields);
  const grupos=new Set(items.map(f=>f.categoria.stringValue));
  prueba('29 categorías visibles', grupos.size===29);
  prueba('35 subcategorías',new Set(items.filter(f=>f.subcategoria.stringValue)
    .map(f=>f.categoria.stringValue+'/'+f.subcategoria.stringValue)).size===35);
  const vista=leer('sandbox/tienda/vista.js');
  const [normalizar,imagenes]=vm.runInNewContext(vista.slice(vista.indexOf('const normalizar ='),vista.indexOf('const alias ='))+'[normalizar,imagenes]');
  prueba('se encuentran los nombres sin acentos',normalizar('  CHÍA ')==='chia');
  prueba('hay fotos para los 29 rubros',fs.existsSync('sandbox/tienda/mas-categorias.webp') &&
    [...grupos].every(g=>imagenes.includes(normalizar(g))));
  prueba('una página completa',altas.length===12);
  prueba('solo altas de prueba locales', altas.every(a=>a.opts.method==='POST' &&
    a.ruta.startsWith('http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/productos?documentId=demoTienda')));
  prueba('cada producto tiene foto',altas.every(a=>fs.existsSync(JSON.parse(a.opts.body).fields.imagen.stringValue.slice(1))));
  console.log(ok+' pasaron, 0 fallaron');
});
