/* Editor de portadas. El borrador vive sólo mientras está abierto el diálogo. */
const EditorPortadas = (() => {
  const ref = () => db.collection('config').doc('siteContent');
  const base = Portadas.original();
  const $ = id => document.getElementById(id);
  const escape = s => esc(String(s ?? ''));
  const campos = ['titulo','subtitulo','boton','destino','alt','altMovil','decorativa','activa','desde','hasta','x','y','mx','my'];
  const dlg = document.createElement('dialog');
  dlg.id = 'portadasEditor';
  dlg.setAttribute('aria-labelledby','epTitulo');
  dlg.innerHTML = `
    <div class="ep-marco">
      <header><h2 id="epTitulo">Portadas de la tienda</h2>
        <button class="btn btn-secondary" id="epCerrar">Cancelar</button>
        <button class="btn btn-primary" id="epGuardar">Guardar portadas</button>
      </header>
      <div role="alert" id="epAviso" hidden></div>
      <div class="ep-panel">
        <div class="ep-lado">
          <div class="ep-linea"><strong>Orden de aparición</strong>
            <button class="btn btn-secondary" id="epAgregar">+ Agregar portada</button></div>
          <div id="epLista"></div>
          <label><input type="checkbox" id="epAuto"> Cambiar automáticamente cada 7 segundos</label>
          <small id="epEstado"></small>
          <button class="btn btn-secondary" id="epOriginal">Recuperar portada original</button>
        </div>
        <div class="ep-contenido">
          <div class="ep-linea"><strong>Vista previa</strong>
            <select aria-label="Tamaño de vista previa" class="form-input" id="epAncho">
              <option value="1366">Computadora</option><option value="820">Tablet</option><option value="390">Celular</option>
            </select></div>
          <div id="epMarco"><iframe title="Ejemplo de portada" tabindex="-1" id="epVista"></iframe></div>
          <div id="epFicha"></div>
        </div>
      </div>
    </div>`;
  document.body.append(dlg);
  const vista = $('epVista');
  let lista = [], indice = 0, version, cambio = false, ocupado = false, arrastre;
  const archivos = new Map();
  const actual = () => lista[indice];
  const aviso = mensaje => {
    $('epAviso').textContent = mensaje;
    $('epAviso').hidden = !mensaje;
  };
  function bloquear(valor) {
    ocupado = valor;
    dlg.querySelector('.ep-marco').inert = valor;
  }
  function liberar() {
    for (const url of archivos.keys()) URL.revokeObjectURL(url);
    archivos.clear();
    lista = [];
    $('epFicha').replaceChildren();
    $('epLista').replaceChildren();
    vista.removeAttribute('srcdoc');
  }
  function cerrar() {
    if (ocupado || (cambio && !confirm('¿Salir sin guardar los cambios en las portadas?'))) return;
    dlg.close();
    liberar();
  }
  dlg.oncancel = e => { e.preventDefault(); cerrar(); };
  $('epCerrar').onclick = cerrar;
  function resumen(config) {
    const n = config?.lista?.length || 1;
    $('epResumen').textContent = n === 1 ? '1 portada' : n+' portadas';
  }
  async function abrir() {
    if (ocupado || dlg.open) return;
    $('epAbrir').disabled = true;
    try {
      const doc = await ref().get({source:'server'});
      const config = doc.data()?.portadas;
      version = config?.revision || '';
      lista = config?.lista?.length ? config.lista.map(p=>({...p})) : [Portadas.original()];
      $('epAuto').checked = !!config?.automatica;
      $('epAncho').value = innerWidth <= 700 ? '390' : '1366';
      cambio = false;
      aviso('');
      dlg.showModal();
      // Sin Firebase ni scripts en la vista previa. Sólo carga los estilos de la tienda.
      vista.srcdoc = '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
        ['https://fonts.googleapis.com/css2?family=Montserrat:wght@300..700&display=swap',
        'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css',
        'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css',
        '/styles.min.css','/tienda/vista.css'].map(url=>'<link rel="stylesheet" href="'+url+'">').join('')+
        '<style>body{margin:0;overflow:hidden}</style></head><body><section id="inicio"><div class="escena-portada"></div></section></body></html>';
      seleccionar(0);
      dlg.querySelector('.ep-panel').scrollTop = 0;
    } catch {
      if (dlg.open) dlg.close();
      showAdminToast('No se pudieron cargar las portadas. Volvé a intentar.','error');
    } finally { $('epAbrir').disabled = false; }
  }
  function ajustar() {
    const inicio = vista.contentDocument?.getElementById('inicio');
    if (!inicio || !dlg.open) return;
    const ancho = Number($('epAncho').value);
    const escala = Math.min(1, $('epMarco').clientWidth/ancho);
    vista.style.width = ancho+'px';
    // Una altura virtual estable evita activar el diseño de celular apaisado.
    vista.style.height = '900px';
    vista.style.transform = 'scale('+escala+')';
    $('epMarco').style.height = Math.ceil(inicio.offsetHeight * escala)+'px';
  }
  function mostrar() {
    const el = vista.contentDocument?.querySelector('.escena-portada');
    if (!el || !actual()) return;
    const p = actual();
    el.parentElement.classList.toggle('varias-portadas', lista.filter(item=>Portadas.estado(item)==='Activa').length>1);
    ajustar();
    Portadas.pintar(el,p,true);
    ajustar();
  }
  vista.onload = () => {
    mostrar();
    vista.contentDocument?.fonts.ready.then(ajustar);
  };
  new ResizeObserver(ajustar).observe($('epMarco'));
  $('epAncho').onchange = mostrar;
  $('epAuto').onchange = () => { cambio = true; };

  function tarjetas() {
    const principal = lista.findIndex(p=>Portadas.estado(p)==='Activa');
    $('epEstado').textContent = principal < 0 ? 'Hoy se verá la portada original. No hay portadas activas.' :
      'Hoy se muestra primero la portada '+(principal+1)+'. Arrastrá las filas o usá las flechas para ordenarlas.';
    $('epLista').innerHTML = lista.map((p,i)=>`
      <div class="ep-item" draggable="true" data-i="${i}">
        <button class="ep-elegir" aria-pressed="${indice===i}">
          <img draggable="false" src="${escape(p.imagen)}" alt="">
          <span>${i+1}. ${escape(p.titulo || 'Sin título')}<small>${Portadas.estado(p)}${principal===i?' · Principal':''}</small></span>
        </button>
        <button aria-label="Subir portada ${i+1}" ${i?'':'disabled'}>↑</button>
        <button aria-label="Bajar portada ${i+1}" ${i===lista.length-1?'disabled':''}>↓</button>
      </div>`).join('');
    [...$('epLista').children].forEach((fila,i)=>{
      const [editar,subir,bajar] = fila.children;
      editar.onclick = () => seleccionar(i,true);
      subir.onclick = () => mover(i,i-1);
      bajar.onclick = () => mover(i,i+1);
      fila.ondragstart = e => { arrastre = i; e.dataTransfer.setData('text/plain',String(i)); };
      fila.ondragend = () => { arrastre = null; };
      fila.ondragover = e => e.preventDefault();
      fila.ondrop = e => {
        e.preventDefault();
        if (Number.isInteger(arrastre)) mover(arrastre,i);
        arrastre = null;
      };
    });
  }
  function mover(de,a) {
    if (de === a) return;
    lista.splice(a,0,lista.splice(de,1)[0]);
    cambio = true;
    seleccionar(a);
  }
  function agregar(p) {
    lista.push(p);
    cambio = true;
    seleccionar(lista.length-1,true);
  }
  $('epAgregar').onclick = () => agregar({...Portadas.original(),titulo:'',alt:'',activa:false});
  $('epOriginal').onclick = () => {
    const i = lista.findIndex(p=>p.imagen===base.imagen && p.titulo===base.titulo && !p.movil);
    if (i < 0) return agregar(Portadas.original());
    if (!confirm('¿Restablecer la portada de las tres bolsas con su texto original?')) return;
    lista[i] = Portadas.original();
    cambio = true;
    seleccionar(i,true);
  };
  function imagen(movil,p) {
    const clave = movil ? 'movil' : 'imagen';
    const eje = movil ? 'm' : '';
    const foco = (id,label) => `<label>${label}<input type="range" min="0" max="100" id="ep-${id}"></label>`;
    return `<div class="ep-foto">
      <strong>${movil?'Foto para celular (opcional)':'Foto principal'}</strong>
      <small>${movil?'900 × 400 px. Sin esta foto se adapta la principal.':'Recomendado 2160 × 720 px. Dejá espacio para el texto de la izquierda.'}</small>
      <input aria-label="${movil?'Foto para celular':'Foto principal'}" type="file" accept="image/jpeg,image/png,image/webp" id="epFile-${clave}">
      ${p[clave] && p[clave]!==base.imagen ? `
        <div class="ep-foco">${foco(eje+'x','Enfoque horizontal')}${foco(eje+'y','Enfoque vertical')}</div>
        <button class="btn btn-secondary" id="epQuitar-${clave}">${movil?'Usar la principal':'Usar las tres bolsas'}</button>` : ''}
    </div>`;
  }
  function seleccionar(i,desplazar=false) {
    indice = i;
    aviso('');
    tarjetas();
    const p = actual();
    const opciones = new Set(['Todos','Promociones',..._todasLasCategorias(),p.destino]);
    const texto = (id,label,max) => `<label>${label}<input class="form-input" id="ep-${id}" maxlength="${max}"></label>`;
    const caja = (id,label) => `<label><input type="checkbox" id="ep-${id}"> ${label}</label>`;
    $('epFicha').innerHTML = `
      <div class="ep-linea">${caja('activa','Mostrar en la tienda')}
        <button class="btn btn-secondary" id="epEliminar">Eliminar portada</button></div>
      <div class="ep-par">${imagen(false,p)}${imagen(true,p)}</div>
      ${caja('decorativa','Las fotos son decorativas')}
      <div id="epTextos">
        ${texto('alt','Texto alternativo (ALT)',180)}
        <small>Describí lo que se ve. Ejemplo: bolsas de avena y granola de Brotes.</small>
        ${p.movil?texto('altMovil','ALT de celular (si se deja vacío usa el principal)',180):''}
      </div>
      <label>Título<textarea rows="2" class="form-input" id="ep-titulo" maxlength="65"></textarea></label>
      ${texto('subtitulo','Subtítulo (opcional)',100)}
      <div class="ep-par">${texto('boton','Texto del botón',26)}
        <label>Al tocar el botón<select class="form-input" id="ep-destino">
          ${[...opciones].map(c=>'<option value="'+escape(c)+'">'+escape(c==='Todos'?'Todos los productos':c)+'</option>').join('')}
        </select></label></div>
      <div class="ep-par"><label>Desde<input type="date" class="form-input" id="ep-desde"></label>
        <label>Hasta inclusive<input type="date" class="form-input" id="ep-hasta"></label></div>
      <small>Fechas opcionales, en horario de Córdoba. Para programar una portada, activá «Mostrar en la tienda».</small>`;
    $('epTextos').hidden = !!p.decorativa;
    campos.forEach(c=>{
      const input = $('ep-'+c);
      if (!input) return;
      if (input.type==='checkbox') input.checked = !!p[c];
      else input.value = p[c] ?? '';
      input.oninput = () => {
        p[c] = input.type==='checkbox' ? input.checked : input.type==='range' ? input.valueAsNumber : input.value;
        $('epTextos').hidden = p.decorativa;
        cambio = true;
        aviso('');
        if (['activa','desde','hasta','titulo'].includes(c)) tarjetas();
        if (c==='mx' || c==='my') $('epAncho').value = '390';
        if ((c==='x'||c==='y') && p.movil && $('epAncho').value==='390') $('epAncho').value = '1366';
        mostrar();
      };
    });
    for (const c of ['imagen','movil']) {
      $('epFile-'+c).onchange = e => elegirFoto(e.target.files[0],c);
      const quitar = $('epQuitar-'+c);
      if (quitar) quitar.onclick = () => {
        p[c] = base[c];
        if (c==='movil') p.altMovil = '';
        else p.alt = base.alt;
        cambio = true;
        seleccionar(i);
      };
    }
    $('epEliminar').onclick = () => {
      if (!confirm('¿Quitar esta portada? El cambio se aplica al guardar.')) return;
      lista.splice(i,1);
      if (!lista.length) lista.push(Portadas.original());
      cambio = true;
      seleccionar(Math.min(i,lista.length-1));
    };
    mostrar();
    if (desplazar) dlg.querySelector('.ep-contenido').scrollIntoView({block:'start'});
  }
  async function elegirFoto(file,c) {
    if (!file || ocupado) return;
    bloquear(true);
    let url;
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('Elegí una foto JPG, PNG o WebP.');
      if (file.size > IMG_MAX_MB*1024*1024) throw Error('La foto debe pesar hasta '+IMG_MAX_MB+' MB.');
      const img = new Image();
      url = URL.createObjectURL(file);
      img.src = url;
      await img.decode();
      if (img.naturalWidth*img.naturalHeight > IMG_MAX_MPX*1e6) throw Error('La foto supera los '+IMG_MAX_MPX+' megapíxeles.');
      const movil = c === 'movil';
      const blob = await compressImage(file,movil ? 1080 : 2400,.86);
      if (!['image/webp','image/jpeg'].includes(blob.type) || blob.size >= 6*1024*1024)
        throw Error('No se pudo reducir la imagen. Probá con una más chica.');
      const temp = URL.createObjectURL(blob);
      archivos.set(temp,blob);
      if (c==='imagen' && actual().imagen===base.imagen && actual().alt===base.alt) actual().alt = '';
      if (c==='movil' && actual().movil) actual().altMovil = '';
      actual()[c] = temp;
      cambio = true;
      $('epAncho').value = movil ? '390' : '1366';
      seleccionar(indice);
      aviso('Foto lista · '+Math.ceil(blob.size/1024)+' KB. Revisá el recorte y el texto alternativo antes de guardar.');
    } catch (e) {
      $('epFile-'+c).value = '';
      aviso(e.name === 'EncodingError' ? 'No se pudo leer la foto.' : e.message);
    } finally {
      if (url) URL.revokeObjectURL(url);
      bloquear(false);
    }
  }
  function validar(p) {
    if (!p.titulo.trim()) return ['titulo','Escribí un título.'];
    if (!p.decorativa && !p.alt.trim()) return ['alt','Describí la foto o marcala como decorativa.'];
    if (!p.boton.trim()) return ['boton','Escribí el texto del botón.'];
    if (p.hasta && p.desde && p.hasta < p.desde) return ['hasta','La fecha final debe ser igual o posterior al inicio.'];
  }
  const fotos = items => new Set(items.flatMap(p=>[p.imagen,p.movil]).filter(Boolean));
  async function quitarAnterior(url) {
    // Storage local emite URLs que refFromURL no reconoce. Limitar ambas a
    // nuestro bucket y a los archivos con identificador único de este editor.
    try {
      const ruta = decodeURIComponent(new URL(url).pathname);
      const prefijo = '/v0/b/'+storage.ref().bucket+'/o/';
      const nombre = ruta.slice(prefijo.length);
      if (!ruta.startsWith(prefijo) || !/^site\/portadas\/[0-9a-f-]{36}\.(webp|jpg)$/.test(nombre)) return false;
      await storage.ref(nombre).delete();
      return true;
    } catch (e) { return e.code === 'storage/object-not-found'; }
  }
  async function guardar() {
    if (ocupado) return;
    for (const [i,p] of lista.entries()) {
      const problema = validar(p);
      if (problema) {
        seleccionar(i);
        aviso('Portada '+(i+1)+'. '+problema[1]);
        $('ep-'+problema[0]).focus();
        return;
      }
    }
    const porSubir = [...fotos(lista)].filter(url=>archivos.has(url));
    if (!hayEspacio(porSubir.reduce((n,url)=>n+archivos.get(url).size,0))) {
      aviso('No hay espacio para las fotos. Revisá el almacenamiento.');
      return;
    }
    bloquear(true);
    aviso('Guardando portadas…');
    const nuevas = new Map();
    const subidas = [];
    let escribiendo = false;
    try {
      for (const url of porSubir) {
        const blob = archivos.get(url);
        const ruta = 'site/portadas/'+crypto.randomUUID()+(blob.type==='image/webp'?'.webp':'.jpg');
        const archivo = storage.ref(ruta);
        // El primer ingreso puede preceder al permiso que aplica la función de Firebase.
        const usuario = auth.currentUser;
        try { await archivo.put(blob,{contentType:blob.type}); }
        catch (e) {
          if (e.code !== 'storage/unauthorized' || !usuario || auth.currentUser !== usuario) throw e;
          await usuario.getIdToken(true);
          if (auth.currentUser !== usuario) throw e;
          await archivo.put(blob,{contentType:blob.type});
        }
        subidas.push(archivo);
        const enlace = await archivo.getDownloadURL();
        if (!Portadas.fotoValida(enlace)) throw Error('No se pudo verificar la dirección de la imagen.');
        nuevas.set(url,enlace);
      }
      const config = {revision:crypto.randomUUID(),automatica:$('epAuto').checked,
        lista:lista.map(p=>({...p,titulo:p.titulo.trim(),subtitulo:p.subtitulo.trim(),boton:p.boton.trim(),
          imagen:nuevas.get(p.imagen)||p.imagen,movil:nuevas.get(p.movil)||p.movil}))};
      escribiendo = true;
      const anteriores = await db.runTransaction(async tx=>{
        const snap = await tx.get(ref());
        const anterior = snap.data()?.portadas;
        if ((anterior?.revision || '') !== version) {
          const error = Error('Otra persona guardó portadas. Cerrá y volvé a abrir para verlas.');
          error.code = 'conflicto';
          throw error;
        }
        tx.set(ref(),{portadas:config},{mergeFields:['portadas']});
        return anterior?.lista || [];
      });
      dlg.close();
      liberar();
      resumen(config);
      refreshEditorPreview();
      showAdminToast('Portadas guardadas','success');
      // Sólo fotos propias que ya no se usan, después de confirmar la nueva versión.
      const usadas = fotos(config.lista);
      for (const url of fotos(anteriores)) {
        if (usadas.has(url) || url===base.imagen || !Portadas.fotoValida(url)) continue;
        if (!await quitarAnterior(url))
          showAdminToast('Portadas guardadas. Quedó una foto anterior en almacenamiento.','info');
      }
    } catch (e) {
      // Ante un corte de conexión con resultado incierto nunca borrar una foto posiblemente publicada.
      if (!escribiendo || ['conflicto','permission-denied'].includes(e.code))
        await Promise.allSettled(subidas.map(f=>f.delete()));
      aviso(e.code === 'storage/unauthorized' ? 'No se pudo subir la foto. Volvé a iniciar sesión con tu cuenta del panel.' :
        e.code === 'conflicto' ? e.message : 'No se pudo confirmar el guardado. Revisá la conexión y volvé a intentar.');
    } finally { bloquear(false); }
  }
  $('epGuardar').onclick = guardar;
  $('epAbrir').onclick = abrir;
  return {resumen};
})();
