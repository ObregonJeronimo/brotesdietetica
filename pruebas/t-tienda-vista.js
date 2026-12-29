/* La tienda y el sandbox sirven el mismo diseño. Solo cambia Firebase. */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const leer = path => fs.readFileSync(path,'utf8');
let ok = 0;
function prueba(nombre,condicion) { assert(condicion,nombre); ok++; }
const pagina=leer('index.html'), ignorados=leer('.vercelignore').split(/\r?\n/);
const estilos=pagina.indexOf('href="tienda/vista.css"');
const modulo=pagina.indexOf('src="tienda/vista.js"');
prueba('los estilos de la portada siguen a los del sitio',estilos>pagina.indexOf('href="footer-dev.min.css"'));
prueba('el carrito y el catálogo se cargan antes de la navegación',modulo>pagina.indexOf('src="app.min.js"'));
prueba('no hay carga de muestras ni del emulador en la tienda',!pagina.includes('sandbox/')&&!pagina.includes('firebase-config.sandbox'));
prueba('no se duplica el diseño en el emulador',!leer('firebase-config.sandbox.js').includes('tienda/vista'));
prueba('el panel no carga el diseño de la tienda',!leer('admin.html').includes('tienda/vista'));
prueba('se publican los estilos y la navegación',!ignorados.includes('tienda/')&&ignorados.includes('sandbox/'));
const css=leer('tienda/vista.css');
const portada=fs.readFileSync('tienda/portada.webp');
const portadaConManzanas='82954fbc721f1fb4231176952e9880d55ee57190ff2b29d01fef41bb7cc4d763';
prueba('la portada sigue en WebP y no se restaura la foto con el logo incorrecto',
  portada.toString('ascii',0,4)==='RIFF' && portada.toString('ascii',8,12)==='WEBP' &&
  require('crypto').createHash('sha256').update(portada).digest('hex')!==portadaConManzanas);
prueba('se sirven la portada HTML y los fondos de las categorías',leer('tienda/portadas.js').includes('/tienda/portada.webp') &&
  ['categorias.webp','mas-categorias.webp'].every(f=>css.includes('url('+f+')')&&fs.existsSync('tienda/'+f)));
