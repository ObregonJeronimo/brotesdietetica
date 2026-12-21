/* La tienda y la vista previa usan la misma composición. Sin lecturas extra. */
const Portadas = (() => {
  const foto = '/tienda/portada.webp';
  const original = () => ({
    imagen:foto, movil:'', alt:'Bolsas de almendras, avena y granola de Brotes Dietética',
    decorativa:false, titulo:'Elegí lo que\nte hace bien.', subtitulo:'',
    boton:'Ver productos', destino:'Todos', activa:true, desde:'', hasta:'',
    x:50, y:50, mx:50, my:50
  });
  function hoy(fecha = new Date()) {
    // Día comercial de Córdoba, incluso en dispositivos configurados en otra zona.
    return new Date(+fecha - 3 * 3600000).toISOString().slice(0,10);
  }
  function estado(p, dia = hoy()) {
    if (!p.activa) return 'Oculta';
    if (p.desde && p.desde > dia) return 'Programada';
    if (p.hasta && p.hasta < dia) return 'Finalizada';
    return 'Activa';
  }
  function fotoValida(url) {
    if (url === foto) return true;
    try {
      const u = new URL(url);
      return (u.origin === 'https://firebasestorage.googleapis.com' ||
        (location.hostname === 'localhost' && /^http:\/\/(127\.0\.0\.1|localhost):9199$/.test(u.origin))) &&
        decodeURIComponent(u.pathname).includes('/o/site/portadas/');
    } catch { return false; }
  }
  function visibles(config, dia = hoy()) {
    const lista = Array.isArray(config?.lista) ? config.lista.filter(p =>
      p && estado(p,dia) === 'Activa' && fotoValida(p.imagen) && typeof p.titulo === 'string' && p.titulo.trim()
    ) : [];
    return lista.length ? lista : [original()];
  }
  function pintar(raiz, p, borrador = false, soloTexto = false) {
    const doc = raiz.ownerDocument;
    const crear = (tag, clase, texto) => {
      const el = doc.createElement(tag);
      el.className = clase;
      if (texto) el.textContent = texto;
      return el;
    };
    const bloque = crear('div','ancho');
    bloque.append(crear(soloTexto ? 'div' : 'h1','titulo-portada',p.titulo));
    if (p.subtitulo) bloque.append(crear('p','bajada-portada',p.subtitulo));
    const link = crear(soloTexto ? 'span' : 'a','ver-productos',p.boton || 'Ver productos');
    if (!soloTexto) {
      link.href = '#productos';
      link.dataset.filtro = p.destino || 'Todos';
    }
    link.append(crear('i','bi bi-arrow-right'));
    bloque.append(link);
    if (soloTexto) { raiz.replaceChildren(bloque); return; }
    const picture = crear('picture','foto-portada');
    const img = crear('img','');
    const movil = p.movil && (borrador || fotoValida(p.movil));
    // La foto específica del comercio tiene prioridad sobre la versión liviana de las tres bolsas.
    if (movil || p.imagen === foto) {
      const src = crear('source','');
      src.media = '(max-width:700px)';
      src.srcset = movil ? p.movil : '/tienda/portada-celular.webp';
      picture.append(src);
    }
    picture.classList.toggle('foto-original',p.imagen === foto);
    picture.classList.toggle('foto-movil',!!movil);
    const porcentaje = v => (Number.isFinite(v) ? Math.max(0,Math.min(100,v)) : 50) + '%';
    picture.style.setProperty('--foco', porcentaje(p.x)+' '+porcentaje(p.y));
    picture.style.setProperty('--foco-movil', movil ? porcentaje(p.mx)+' '+porcentaje(p.my) : 'var(--foco)');
    img.fetchPriority = 'high';
    img.decoding = 'async';
    const actualizarAlt = () => {
      img.alt = p.decorativa ? '' : (movil && picture.querySelector('source') && doc.defaultView.matchMedia('(max-width:700px)').matches && p.altMovil) || p.alt || '';
    };
    img.onload = actualizarAlt;
    actualizarAlt();
    img.onerror = () => {
      if (picture.parentElement !== raiz) return;
      if (picture.querySelector('source') && doc.defaultView.matchMedia('(max-width:700px)').matches) {
        picture.querySelector('source').remove();
        picture.classList.remove('foto-movil');
        picture.style.setProperty('--foco-movil','var(--foco)');
      } else if (p.imagen !== foto) pintar(raiz,original());
    };
    picture.append(img);
    img.src = p.imagen || foto;
    raiz.replaceChildren(picture,bloque);
  }

  let raiz, config, cancelar, firma;
  function actualizar() {
    if (!raiz) return;
    const lista = visibles(config);
    const auto = !!config?.automatica && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clave = JSON.stringify([auto,lista]);
    if (firma === clave) return;
    firma = clave;
    cancelar?.();
    const eventos = new AbortController();
    const opciones = {signal:eventos.signal};
    const lienzo = document.createElement('div');
    lienzo.className = 'escena-portada';
    raiz.replaceChildren(lienzo);
    raiz.setAttribute('aria-label','Portada');
    raiz.classList.toggle('varias-portadas',lista.length > 1);
    let indice = 0, timer, pausado = !auto, toque;
    cancelar = () => { clearInterval(timer); eventos.abort(); };
    pintar(lienzo,lista[0]);
    if (lista.length === 1) return;
    // La grilla reserva el alto del texto más largo incluso al cargar las fuentes.
    // Las copias para medir no generan encabezados, enlaces ni solicitudes de fotos.
    for (const p of lista) {
      const medida = document.createElement('div');
      medida.className = 'escena-portada';
      medida.setAttribute('aria-hidden','true');
      pintar(medida,p,false,true);
      raiz.append(medida);
    }
    const controles = document.createElement('div');
    controles.className = 'mandos-portada';
    function boton(nombre, icono, accion) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label',nombre);
      b.className = 'bi bi-' + icono;
      b.onclick = accion;
      controles.append(b);
      return b;
    }
    function reloj() {
      clearInterval(timer);
      if (!pausado && !document.hidden) timer = setInterval(()=>ir(indice+1,false),7000);
      if (pausa) {
        pausa.setAttribute('aria-label',pausado ? 'Reproducir portadas' : 'Pausar portadas');
        pausa.className = pausado ? 'bi bi-play-fill' : 'bi bi-pause-fill';
      }
      lienzo.setAttribute('aria-live',pausado ? 'polite' : 'off');
    }
    function ir(n,manual = true) {
      indice = (n+lista.length)%lista.length;
      if (manual) { pausado = true; reloj(); }
      pintar(lienzo,lista[indice]);
      contador.textContent = (indice+1)+' / '+lista.length;
    }
    const pausa = config?.automatica && boton('Pausar portadas','pause-fill',()=>{
      pausado = !pausado; reloj();
    });
    boton('Portada anterior','chevron-left',()=>ir(indice-1));
    const contador = document.createElement('span');
    contador.textContent = '1 / '+lista.length;
    controles.append(contador);
    boton('Portada siguiente','chevron-right',()=>ir(indice+1));
    raiz.append(controles);
    raiz.addEventListener('focusin',e=>{
      if (e.target !== pausa) { pausado = true; reloj(); }
    },opciones);
    raiz.addEventListener('touchstart',e=>{ toque = e.touches.length===1 ? e.touches[0] : null; },opciones);
    raiz.addEventListener('touchend',e=>{
      if (!toque) return;
      const dx = e.changedTouches[0].clientX-toque.clientX;
      const dy = e.changedTouches[0].clientY-toque.clientY;
      if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) ir(indice+(dx<0?1:-1));
      toque = null;
    },opciones);
    document.addEventListener('visibilitychange',reloj,opciones);
    reloj();
  }
  function iniciar(el) {
    raiz = el;
    actualizar();
    let dia = hoy();
    const revisar = () => {
      if (dia !== hoy()) { dia = hoy(); actualizar(); }
    };
    setInterval(revisar,60000);
    document.addEventListener('visibilitychange',revisar);
  }
  function recibir(datos) { config = datos; actualizar(); }
  return {original,hoy,estado,visibles,pintar,iniciar,recibir,fotoValida};
})();
