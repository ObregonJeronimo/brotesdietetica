/* Presentación y navegación de la tienda, compartidas con el emulador.
   El carrito, los precios, la paginación y los filtros siguen a cargo de app.js. */
(() => {
  const $ = s => document.querySelector(s);
  const tienda = $('#productos');
  const nav = $('#mainNavbar');
  const portada = $('#inicio');
  const buscador = $('#productSearch');
  const filtros = $('#categoryFilters');
  const grilla = $('#productsGrid');
  nav.classList.replace('fixed-top', 'sticky-top');
  nav.insertAdjacentHTML('beforebegin', '<div class="franja"><i class="bi bi-geo-alt-fill"></i> Retirá tu pedido en Rivera Indarte, Córdoba</div>');
  $('#navbarNav ul').innerHTML =
    '<li><a class="nav-link" href="#productos" data-filtro="Todos">Tienda <i class="bi bi-chevron-down"></i></a></li>' +
    '<li><a class="nav-link" href="#productos" data-filtro="Promociones">Promociones</a></li>' +
    '<li><a class="nav-link" href="#nosotros">Nosotros</a></li>' +
    '<li class="d-lg-none"><a class="nav-link" href="#ubicacion">Ubicación</a></li>' +
    '<li class="d-lg-none"><a class="nav-link" href="#contacto-footer">Contacto</a></li>';
  $('.navbar-toggler').setAttribute('aria-label','Menú');
  $('#loginNavBtn').innerHTML = '<i class="bi bi-person"></i> Mi cuenta';
  $('#cartCount').insertAdjacentHTML('beforebegin','<span class="nombre-carrito">Carrito</span>');
  buscador.type = 'search';
  buscador.placeholder = 'Buscar productos';
  buscador.setAttribute('aria-label',buscador.placeholder);
  $('#authNavBtn').before($('.search-products'));
  $('#authNavBtn').after($('#chatFloat'));
  $('#chatFloatBtn').setAttribute('aria-label','Consultas por WhatsApp');
  $('#chatFloatBtn i').className = 'bi bi-chat-dots';
  $('#chatFloatBox .chat-float-header button').setAttribute('aria-label','Cerrar consultas');
  const ayuda = $('.ayuda-compra');
  ayuda?.querySelector('button').addEventListener('click', () => { ayuda.hidden = true; });
  Portadas.iniciar(portada);
  const acceso = $('.whatsapp-fijo');
  acceso?.querySelector('button').addEventListener('click', () => {
    acceso.classList.add('compacto');
    acceso.querySelector('a').focus({preventScroll:true});
  });
  // En móvil, una sola pregunta visible aunque los dos accesos sigan disponibles.
  if (acceso && ayuda && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entrada]) => {
      acceso.classList.toggle('con-ayuda', entrada.isIntersecting);
    }).observe(ayuda);
  }
  tienda.after($('#nosotros'));
  tienda.insertAdjacentHTML('beforebegin','<nav class="atajos ancho" aria-label="Explorar categorías"></nav>');
  $('.products-section .section-header').remove();
  $('.products-sidebar').insertAdjacentHTML('afterbegin','<h2>Categorías</h2>');
  $('.products-toolbar').insertAdjacentHTML('afterbegin','<h2>Nuestros productos</h2>');
  // Mantener el orden del catálogo al entrar. Los controles A-Z y precio
  // usan las mismas funciones y ordenan el catálogo completo.
  const ordenar = document.createElement('select');
  ordenar.className = 'orden';
  ordenar.setAttribute('aria-label','Ordenar productos');
  for (const valor of ['','precio-asc','precio-desc','nombre-asc','nombre-desc']) ordenar.add(new Option('',valor));
  const pantallaChica = matchMedia('(max-width:700px)');
  function rotulosOrden() {
    const textos = pantallaChica.matches
      ? ['Ordenar','Precio ↑','Precio ↓','A a Z','Z a A']
      : ['Ordenar por','Menor precio','Mayor precio','Nombre A-Z','Nombre Z-A'];
    textos.forEach((texto,i) => { ordenar.options[i].textContent = texto; });
  }
  rotulosOrden();
  pantallaChica.addEventListener('change',rotulosOrden);
  $('.products-toolbar').append(ordenar);
  function aplicarOrden() {
    const [criterio,dir] = ordenar.value.split('-');
    ordenAlfa = criterio === 'nombre' ? dir : null;
    ordenPrecio = criterio === 'precio' ? dir : null;
    paginaActual = 1;
    if (productos.length) aplicarFiltros();
  }
  ordenar.addEventListener('change',aplicarOrden);

  // La lista procede de los filtros que arma la tienda. Las fotos solo definen
  // el orden de las primeras tarjetas y el recorte correspondiente a cada rubro.
  const tira = $('.atajos');
  tira.innerHTML = '<button class="todas" aria-haspopup="dialog"><i class="bi bi-grid"></i>' +
    '<span>Ver todas<small></small></span></button>' +
    '<button class="flecha anterior" aria-label="Categorías anteriores"><i class="bi bi-chevron-left"></i></button>' +
    '<div class="carril"></div>' +
    '<button class="flecha siguiente" aria-label="Categorías siguientes"><i class="bi bi-chevron-right"></i></button>';
  const carril = $('.carril');
  const dialogo = document.createElement('dialog');
  dialogo.className = 'guia';
  dialogo.setAttribute('aria-labelledby','guiaTitulo');
  dialogo.innerHTML = '<div class="guia-cab"><h2 id="guiaTitulo">Todas las categorías</h2>' +
    '<button class="cerrar" aria-label="Cerrar categorías"><i class="bi bi-x-lg"></i></button></div>' +
    '<label class="guia-buscar"><i class="bi bi-search"></i><input type="search" ' +
    'aria-label="Buscar categoría o subcategoría" placeholder="Ej. semillas o chía"></label>' +
    '<div class="guia-lista"></div><p class="guia-vacia" hidden>No hay coincidencias. Probá con otro nombre.</p>';
  document.body.append(dialogo);
  const consulta = $('.guia-buscar input'), directorio = $('.guia-lista');
  const todos = $('.todas');
  const anterior = $('.anterior'), siguiente = $('.siguiente');
  const boton = nombre => [...filtros.querySelectorAll('.filter-btn')].find(b => b.textContent.trim() === nombre);
  const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const fotos = ['Frutos secos','Semillas','Harinas y féculas','Cereales y copos','Infusiones y hierbas',
    'Legumbres y cereales','Aceites','Bazar y decoración','Conservas y dulces','Cremas corporales',
    'Endulzantes','Esencias y saborizantes','Especias y condimentos','Frescos','Frutas secas y desecadas',
    'Galletas y snacks','General','Golosinas','Higiene personal','Lácteos y bebidas vegetales','Mascotas',
    'Medicinas naturales','Panificados','Panificados sin TACC','Pastas y fideos','Repostería','Suplementos',
    'Untables','Viandas y comidas listas'];
  const imagenes = fotos.map(normalizar);
  const alias = {harinas:2,cereales:3,infusiones:4,legumbres:5,snacks:15};
  let categorias = [];
  function tarjeta(cat,sub) {
    const b = document.createElement('button');
    b.className = 'rubro';
    b.dataset.filtro = cat.nombre;
    if (sub) b.dataset.sub = sub;
    const titulo = document.createElement('span');
    titulo.textContent = sub || cat.etiqueta;
    if (sub) {
      const padre = document.createElement('small');
      padre.textContent = cat.etiqueta;
      titulo.append(padre);
    }
    b.append(titulo);
    const otra = cat.foto >= 6;
    const i = otra ? cat.foto - 6 : cat.foto;
    const columnas = otra ? 6 : 3;
    if (otra) b.classList.add('mas-fotos');
    b.style.setProperty('--x', (i%columnas)*100/(columnas-1)+'%');
    b.style.setProperty('--y', Math.floor(i/columnas)*100/(otra?3:1)+'%');
    if (cat.etiqueta.length > 17) b.classList.add('largo');
    b.setAttribute('aria-pressed',String(cat.btn.classList.contains('active') && !sub));
    return b;
  }
  function listar() {
    const q = normalizar(consulta.value);
    directorio.replaceChildren();
    for (const cat of categorias) {
      if (normalizar(cat.nombre).includes(q)) directorio.append(tarjeta(cat));
      if (q) cat.subs.filter(s => normalizar(s).includes(q)).forEach(s => directorio.append(tarjeta(cat,s)));
    }
    $('.guia-vacia').hidden = !!directorio.childElementCount;
    directorio.scrollTop = 0;
  }
  function verTodas() {
    consulta.value = '';
    listar();
    dialogo.showModal();
    if (matchMedia('(min-width: 992px)').matches) consulta.focus();
  }
  todos.onclick = verTodas;
  $('.guia .cerrar').onclick = () => dialogo.close();
  dialogo.onclick = e => {
    const r=dialogo.getBoundingClientRect();
    if (e.target===dialogo && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialogo.close();
  };
  consulta.addEventListener('input',listar);
  consulta.addEventListener('keydown',e => {
    if (e.key === 'Enter' && directorio.childElementCount===1) directorio.firstElementChild.click();
  });
  function flechas() {
    anterior.disabled = carril.scrollLeft < 2;
    siguiente.disabled = carril.scrollLeft + carril.clientWidth >= carril.scrollWidth - 2;
  }
  function avanzar(sentido) {
    const paso = carril.children[1]?.offsetLeft - carril.firstElementChild?.offsetLeft;
    if (paso) carril.scrollBy({left:sentido * paso * Math.max(1, Math.round(carril.clientWidth/paso))});
  }
  anterior.onclick = () => avanzar(-1);
  siguiente.onclick = () => avanzar(1);
  carril.addEventListener('scroll',flechas,{passive:true});
  new ResizeObserver(flechas).observe(carril);
  function crearAtajos() {
    categorias = [...filtros.querySelectorAll('.filter-group')].map(g => {
      const btn = g.querySelector('.filter-btn'), nombre = btn.textContent.trim();
      const clave = normalizar(nombre);
      const foto = alias[clave] ?? imagenes.indexOf(clave);
      const subs = [...g.querySelectorAll('.sub-btn')].slice(1).map(b => b.textContent.trim());
      return {btn,nombre,subs,etiqueta:fotos[imagenes.indexOf(clave)] || nombre, foto:foto<0?29:foto};
    });
    tira.hidden = !categorias.length;
    todos.querySelector('small').textContent = categorias.length + ' categorías';
    carril.replaceChildren();
    const prioridad = c => c.foto < 6 ? c.foto : 6;
    categorias.slice().sort((a,b)=>prioridad(a)-prioridad(b)).forEach(c=>carril.append(tarjeta(c)));
    flechas();
  }
  function alCargarCatalogo() {
    crearAtajos();
    // Al recargar, el carrito guardado se dibuja antes de conocer el stock.
    // Recalcular los controles con el catálogo listo, aunque el precio no cambie.
    if (typeof productos !== 'undefined' && productos.length && carrito.length) renderCartItems();
  }
  new MutationObserver(alCargarCatalogo).observe(filtros,{childList:true});
  alCargarCatalogo();
  function actualizarTarjetas() {
    const porId = new Map(productos.map(p => [p.id,p]));
    grilla.querySelectorAll('.product-card').forEach(card => {
      const p = porId.get(card.dataset.id);
      if (!p || !p.gramaje || p.tipoVenta === 'peso' || card.querySelector('.gramaje-btns,.medida')) return;
      const medida = document.createElement('span');
      medida.className = 'medida';
      medida.textContent = p.gramaje;
      card.querySelector('.product-name').after(medida);
    });
    const activo = filtros.querySelector('.filter-btn.active')?.textContent.trim();
    const actual = categorias.find(c => c.nombre===activo);
    $('.products-toolbar h2').textContent = actual ? actual.etiqueta : 'Nuestros productos';
    carril.querySelectorAll('.rubro').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtro === activo)));
  }
  new MutationObserver(actualizarTarjetas).observe(grilla,{childList:true});
  function prepararOrden() {
    aplicarOrden();
    actualizarTarjetas();
  }
  if (document.readyState === 'loading' || typeof aplicarFiltros !== 'function') document.addEventListener('DOMContentLoaded', prepararOrden);
  else prepararOrden();
  function verCatalogo() { tienda.scrollIntoView({block:'start'}); }
  buscador.addEventListener('input',verCatalogo);
  buscador.addEventListener('keydown',e => {
    if (e.key === 'Enter') { buscador.blur(); verCatalogo(); }
  });
  // El sandbox usa <base href="/">. Los enlaces de sección se resuelven aquí
  // para que nunca saquen al visitante de esta página.
  document.addEventListener('click',e => {
    const link = e.target.closest('[data-filtro],a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    if (link.dataset.filtro) {
      buscador.value = '';
      onSearchInput('');
      const elegido = boton(link.dataset.filtro);
      if (dialogo.open) dialogo.close();
      elegido?.click();
      if (elegido) {
        const fila = elegido.parentElement.querySelector('.sub-filters-row.show');
        if (fila) {
          const sub = [...fila.children].find(b=>b.textContent.trim()===link.dataset.sub);
          if (sub) sub.click();
          if (fila.scrollWidth > fila.clientWidth) {
            fila.scrollLeft = sub ? sub.getBoundingClientRect().left - fila.getBoundingClientRect().left +
              fila.scrollLeft - (fila.clientWidth - sub.clientWidth) / 2 : 0;
          }
        }
      }
      if (elegido && filtros.parentElement.scrollHeight > filtros.parentElement.clientHeight) {
        const barra = filtros.parentElement;
        barra.scrollTop += elegido.getBoundingClientRect().top - barra.getBoundingClientRect().top - 55;
      }
      if (elegido && filtros.scrollWidth > filtros.clientWidth) {
        const offset = elegido.getBoundingClientRect().left - filtros.getBoundingClientRect().left;
        filtros.scrollLeft += offset - (filtros.clientWidth - elegido.clientWidth) / 2;
      }
      verCatalogo();
    } else {
      const destino = link.hash && document.getElementById(link.hash.slice(1));
      if (destino === portada) window.scrollTo({top:0});
      else if (destino) destino.scrollIntoView({block:'start'});
    }
    if (link.closest('#navbarNav')) bootstrap.Collapse.getInstance($('#navbarNav'))?.hide();
  });
})();
