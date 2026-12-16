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
// La propuesta debe seguir usando el mismo orden y el mismo stock al rotar o recargar.
const propuesta=leer('sandbox/tienda/vista.js');
const opciones={options:[],add(op){this.options.push(op)}};
const medio={matches:true,addEventListener(_,fn){this.rotar=fn}};
vm.runInNewContext(propuesta.slice(propuesta.indexOf('for (const valor of'),propuesta.indexOf("$('.products-toolbar').append")),
  {ordenar:opciones,matchMedia:()=>medio,Option:function(textContent,value){return {textContent,value}}});
prueba('orden compacto en celular',opciones.options.map(o=>o.textContent).join('|')==='Ordenar|Precio ↑|Precio ↓|A a Z|Z a A');
medio.matches=false;
medio.rotar();
prueba('al rotar se conservan las opciones y sus valores',opciones.options[1].textContent==='Menor precio' &&
  opciones.options.map(o=>o.value).join('|')==='|precio-asc|precio-desc|nombre-asc|nombre-desc');

const app=leer('app.js');
let html='',alLlegar;
const escenario={crearAtajos(){},filtros:{},productos:[],carrito:[{id:'hornito',cantidad:1,precio:10500}],
  MutationObserver:class {constructor(fn){alLlegar=fn} observe(){}},
  document:{getElementById:()=>({querySelectorAll:()=>[],insertBefore(el){html=el.innerHTML}}),createElement:()=>({})},
  fotoTienda:()=>'',optImg:()=>'',esc:String,FOTO_SIN_FOTO:'',formatPrice:String,esPesoProd:()=>false,pasoCantidad:()=>1};
vm.runInNewContext(app.slice(app.indexOf('function renderCartItems()'),app.indexOf('function updateShippingBar('))+
  '\nrenderCartItems();\n'+propuesta.slice(propuesta.indexOf('function alCargarCatalogo()'),propuesta.indexOf('function actualizarTarjetas()')),escenario);
prueba('sin catálogo no se permite superar la cantidad guardada',html.includes(' disabled'));
escenario.productos.push({id:'hornito',stock:2});
alLlegar();
prueba('la llegada del stock habilita el + sin cambiar el precio ni la cantidad',!html.includes(' disabled') &&
  escenario.carrito[0].precio===10500 && escenario.carrito[0].cantidad===1);
escenario.productos[0].stock=1;
alLlegar();
prueba('se respeta el límite de stock',html.includes(' disabled'));
prueba('el menú deja desplazarse con muy poca altura',/\.navbar-collapse\.show\s*\{[^}]*100dvh[^}]*overflow-y:auto/.test(css));
prueba('filtros de tablet en una sola fila',/@media\(max-width:991\.98px\)\s*\{[^@]*#productos \.category-filters,[^{]*\{[^}]*flex-wrap:nowrap[^}]*overflow-x:auto/.test(css));
prueba('el selector de gramos queda accesible en horizontal',/div:has\(> \.pgt-total\)\s*\{[^}]*100dvh[^}]*overflow-y:auto/.test(css));
prueba('el correo del pie puede cortarse',css.includes('#contacto-footer a { overflow-wrap:anywhere'));
prueba('el avatar no desplaza el carrito al iniciar sesión',css.includes('#mainNavbar #authNavBtn > * { grid-area:1 / 1 }'));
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
