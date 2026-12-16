/* Para la vista de categorías, después de muestras.js. Solo en el emulador.
   Nombres de las categorías y subcategorías públicas del 16/12. Cada renglón
   suma un ejemplo por subcategoría o uno general si no hay divisiones. */
const ejemplos = {
  'Aceites': ['Aceite de oliva'],
  'Bazar y decoracion': ['Cuenco de cerámica'],
  'Cereales y copos': ['Granolas|Granola de avena'],
  'Conservas y dulces': ['Miel de flores'],
  'Cremas corporales': ['Crema humectante'],
  'Endulzantes': ['Azúcares|Azúcar rubia'],
  'Esencias y saborizantes': ['Esencia de vainilla'],
  'Especias y condimentos': ['Hongos secos|Gírgolas secas','Sales|Sal marina'],
  'Frescos': ['Yogur natural'],
  'Frutas secas y desecadas': ['Pasas de uva|Pasas rubias','Arándanos|Arándanos rojos','Dátiles|Dátiles sin carozo',
    'Otras frutas desecadas|Manzana desecada','Mix de frutas|Mix de frutas secas','Duraznos|Orejones','Frutas tropicales|Mango seco'],
  'Frutos secos': ['Avellanas','Almendras|Almendras tostadas','Nueces|Nueces pecán','Mix de frutos secos','Pistachos','Castañas','Maní'],
  'Galletas y snacks': ['Snacks salados|Bastones de sésamo','Snacks dulces|Galletitas de avena'],
  'General': ['Huevos de campo'],
  'Golosinas': ['Bañados con chocolate|Alfajor de chocolate'],
  'Harinas y feculas': ['Harinas especiales|Harina de coco','Féculas|Fécula de maíz'],
  'Higiene personal': ['Jabón de lavanda'],
  'Infusiones y hierbas': ['Yerba mate|Yerba suave'],
  'Lacteos y bebidas vegetales': ['Bebida de almendras'],
  'Legumbres y cereales': ['Lentejas'],
  'Mascotas': ['Galletitas para perros'],
  'Medicinas Naturales': ['Propóleo'],
  'Panificados': ['Pan integral'],
  'Panificados sin TACC': ['Pan de arroz'],
  'Pastas y fideos': ['Fideos tirabuzón'],
  'Reposteria': ['Decoración|Granas','Frutas para repostería|Cerezas','Gelatinas|Gelatina sin sabor','Coco|Coco rallado','Cacao|Cacao amargo'],
  'Semillas': ['Chía|Chía negra','Sésamo|Sésamo integral','Girasol|Girasol pelado','Quinoa|Quinoa blanca','Lino|Lino dorado','Mix de semillas'],
  'Suplementos': ['Proteína vegetal'],
  'Untables': ['Pasta de maní'],
  'Viandas y comidas listas': ['Bowl de pollo y vegetales']
};
const ruta = 'http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/productos';
const headers = {Authorization:'Bearer owner','Content-Type':'application/json'};

// La siembra general reparte categorías por índice, por ejemplo Nuez en Semillas.
// Ajustar solo las etiquetas iniciales conocidas de esos documentos de ejemplo.
const anteriores = ['Frutos secos','Semillas','Harinas','Infusiones','Snacks','Aceites','Endulzantes','Legumbres','Cereales','Cosmetica natural'];
const familias = [
  [/^(Almendra|Nuez|Castaña|Mani|Pistacho|Avellana)/,'Frutos secos'],
  [/^Semilla/,'Semillas'], [/^Harina/,'Harinas y feculas'], [/^(Yerba|T[eé] |Manzanilla|Boldo|Tilo)/,'Infusiones y hierbas'],
  [/^(Barrita|Galleta|Tostada)/,'Galletas y snacks'], [/^Aceite/,'Aceites'], [/^(Stevia|Azucar)/,'Endulzantes'],
  [/^Miel/,'Conservas y dulces'], [/^(Lenteja|Garbanzo|Poroto|Arveja)/,'Legumbres y cereales'],
  [/^(Avena|Granola|Quinoa|Amaranto|Trigo|Mijo)/,'Cereales y copos'], [/^Crema/,'Cremas corporales'], [/^Jabon/,'Higiene personal']
];
function etiquetas(id, d) {
  const i = Number(id.slice(4)) - 1;
  const nombre = d.nombre?.stringValue || '';
  if (/^prod\d{3}$/.test(id) && i >= 0 && i < 100) {
    if (d.codigo?.stringValue !== String(i+1).padStart(6,'0') ||
      d.categoria?.stringValue !== anteriores[i%10] ||
      !['','Almendras','Nueces','Mixes','Chia','Lino','Girasol','Integrales','Sin gluten','Yerbas','Te','Hierbas','Barritas','Galletas'].includes(d.subcategoria?.stringValue || '')) return;
  } else if (!/^demoTienda(0[1-9]|1[0-2])$/.test(id) || !d.imagen?.stringValue?.startsWith('/sandbox/tienda/muestra-')) return;
  const categoria = familias.find(([patron])=>patron.test(nombre))?.[1];
  if (!categoria) return;
  const subcategoria = [[/^Almendra/,'Almendras'],[/^Nue/,'Nueces'],[/^Mani/,'Maní'],[/^Pistacho/,'Pistachos'],
    [/^Avellana/,'Avellanas'],[/^Castaña/,'Castañas'],[/^Granola/,'Granolas'],[/^Yerba/,'Yerba mate'],
    [/^Semilla.*ch[ií]a/i,'Chía'],[/^Semilla.*lino/i,'Lino'],[/^Semilla.*girasol/i,'Girasol']].find(([patron])=>patron.test(nombre))?.[1] || '';
  return {categoria,subcategoria};
}
async function cargarRubros() {
  const resp = await fetch(ruta+'?pageSize=500',{headers,redirect:'error'});
  if (!resp.ok) throw Error(resp.status);
  const docs = (await resp.json()).documents || [];
  for (const d of docs) {
    const id = d.name.split('/').pop();
    const cambio = etiquetas(id,d.fields);
    if (!cambio) continue;
    const fields = { categoria:{stringValue:cambio.categoria}, subcategoria:{stringValue:cambio.subcategoria} };
    if (Object.keys(fields).every(k=>fields[k].stringValue===(d.fields[k]?.stringValue || ''))) continue;
    const write = {update:{ name:d.name,fields }, updateMask:{fieldPaths:['categoria','subcategoria']},
      currentDocument:{updateTime:d.updateTime}};
    const r = await fetch(ruta.replace('/productos',':commit'),{method:'POST',redirect:'error',headers,
      body:JSON.stringify({writes:[write]})});
    if (!r.ok) throw Error(id+' · '+r.status);
  }
  let n=0;
  for (const [categoria,lista] of Object.entries(ejemplos)) {
    for (const ejemplo of lista) {
      const [sub,nombre=sub]=ejemplo.split('|');
      const subcategoria=lista.length>1 || ejemplo.includes('|') ? sub : '';
      const fields={nombre:{stringValue:nombre},categoria:{stringValue:categoria},subcategoria:{stringValue:subcategoria},
        stock:{integerValue:12},tipoVenta:{stringValue:'unidad'},precio:{integerValue:1800+(n%10)*150}};
      const r=await fetch(ruta+'?documentId=demoVista'+String(++n).padStart(2,'0'),
        {method:'POST',redirect:'error',headers,body:JSON.stringify({fields})});
      if (!r.ok && r.status!==409) throw Error(categoria+' · '+r.status);
    }
  }
  console.log('Categorías listas en demo-brotes');
}
cargarRubros().catch(e=>{ console.error(e); process.exitCode=1; });
