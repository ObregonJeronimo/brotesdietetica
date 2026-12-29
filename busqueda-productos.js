/* Búsqueda local compartida por el panel y la tienda. No hay palabras descartables.
   Cada pantalla define los campos que puede consultar y los productos habilitados. */
const BuscarProductos = (() => {
  const normalizar = s => String(s ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b([cs])\/\s*(?=[a-z])/g, (_, letra) => letra === 's' ? 'sin ' : 'con ')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const califica = x => x === 'sin' || x === 'con';
  const literal = new Set(['sin', 'con', 'no', 'de', 'del', 'la', 'el', 'en', 'y', 'o', 'a', 'al', 'x']);
  const salado = x => /^salad[oa]s?$/.test(x);
  let ultima;
  function consulta(q) {
    const crudo = String(q ?? '').trim().toLowerCase();
    if (ultima && ultima.crudo === crudo) return ultima;
    const texto = normalizar(crudo);
    const palabras = texto.split(' ');
    ultima = { crudo, texto, palabras, calificada: palabras.some(califica) };
    return ultima;
  }

  function coincide(pal, palabra) {
    if (literal.has(pal)) return palabra === pal;
    return palabra.startsWith(pal) || ((pal.length >= 4 || /^\d+$/.test(pal)) && palabra.includes(pal));
  }

  function evaluar(c, nombre, extra, aproximar) {
    const texto = (nombre + ' ' + extra).trim();
    if (!texto) return 0;
    if (nombre === c.texto) return 100;
    const palabras = texto.split(' ');
    // Los calificadores deben estar en el nombre. Una descripción puede recomendar
    // otra variedad, o una categoría agrupar productos con y sin el mismo ingrediente.
    const etiqueta = c.calificada ? nombre.split(' ') : [];
    let puntos = 70;
    for (let i = 0; i < c.palabras.length; i++) {
      const pal = c.palabras[i], sig = c.palabras[i + 1];
      if (califica(pal) && sig) {
        // Exigir la expresión junta evita unir "con miel" con "sin sal".
        const par = etiqueta.some((w, j) => w === pal && etiqueta[j + 1] &&
          (sig === 'sal' ? etiqueta[j + 1] === 'sal' : coincide(sig, etiqueta[j + 1])));
        if (!par) {
          // Única equivalencia pedida por el local. Nunca inferir "sin" por ausencia.
          if (pal !== 'con' || sig !== 'sal' || !etiqueta.some(salado) ||
              /\bsin sal\b/.test(nombre)) return 0;
          puntos -= 5;
        }
        i++;
      } else if (califica(pal)) {
        if (!etiqueta.includes(pal)) return 0;
      } else if (!palabras.includes(pal)) {
        if (palabras.some(w => coincide(pal, w))) {
          puntos -= pal === 'sal' && !palabras.some(salado) ? 25 : 2;
        }
        else if (!c.calificada && !literal.has(pal) && aproximar && aproximar(pal, texto)) puntos -= 8;
        else return 0;
      }
    }
    if (nombre.includes(c.texto)) puntos += 10;
    if (!c.calificada && c.palabras.some(pal => nombre.includes('sin ' + pal))) puntos -= 15;
    return Math.max(1, puntos);
  }

  function puntaje(p, q, opciones = {}) {
    const c = consulta(q);
    if (!c.crudo) return 1;
    const codigo = opciones.publico ? '' : String(p.codigo ?? '').toLowerCase();
    if (opciones.barras && String(p.codigoBarras ?? '') === c.crudo) return 120;
    if (codigo === c.crudo) return 110;
    const porCodigo = codigo.includes(c.crudo) ? 80 : 0;
    if (!c.texto) return porCodigo;
    const nombre = normalizar(p.nombreMostrado || p.nombre);
    const extra = normalizar(opciones.extra) + (c.palabras.length > 1 && codigo ? ' ' + codigo : '');
    let puntos = evaluar(c, nombre, extra, opciones.aproximar);
    // Nunca completar una expresión uniendo el final de un nombre con el otro.
    if (!opciones.publico && p.nombreMostrado && p.nombre && p.nombre !== p.nombreMostrado) {
      puntos = Math.max(puntos, evaluar(c, normalizar(p.nombre), extra));
    }
    return Math.max(puntos, porCodigo);
  }

  // Orden estable en empates. Calcular una vez por producto, antes de limitar la lista.
  function ordenar(lista, medir) {
    return lista.map(p => ({p, valor: medir(p)})).filter(x => x.valor > 0)
      .sort((a, b) => b.valor - a.valor).map(x => x.p);
  }
  return { puntaje, ordenar };
})();
