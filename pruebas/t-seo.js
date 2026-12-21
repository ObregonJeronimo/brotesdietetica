/* Lo que reciben los buscadores y las redes antes de ejecutar JavaScript. */
const fs = require('fs'), vm = require('vm'), assert = require('node:assert/strict');
const leer = f => fs.readFileSync(f,'utf8');
const inicio = leer('index.html');
const dominio = 'https://brotesdietetica.vercel.app';
const rutas = ['/', '/mayoristas', '/politicas'];
let n = 0;
function prueba(nombre, valor) { assert(valor, nombre); n++; }

const urls = [...leer('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
prueba('solo se anuncian las páginas públicas', urls.join()===rutas.map(r=>dominio+r).join());
const robots = leer('robots.txt');
prueba('se permite leer las instrucciones noindex y se anuncia el mapa',
  robots.includes('User-agent: *') && robots.includes('Sitemap: '+dominio+'/sitemap.xml') && !/^Disallow:\s*\//im.test(robots));
const vercel = JSON.parse(leer('vercel.json'));
for (const ruta of rutas) {
  const f = ruta==='/' ? 'index.html' : ruta.slice(1)+'.html';
  const pagina = leer(f), head = pagina.split('</head>')[0];
  const titulo = head.match(/<title>([^<]+)<\/title>/)[1];
  const desc = head.match(/name="description" content="([^"]+)"/)[1];
  prueba('ruta pública '+f, ruta==='/' || vercel.rewrites.some(r=>r.source===ruta && r.destination==='/'+f));
  prueba('una canónica y una URL al compartir '+f, head.split('rel="canonical"').length===2 &&
    head.includes('rel="canonical" href="'+dominio+ruta+'"') && head.includes('property="og:url" content="'+dominio+ruta+'"'));
  prueba('texto de la vista previa '+f, head.includes('property="og:title" content="'+titulo+'"') &&
    head.includes('property="og:description" content="'+desc+'"') && !/noindex/i.test(head));
  prueba('imagen compartida '+f, head.includes('property="og:image" content="'+dominio+'/img/og-brotes.jpg"') &&
    head.includes('name="twitter:card" content="summary_large_image"') && fs.existsSync('img/og-brotes.jpg'));
  const niveles = [...pagina.matchAll(/<h([1-6])\b/g)].map(m=>Number(m[1]));
  prueba('títulos sin saltos '+f, niveles[0]===1 && niveles.filter(v=>v===1).length===1 &&
    niveles.every((v,i)=>!i || v<=niveles[i-1]+1));
}
prueba('búsqueda local y retiro', /<title>[^<]*Rivera Indarte, Córdoba<\/title>/.test(inicio) &&
  /name="description" content="[^"]*retiralo/.test(inicio) && !/envíos/i.test(inicio.split('</head>')[0]));
prueba('reseña privada sin indexar',leer('resena.html').includes('name="robots" content="noindex, nofollow"'));
for(const ruta of ['/admin','/seed','/setup-inicial']) {
  prueba('fuera de Google '+ruta,vercel.headers.some(r=>r.source===ruta+'(.*)' &&
    r.headers.some(h=>h.key==='X-Robots-Tag' && h.value.includes('noindex'))));
}
const ld = inicio.match(/<script type="application\/ld\+json" id="datosLocal">([\s\S]*?)<\/script>/)[1];
const local = JSON.parse(ld), ficha = {textContent:ld};
const ctx = {
  document:{addEventListener(){},querySelectorAll:()=>[],getElementById:id=>id==='datosLocal'?ficha:null},
  fetch:async()=>({ok:true,json:async()=>({fields:{
    whatsapp:{stringValue:'5493510000000'},instagram:{stringValue:'@prueba'}
  }})})
};
const negocio = vm.runInNewContext(leer('config-negocio.js')+'\nNEGOCIO;',ctx);
prueba('comercio con identificación estable',local['@type']==='GroceryStore' && local.name===negocio.nombre &&
  local.url===dominio+'/' && local['@id']===local.url+'#local');
prueba('dirección del local y de retiro',local.address.streetAddress==='Manuel de Falla 6924' &&
  local.address.streetAddress===negocio.direccion && negocio.direccion===negocio.mapaDireccion &&
  negocio.direccionCompleta.startsWith(negocio.direccion+',') && local.hasMap===negocio.mapsUrl &&
  local.address.addressLocality===negocio.ciudad && local.address.postalCode===negocio.codigoPostal);
const horas = local.openingHoursSpecification[0];
prueba('horario visible y estructurado',horas.dayOfWeek.join()==='Monday,Tuesday,Wednesday,Thursday,Friday,Saturday' &&
  horas.opens==='09:00' && horas.closes==='20:00' && inicio.includes(negocio.horario));
prueba('logo e imagen públicos',[local.logo,local.image].every(url=>url.startsWith(dominio+'/') && fs.existsSync(url.slice(dominio.length+1))));
const fotos = leer('tienda/portadas.js');
prueba('versión móvil más liviana sin reemplazar la del editor',fotos.includes("movil ? p.movil : '/tienda/portada-celular.webp'") &&
  fs.statSync('tienda/portada-celular.webp').size < fs.statSync('tienda/portada.webp').size);
(async()=>{
  const ok = await negocio.aplicarContenidoDelPanel();
  const actual = JSON.parse(ficha.textContent);
  prueba('contactos públicos actualizados con la lectura del editor',ok &&
    actual.telephone==='+5493510000000' && actual.sameAs[0]==='https://instagram.com/prueba');
  console.log(n+' pasaron, 0 fallaron');
})().catch(err=>{console.error(err);process.exitCode=1;});
