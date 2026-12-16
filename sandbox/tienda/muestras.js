/* Opcional, con el sandbox ya iniciado. Solo agrega productos de muestra nuevos
   a demo-brotes. Las fotos y precios son ficticios. */
const muestras = [
  ['Almendras', 'Frutos secos', '250 g', 4200],
  ['Granola clásica', 'Cereales', '500 g', 4600],
  ['Semillas de chía', 'Semillas', '250 g', 2850],
  ['Avena arrollada', 'Cereales', '500 g', 2300],
  ['Nueces mariposa', 'Frutos secos', '250 g', 3900],
  ['Semillas de zapallo', 'Semillas', '200 g', 2800],
  ['Harina integral', 'Harinas', '1 kg', 2100],
  ['Té verde en hebras', 'Infusiones', '100 g', 3200],
  ['Castañas de cajú', 'Frutos secos', '', 28000],
  ['Semillas de lino', 'Semillas', '250 g', 1850],
  ['Garbanzos', 'Legumbres', '500 g', 2600],
  ['Granola con chocolate', 'Cereales', '350 g', 3700]
];
async function cargar() {
  const ruta = 'http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/productos';
  for (const [i, [nombre,categoria,gramaje,precio]] of muestras.entries()) {
    const id = 'demoTienda' + String(i+1).padStart(2,'0');
    const fields = {
      nombre: {stringValue:nombre}, categoria: {stringValue:categoria}, gramaje: {stringValue:gramaje},
      precio: {integerValue:precio}, tipoVenta: {stringValue:gramaje ? 'unidad' : 'peso'},
      stock: {integerValue:gramaje ? 20 : 5000}, descuento: {integerValue:i===5 ? 15 : 0},
      imagen: {stringValue:'/sandbox/tienda/muestra-' + (i+1) + '.webp'},
      popular: {booleanValue:i < 4}, creadoEn: {timestampValue:new Date().toISOString()}
    };
    const r = await fetch(ruta + '?documentId=' + id, { method:'POST', redirect:'error',
      headers:{Authorization:'Bearer owner','Content-Type':'application/json'}, body:JSON.stringify({ fields }) });
    if (!r.ok && r.status !== 409) throw Error(id + ' · ' + r.status);
  }
  console.log('Catálogo de muestra listo en demo-brotes');
}
cargar().catch(e => { console.error(e); process.exitCode = 1; });
