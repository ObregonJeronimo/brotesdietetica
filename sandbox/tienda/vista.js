/* Vista alternativa del mismo index. Solo la carga firebase-config.sandbox.js.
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
  portada.innerHTML =
    '<div class="ancho"><h1>Elegí lo que<br>te hace bien.</h1>' +
    '<a href="#productos" class="ver-productos">Ver productos <i class="bi bi-arrow-right"></i></a></div>';
  tienda.after($('#nosotros'));
  tienda.insertAdjacentHTML('beforebegin','<nav class="atajos ancho" aria-label="Categorías destacadas"></nav>');
  $('.products-section .section-header').remove();
  $('.products-sidebar').insertAdjacentHTML('afterbegin','<h2>Categorías</h2>');
  $('.products-toolbar').insertAdjacentHTML('afterbegin','<h2>Nuestros productos</h2>');
  // Mantener el orden del muestrario al entrar. Los controles A-Z y precio
  // usan las mismas funciones y ordenan el catálogo completo.
  const ordenar = document.createElement('select');
  ordenar.className = 'orden';
  ordenar.setAttribute('aria-label','Ordenar productos');
  ordenar.innerHTML = '<option value="">Ordenar por</option><option value="precio-asc">Menor precio</option>' +
    '<option value="precio-desc">Mayor precio</option><option value="nombre-asc">Nombre A-Z</option><option value="nombre-desc">Nombre Z-A</option>';
  $('.products-toolbar').append(ordenar);
  function aplicarOrden() {
    const [criterio,dir] = ordenar.value.split('-');
    ordenAlfa = criterio === 'nombre' ? dir : null;
    ordenPrecio = criterio === 'precio' ? dir : null;
    paginaActual = 1;
    if (productos.length) aplicarFiltros();
  }
  ordenar.addEventListener('change',aplicarOrden);

  const destacadas = ['Frutos secos','Semillas','Harinas','Cereales','Infusiones','Legumbres'];
  const boton = nombre => [...filtros.querySelectorAll('.filter-btn')].find(b => b.textContent.trim() === nombre);
  function crearAtajos() {
    const grupo = $('.atajos');
    grupo.replaceChildren();
    destacadas.forEach((nombre,i) => {
      if (!boton(nombre) || grupo.children.length >= 5) return;
      const b = document.createElement('button');
      b.textContent = b.dataset.filtro = nombre;
      b.style.setProperty('--x', (i%3)*50+'%');
      b.style.setProperty('--y', i>=3 ? '100%' : '0%');
      grupo.append(b);
    });
  }
  new MutationObserver(crearAtajos).observe(filtros,{childList:true});
  crearAtajos();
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
    document.querySelectorAll('.atajos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtro === activo)));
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
      elegido?.click();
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