prueba('el desplazamiento fijo de escritorio no empuja filtros sobre las fotos en móvil', /products-sidebar\s*\{ position:relative; top:auto/.test(css));
// La propuesta debe seguir usando el mismo orden y el mismo stock al rotar o recargar.
const propuesta=leer('tienda/vista.js');
// El acceso directo acompaña a toda la compra. El número se resuelve igual que
// en los otros enlaces del local y la consulta no depende del producto visible.
const lateral = pagina.slice(pagina.indexOf('class="catalogo-lateral"'),pagina.indexOf('class="products-main"'));
const enlace = lateral.match(/<a [^>]*data-negocio-href="waLink"[^>]*>/)?.[0];
prueba('ayuda general separada de la grilla y del formulario original',
  enlace && lateral.includes('Ocultar ayuda de compra') && pagina.includes('id="contactForm"'));
const negocio = vm.runInNewContext(leer('config-negocio.js')+'\nNEGOCIO;', {document:{addEventListener(){}}});
const enlaceFijo = pagina.match(/class="whatsapp-fijo">\s*(<a [^>]*>)/)?.[1];
prueba('el acceso fijo está separado del catálogo y abre WhatsApp sin reemplazar la tienda',
  enlaceFijo && enlaceFijo.includes('target="_blank"') && enlaceFijo.includes('rel="noopener"') &&
  /\.whatsapp-fijo\s*\{\s*position:fixed/.test(css));
prueba('la ayuda fija conserva la pregunta corta en móvil y la completa en escritorio',
  pagina.includes('<span>¿Te damos una mano<span> con tu pedido</span>?</span>') &&
  enlaceFijo.includes('¿Te damos una mano con tu pedido? Escribinos por WhatsApp') &&
  css.includes('.whatsapp-fijo span span { display:none }'));
const links = [enlace,enlaceFijo].map(enlace=>({
  getAttribute(k){return enlace.match(new RegExp(k+'="([^"]*)"'))?.[1]},
  setAttribute(k,v){this[k]=v}
}));
for (const telefono of ['5493510000001','5493510000002']) {
  negocio.whatsapp = telefono;
  negocio.hidratarDOM({querySelectorAll:s=>s==='[data-negocio-href]' ? links : []});
  prueba('la consulta usa el teléfono configurado y solo un mensaje general',
    links.every(link=>decodeURIComponent(link.href)==='https://wa.me/'+telefono+'?text=¡Hola! Necesito ayuda con mi compra.'));
}
let cerrarAyuda;
const ayudaDemo={querySelector:()=>({addEventListener:(evento,fn)=>{if(evento==='click')cerrarAyuda=fn}})};
vm.runInNewContext(propuesta.slice(propuesta.indexOf('const ayuda ='),propuesta.indexOf('Portadas.iniciar')),
  {$:s=>s==='.ayuda-compra'?ayudaDemo:null});
cerrarAyuda();
prueba('se puede ocultar la ayuda sin salir de la tienda',ayudaDemo.hidden===true);
let minimizar, claseFija, focoFijo=false, alVerAyuda, modoReducido;
const fijoDemo={classList:{add:c=>{claseFija=c},toggle:(c,v)=>{if(c==='con-ayuda')modoReducido=v}},querySelector:s=>s==='button'?
  {addEventListener:(evento,fn)=>{if(evento==='click')minimizar=fn}}:{focus:()=>{focoFijo=true}}};
vm.runInNewContext(propuesta.slice(propuesta.indexOf('const acceso ='),propuesta.indexOf('tienda.after(')),
  {$:s=>s==='.whatsapp-fijo'?fijoDemo:null, ayuda:ayudaDemo, window:{IntersectionObserver:true},
    IntersectionObserver:class {constructor(fn){alVerAyuda=fn} observe(el){assert.strictEqual(el,ayudaDemo)}}});
alVerAyuda([{isIntersecting:true}]);
prueba('se evita repetir la pregunta en móvil cuando se ve la ayuda del catálogo',modoReducido===true);
alVerAyuda([{isIntersecting:false}]);
prueba('el texto vuelve al salir del catálogo',modoReducido===false);
minimizar();
prueba('minimizar deja el enlace activo y enfocado',claseFija==='compacto' && focoFijo &&
  css.includes('.whatsapp-fijo.compacto { --texto-fijo:none'));
prueba('el acceso no se superpone al carrito ni a la ficha',
  /body:has\([^)]*#cartSidebar\.show[^)]*#productDetailModal\.show[^)]*\) \.whatsapp-fijo \{ display:none/.test(css));
prueba('carrito claro con texto oscuro y WhatsApp en verde más claro',
  css.includes('.cta-buttons .btn-cta-primary { background:#e4c38c; color:#46341e }') &&
  css.includes('.cta-buttons .btn-cta-secondary { background:#30845a }'));
const lugar=pagina.slice(pagina.indexOf('id="ubicacion"'),pagina.indexOf('class="cta-section"'));
const pie=pagina.slice(pagina.indexOf('<footer'),pagina.indexOf('</footer>'));
prueba('dirección, horario y teléfono siguen visibles junto al mapa y en el pie',
  [lugar,pie].every(s=>s.includes('Manuel de Falla 6924') && s.includes('data-negocio="horario"') &&
    s.includes('data-negocio="telefonoDisplay"') && s.includes('data-negocio-href="waLink"')));
prueba('se conservan el texto editable, el carrito y el acceso a WhatsApp',
  ['cta-title','cta-text','goToCartBtn','ctaCartCount','Hablar por WhatsApp'].every(id=>
    pagina.slice(pagina.indexOf('class="cta-section"'),pagina.indexOf('<footer')).includes(id)));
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
// La hoja de la tienda se carga después de toolbar.css. Esa hoja también fija dos
// columnas en el teléfono, por eso se verifica además la grilla móvil explícita.
const columnas = [...css.matchAll(/@media\((min|max)-width:(\d+)px\)\s*\{\s*#productos\s*\{\s*--cols:(\d+)/g)];
const porFila = ancho => columnas.reduce((n,[,modo,limite,cant]) =>
  (modo==='min' ? ancho>=+limite : ancho<=+limite) ? +cant : n, 3);
prueba('se conserva la grilla flexible y el ancho mínimo cero',
  css.includes('repeat(var(--cols,3),minmax(0,1fr))') && css.includes('repeat(2,minmax(0,1fr))!important'));
prueba('dos tarjetas en celular y tablet vertical, tres en notebook y hasta cuatro en escritorio',
  [320,390,768,820,1024,1366,1600,1650,1920,2560].map(porFila).join()==='2,2,2,3,3,3,3,4,4,4');
prueba('la foto entra entera y el nombre se puede partir',
  /#productos \.product-image img\s*\{[^}]*object-fit:contain/.test(css) &&
  /#productos \.product-info\s*\{[^}]*overflow-wrap:anywhere/.test(css));
prueba('el hover no enmascara una compra ni habilita visualmente un agotado',
  css.includes('.pdm-add-btn):hover:not(:disabled,.added)') &&
  css.includes('.pdm-add-btn).added { background:var(--brand-verde)') &&
  css.includes('.pdm-add-btn,.gramaje-btn):disabled'));
prueba('el precio por kilo mantiene junta la unidad y la ficha permite acomodar una oferta',
  css.includes('.precio-por-kilo { display:inline-block') && css.includes('.pdm-price-row { flex-wrap:wrap'));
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
  const vista=leer('tienda/vista.js');
  const [normalizar,imagenes]=vm.runInNewContext(vista.slice(vista.indexOf('const normalizar ='),vista.indexOf('const alias ='))+'[normalizar,imagenes]');
  prueba('se encuentran los nombres sin acentos',normalizar('  CHÍA ')==='chia');
  prueba('hay fotos para los 29 rubros',fs.existsSync('tienda/mas-categorias.webp') &&
    [...grupos].every(g=>imagenes.includes(normalizar(g))));
  prueba('una página completa',altas.length===12);
  prueba('solo altas de prueba locales', altas.every(a=>a.opts.method==='POST' &&
    a.ruta.startsWith('http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/productos?documentId=demoTienda')));
  prueba('cada producto tiene foto',altas.every(a=>fs.existsSync(JSON.parse(a.opts.body).fields.imagen.stringValue.slice(1))));
  console.log(ok+' pasaron, 0 fallaron');
});
