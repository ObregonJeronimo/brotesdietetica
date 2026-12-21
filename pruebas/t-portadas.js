/* Orden, fechas, imágenes, campos editables y resguardo de siteContent. */
const fs = require('fs'), vm = require('vm'), assert = require('node:assert/strict');
const leer = f => fs.readFileSync(f,'utf8');
const ctx = {URL,location:{hostname:'brotesdietetica.vercel.app'}};
vm.runInNewContext(leer('tienda/portadas.js') + '\nthis.api = Portadas;',ctx);
const {original, hoy, estado, visibles, fotoValida} = ctx.api;
let n=0;
function prueba(desc,ok) {assert(ok,desc); n++;}
const a=original(), dia='2026-12-21';
const promo={...a,titulo:'Oferta',desde:dia,hasta:dia};
prueba('sin configurar se conserva la portada de las tres bolsas', visibles()[0].imagen===a.imagen && a.alt.includes('almendras'));
prueba('inicio en Córdoba', hoy(new Date('2026-12-21T03:00:00Z'))===dia);
prueba('fin en Córdoba', hoy(new Date('2026-12-22T02:59:59Z'))===dia);
prueba('fecha inclusive', estado(promo,dia)==='Activa');
prueba('futura', estado(promo,'2026-12-20')==='Programada');
prueba('vencida', estado(promo,'2026-12-22')==='Finalizada');
prueba('desactivar conserva la programación',estado({...promo,activa:false},dia)==='Oculta');
prueba('sin activas hay respaldo',visibles({lista:[promo]},'2026-12-22')[0].titulo===a.titulo);
prueba('el orden se respeta',visibles({lista:[promo,a]},dia).map(p=>p.titulo).join() === [promo.titulo,a.titulo].join());
prueba('se saltean datos incompletos',visibles({lista:[null,{}, {...promo,imagen:'/admin'},a]},dia).length===1);
prueba('foto del editor',fotoValida('https://firebasestorage.googleapis.com/v0/b/bucket/o/site%2Fportadas%2Ffoto.webp?alt=media'));
prueba('sin direcciones del emulador en producción',!fotoValida('http://127.0.0.1:9199/v0/b/demo/o/site%2Fportadas%2Ffoto.webp'));
prueba('sin imágenes arbitrarias', !fotoValida('https://otra.test/o/site/portadas/uno.webp'));
const html=leer('admin.html'),tienda=leer('index.html'),panel=leer('admin-portadas.js');
prueba('orden de carga',tienda.indexOf('tienda/portadas.js')>0 && tienda.indexOf('tienda/portadas.js')<tienda.indexOf('app.min.js') &&
  html.indexOf('tienda/portadas.js')>0 && html.indexOf('tienda/portadas.js')<html.indexOf('admin-portadas.js'));
prueba('el Editor Web deja intactos los datos anteriores',!html.includes('id="sc_heroImgFile"') && panel.includes("mergeFields:['portadas']"));
prueba('preview del sandbox no apunta a la tienda real',html.includes("startsWith('/sandbox')?'/sandbox/index':'/'"));
const validar=vm.runInNewContext('('+panel.slice(panel.indexOf('function validar('),panel.indexOf('  const fotos ='))+')');
prueba('sin ALT no se guarda',validar({...a,alt:' '})[0]==='alt');
prueba('decorativa puede tener ALT vacío',!validar({...a,alt:'',decorativa:true}));
prueba('rango invertido',validar({...promo,hasta:'2026-12-20'})[0]==='hasta');
prueba('se exige título',validar({...a,titulo:''})[0]==='titulo');
const visor=leer('tienda/portadas.js');
prueba('las mediciones del carrusel no duplican títulos ni enlaces',visor.includes("soloTexto ? 'div' : 'h1'") && visor.includes("soloTexto ? 'span' : 'a'") && visor.includes("medida.setAttribute('aria-hidden','true')"));
console.log(n+' pasaron, 0 fallaron');
