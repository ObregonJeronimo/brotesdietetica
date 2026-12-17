/* Perfiles de trabajo. El directorio contiene nombres y referencias, nunca
   importes. Las reglas de Firestore controlan cada lectura de remuneraciones. */
const Personal = (() => {
  const TITULAR = 'thiagowendler53@gmail.com';
  const el = id => document.getElementById(id);
  const directorio = () => db.collection('personal').doc('directorio');
  const permisos = () => db.collection('permisosPersonal');
  const tarifas = () => db.collection('tarifasPersonal');
  const mail = u => String(u && u.email || '').toLowerCase();
  const dinero = centavos => '$' + (centavos / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 });
  const seguro = v => esc(String(v));
  const perfiles = snap => snap.exists ? snap.data().perfiles : {};
  const ordenados = ps => Object.entries(ps).sort(([,a],[,b]) => a.nombre.localeCompare(b.nombre, 'es'));
  let sesion = null, dejar = null, ficha = 0, informe = 0;
  const vigente = u => !!u && u === sesion && auth.currentUser === u;
  const mensaje = (e, normal) => e.code === 'permission-denied' ? 'Tu cuenta no tiene permiso.' : normal;

  // La tienda comparte la sesión y otra pestaña puede cambiar de usuario.
  function limpiar() {
    sesion = null;
    ficha++; informe++;
    el('personalMenu').style.display = 'none';
    el('personalBody').replaceChildren();
    el('personalStats').replaceChildren();
    if (el('sec-perfiles').classList.contains('active')) switchSection('inicio');
  }

  function iniciar() {
    auth.onAuthStateChanged(u => {
      if (dejar) { dejar(); dejar = null; }
      limpiar();
      if (!u || !u.emailVerified || !mail(u)) return;
      const permitir = ok => {
        if (auth.currentUser !== u) return;
        if (!ok) { limpiar(); return; }
        sesion = u;
        el('personalMenu').style.display = '';
        if (el('sec-stats').classList.contains('active') && _statsMes) estadisticas(_statsMes);
      };
      // Una autorización recibida desde caché no habilita la vista privada.
      dejar = permisos().doc(mail(u)).onSnapshot({ includeMetadataChanges: true }, s => {
        if (!s.metadata.fromCache && !s.metadata.hasPendingWrites) permitir(mail(u) === TITULAR || s.exists);
      }, () => permitir(false));
    });
  }

  function leerCentavos(texto) {
    const t = String(texto).trim();
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(t)) return 0;
    const [entero, dec = ''] = t.split(',');
    const n = Number(entero.replace(/\./g, '')) * 100 + Number(dec.padEnd(2, '0'));
    return n > 0 && n <= 9999999999 ? n : 0;
  }

  function prepararImporte(campo, ayuda) {
    const ejemplo = 'Usá coma para los centavos. Ejemplo: 3.500,23.';
    const invalido = 'Ingresá un importe mayor a cero. Ejemplo: 3.500,23.';
    let anterior = '', inicio = 0, fin = 0;
    function mostrar(error) {
      const n = leerCentavos(campo.value);
      campo.setCustomValidity(error);
      campo.setAttribute('aria-invalid', error ? 'true' : 'false');
      ayuda.textContent = error || (n ? dinero(n) + ' por hora. Los minutos también cuentan.' : ejemplo);
    }
    function cargarValor(texto) {
      campo.value = anterior = texto;
      mostrar('');
    }
    campo.onbeforeinput = () => {
      inicio = campo.selectionStart;
      fin = campo.selectionEnd;
    };
    campo.oninput = e => {
      const texto = campo.value.trim();
      // Validar el intento entero. Un maxlength podría cortar un pegado y cambiar el pago.
      const enBloque = e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' ||
        (e.data && e.data.length > 1);
      let error = '';
      if (/,\d{3}/.test(texto)) error = 'Usá hasta dos decimales.';
      else if (texto.split(',')[0].replace(/\./g, '').length > 8) error = 'El máximo es $99.999.999,99 por hora.';
      else if (texto && (enBloque ? !leerCentavos(texto) : !/^\d+(?:\.\d{0,3}){0,2}(?:,\d{0,2})?$/.test(texto)))
        error = invalido;
      if (error) {
        campo.value = anterior;
        campo.setSelectionRange(inicio, fin);
        mostrar('No se aceptó el cambio. ' + error + ' Volvé a ingresar el importe.');
        return;
      }
      // Conservar el punto al editar: 3500.23 nunca debe convertirse en 350023.
      campo.value = anterior = texto;
      const incompleto = /^\d{1,3}(?:\.\d{3})?\.\d{0,2}$/.test(texto) || texto.endsWith(',');
      if (!texto || incompleto || leerCentavos(texto)) mostrar('');
      else mostrar(texto.includes('.') ? ejemplo : invalido);
    };
    campo.onblur = () => {
      if (campo.validity.customError || !campo.value) return;
      const n = leerCentavos(campo.value);
      if (n) cargarValor(dinero(n).slice(1));
      else mostrar(campo.value.endsWith(',') ? 'Completá los centavos o borrá la coma.' : ejemplo);
    };
    cargarValor('');
    return cargarValor;
  }

  async function valor(id, perfilId) {
    const s = await tarifas().doc(id).get({ source: 'server' });
    const d = s.exists && s.data();
    if (!d || d.perfilId !== perfilId || !Number.isSafeInteger(d.centavos) || d.centavos <= 0)
      throw Error('Tarifa incompleta');
    return d.centavos;
  }

  async function cargar() {
    const u = sesion;
    if (!vigente(u)) return;
    const body = el('personalBody'), pedido = ++ficha;
    const actual = () => pedido === ficha && vigente(u);
    body.textContent = 'Cargando perfiles…';
    try {
      const ps = perfiles(await directorio().get({ source: 'server' }));
      const lista = ordenados(ps);
      const precios = new Map(await Promise.all(lista.map(async ([id,p]) => [id, await valor(p.tarifaId, id)])));
      if (!actual()) return;
      body.innerHTML =
        '<div class="per-grid"><form class="card per-card" id="perAlta" autocomplete="off">' +
          '<h3 id="perTitulo">Nuevo perfil</h3>' +
          '<label for="perNombre">Nombre</label><input class="form-input" required maxlength="60" id="perNombre" placeholder="Ej. Ana Gómez">' +
          '<label for="perImporte">Pago por hora ($)</label><input class="form-input" type="text" inputmode="decimal" required id="perImporte" aria-describedby="perAyuda" placeholder="Ej. 3.500,23">' +
          '<p id="perAyuda" aria-live="polite"></p>' +
          '<p>El valor se toma al abrir la caja. Si lo cambiás, se aplica desde la próxima apertura.</p>' +
          '<div class="per-linea"><button class="btn btn-primary" id="perGuardar">Crear perfil</button>' +
          '<button type="button" class="btn btn-secondary" id="perCancelar" hidden>Cancelar</button></div></form>' +
        '<div class="card per-card"><h3>Equipo</h3>' +
          '<p>Al abrir cada caja se elige un nombre. Al cerrarla se suman las horas en Estadísticas. Si alguien atiende las dos a la vez, ese tiempo cuenta una sola vez.</p>' +
          (lista.length ? lista.map(([id,p], j) =>
            '<div class="per-fila"><div><strong>' + seguro(p.nombre) + '</strong>' + (p.activo ? '' : ' · Inactivo') +
            '<p>' + dinero(precios.get(id)) + ' por hora</p></div><div class="per-linea">' +
            '<button class="btn btn-secondary" data-editar="' + j + '">Editar</button>' +
            '<button class="btn btn-secondary" data-estado="' + j + '">' + (p.activo ? 'Desactivar' : 'Activar') + '</button></div></div>'
          ).join('') : '<p>Creá el primer perfil para empezar a registrar horas en las dos cajas.</p>') +
        '</div></div><div id="perPermisos"></div>';
      const form = el('perAlta'), guardar = el('perGuardar');
      const cargarImporte = prepararImporte(el('perImporte'), el('perAyuda'));
      let editado = null, ocupado = false;
      const editar = id => {
        editado = id;
        el('perTitulo').textContent = id ? 'Editar perfil' : 'Nuevo perfil';
        el('perNombre').value = id ? ps[id].nombre : '';
        cargarImporte(id ? dinero(precios.get(id)).slice(1) : '');
        guardar.textContent = id ? 'Guardar cambios' : 'Crear perfil';
        el('perCancelar').hidden = !id;
        el('perNombre').focus();
      };
      el('perCancelar').onclick = () => editar(null);
      async function grabar(id, nombre, centavos, activo) {
        if (!actual() || ocupado) return;
        ocupado = true; guardar.disabled = true;
        const clave = id || tarifas().doc().id;
        const nueva = !id || precios.get(id) !== centavos;
        const tarifa = nueva ? tarifas().doc() : tarifas().doc(ps[id].tarifaId);
        try {
          await db.runTransaction(async tx => {
            const todos = perfiles(await tx.get(directorio()));
            if (!actual()) throw Error('Volvé a abrir Perfiles.');
            const anterior = todos[clave];
            if (id && (!anterior || ['nombre','activo','tarifaId'].some(c => anterior[c] !== ps[id][c])))
              throw Error('El perfil cambió. Volvé a abrir Perfiles.');
            if (Object.keys(todos).some(k => k !== clave && todos[k].nombre.localeCompare(nombre, 'es', { sensitivity: 'base' }) === 0))
              throw Error('Ya hay alguien con ese nombre. Agregá el apellido.');
            todos[clave] = { nombre, activo, tarifaId: tarifa.id };
            if (!Object.values(todos).some(p => p.activo)) throw Error('Dejá al menos un perfil activo para abrir caja.');
            if (nueva) tx.set(tarifa, { perfilId: clave, centavos });
            tx.set(directorio(), { perfiles: todos });
          });
          if (actual()) { showAdminToast('Perfil guardado', 'success'); await cargar(); }
        } catch (e) {
          if (actual()) showAdminToast(e.code ? mensaje(e, 'No se pudo guardar el perfil.') : e.message, 'error');
        } finally { ocupado = false; guardar.disabled = false; }
      }
      form.onsubmit = e => {
        e.preventDefault();
        const nombre = el('perNombre').value.trim().replace(/\s+/g, ' ');
        const centavos = leerCentavos(el('perImporte').value);
        if (!nombre || !centavos) return showAdminToast('Completá el nombre y un pago mayor a cero. Ejemplo: 3.500,23', 'error');
        grabar(editado, nombre, centavos, editado ? ps[editado].activo : true);
      };
      body.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => editar(lista[b.dataset.editar][0]));
      body.querySelectorAll('[data-estado]').forEach(b => b.onclick = async () => {
        const [id,p] = lista[b.dataset.estado];
        if (p.activo && !await pedirConfirmacion('Dejará de aparecer al abrir caja. Se conservan las horas anteriores.',
          { titulo: 'Desactivar a ' + p.nombre, aceptar: 'Desactivar' })) return;
        await grabar(id, p.nombre, precios.get(id), !p.activo);
      });
      if (mail(u) === TITULAR) await accesos(actual);
    } catch (e) {
      if (actual()) body.textContent = mensaje(e, 'No se pudieron cargar los perfiles. Volvé a entrar a esta sección.');
    }
  }

  async function accesos(actual) {
    const panel = el('perPermisos');
    try {
      const [admins, autorizados] = await Promise.all(['admins', 'permisosPersonal'].map(c => db.collection(c).get({ source:'server' })));
      if (!actual()) return;
      const con = autorizados.docs.map(d => d.id).sort();
      const sin = admins.docs.map(d => d.id).filter(m => m !== TITULAR && !con.includes(m)).sort();
      panel.innerHTML = '<div class="card per-card"><h3>Acceso a perfiles y sueldos</h3>' +
        '<p>Solo vos podés dar o quitar este permiso. Elegí una cuenta personal de Google con acceso al panel. Si falta, agregala en Configuración. No uses la cuenta compartida de la caja.</p>' +
        '<div class="per-linea"><select aria-label="Cuenta del encargado" class="form-input" id="perMail"><option value="">Elegir cuenta</option>' +
        sin.map(m => '<option>' + seguro(m) + '</option>').join('') +
        '</select><button id="perDar" class="btn btn-secondary">Habilitar encargado</button></div>' +
        con.map((m,j) => '<div class="per-fila"><strong>' + seguro(m) + '</strong><button class="btn btn-secondary" data-quitar="' + j + '">Quitar permiso</button></div>').join('') + '</div>';
      async function cambiar(cuenta, dar) {
        if (!cuenta) return showAdminToast('Elegí una cuenta.', 'error');
        const aceptar = dar ? 'Habilitar' : 'Quitar permiso';
        const pregunta = dar ? 'Podrá ver los sueldos y cambiar los perfiles y pagos por hora.' : 'Perderá el acceso a perfiles y sueldos. Mantendrá su acceso al resto del panel.';
        if (!await pedirConfirmacion(cuenta + '\n' + pregunta, { titulo: aceptar, aceptar, focoEnNo: true }) || !actual()) return;
        try {
          if (dar) await permisos().doc(cuenta).set({ desde: firebase.firestore.FieldValue.serverTimestamp() });
          else await permisos().doc(cuenta).delete();
          if (actual()) await accesos(actual);
        } catch (e) { if (actual()) showAdminToast('No se pudo cambiar el permiso.', 'error'); }
      }
      el('perDar').onclick = () => cambiar(el('perMail').value, true);
      panel.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => cambiar(con[b.dataset.quitar], false));
    } catch (e) { if (actual()) panel.textContent = 'No se pudieron leer los permisos.'; }
  }

  // Apertura de cualquiera de las dos cajas. Se vuelve a validar dentro de la
  // transacción por si otro equipo cambió el perfil mientras estaba el diálogo.
  async function preparar(C) {
    const select = _cel(C, 'cajaPerfil'), zona = _cel(C, 'cajaPersona');
    select.replaceChildren(new Option('Elegí tu nombre', ''));
    const ps = perfiles(await directorio().get({ source: 'server' }));
    const activos = ordenados(ps).filter(([,p]) => p.activo);
    for (const [id,p] of activos) select.add(new Option(p.nombre, id));
    zona.hidden = !activos.length;
  }

  async function turno(tx, C) {
    const s = await tx.get(directorio());
    if (!s.exists) return {};
    const select = _cel(C, 'cajaPerfil'), perfilId = select.value;
    const p = perfiles(s)[perfilId];
    if (!perfilId || !p || !p.activo || p.nombre !== select.selectedOptions[0].text)
      throw Error('Elegí quién abre la caja. Si cambió la lista, volvé a abrir la ventana.');
    return { perfilId, perfilNombre: p.nombre, tarifaId: p.tarifaId };
  }

  function limites(mes) {
    const [anio, m] = mes.split('-').map(Number);
    // Mes comercial de Córdoba, incluso si se consulta desde otro huso.
    return [Date.UTC(anio, m - 1, 1, 3), Date.UTC(anio, m, 1, 3)];
  }
  const ms = t => t == null ? NaN : Math.floor(t.toMillis ? t.toMillis() : +t);
  const hora = t => new Date(t).toLocaleString('es-AR', { timeZone: 'America/Argentina/Cordoba',
    day: '2-digit', month: '2-digit', hour: '2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' });
  function duracion(t) {
    const s = Math.floor(t / 1000);
    const hms = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2,'0')).join(':');
    return t % 1000 ? hms + ',' + String(t % 1000).padStart(3, '0') : hms;
  }

  // Ordenar antes de recortar al mes. En una superposición se mantiene la tarifa
  // de la primera caja hasta que cierre. La segunda suma sólo la parte restante.
  function liquidar(cajas, mes, valores) {
    const [desde, hasta] = limites(mes);
    const equipos = new Map(), abiertas = [];
    const turnos = cajas.filter(c => c.perfilId).sort((a,b) => ms(a.abiertoEn) - ms(b.abiertoEn));
    for (const c of turnos) {
      const inicio = ms(c.abiertoEn);
      if (!Number.isFinite(inicio)) throw Error('Apertura incompleta');
      if (inicio >= hasta) continue;
      if (c.estado === 'abierta') { abiertas.push(c); continue; }
      const fin = ms(c.cerradoEn);
      if (c.estado !== 'cerrada' || !Number.isFinite(fin) || fin < inicio) throw Error('Cierre incompleto');
      if (fin <= desde) continue;
      const tarifa = valores.get(c.tarifaId);
      if (!tarifa || tarifa.perfilId !== c.perfilId || !Number.isSafeInteger(tarifa.centavos) || tarifa.centavos <= 0)
        throw Error('Falta una tarifa');
      const e = equipos.get(c.perfilId) || { nombre: c.perfilNombre, fin: desde, tiempo: 0, acumulado: 0n, turnos: [] };
      const a = Math.max(desde, inicio), b = Math.min(hasta, fin);
      const tiempo = Math.max(0, b - Math.max(a, e.fin));
      e.nombre = c.perfilNombre;
      e.tiempo += tiempo;
      e.fin = Math.max(e.fin, b);
      e.acumulado += BigInt(tiempo) * BigInt(tarifa.centavos);
      e.turnos.push({ c, inicio, fin, tiempo, solapa: tiempo < b - a, valor: tarifa.centavos });
      equipos.set(c.perfilId, e);
    }
    // Redondear una vez por persona y mes. Los renglones se suman sin perder centavos.
    const empleados = Array.from(equipos.values()).sort((a,b) => a.nombre.localeCompare(b.nombre,'es'));
    let total = 0;
    for (const e of empleados) {
      e.importe = Number((e.acumulado + 1800000n) / 3600000n);
      total += e.importe;
    }
    return { empleados, abiertas, total };
  }

  async function cajasDelMes(col, desde, hasta) {
    // Hay una sola apertura simultánea por caja. La anterior al mes puede
    // cruzar la medianoche del día 1. No descargar todo el historial.
    const base = db.collection(col), op = { source: 'server' };
    const [antes, dentro] = await Promise.all([
      base.where('abiertoEn', '<', desde).orderBy('abiertoEn','desc').limit(1).get(op),
      base.where('abiertoEn', '>=', desde).where('abiertoEn', '<', hasta).get(op)
    ]);
    return antes.docs.concat(dentro.docs).map(d => ({ ...d.data(), local: col === 'cajas' ? 'Local' : 'Viandas' }))
      .filter(c => c.perfilId && (c.estado !== 'cerrada' || !c.cerradoEn || ms(c.cerradoEn) > +desde));
  }

  function resultado(r) {
    const caja = c => c.local + ' #' + seguro(c.numero);
    return '<div class="card per-card"><div class="per-linea"><h3>Sueldos del mes</h3>' +
      '<strong class="per-total">' + dinero(r.total) + '</strong></div>' +
      '<p>Solo turnos cerrados. Horas, minutos y segundos de las dos cajas, sin duplicar el tiempo compartido. Los importes son estimados y no generan egresos.</p>' +
      r.abiertas.map(c => '<p><strong>En curso · ' + seguro(c.perfilNombre) + '</strong> · ' + caja(c) + ' desde ' + hora(ms(c.abiertoEn)) + '. Se suma al cerrar.</p>').join('') +
      (r.empleados.length ? r.empleados.map(e =>
        '<details><summary><strong>' + seguro(e.nombre) + '</strong> · ' + duracion(e.tiempo) + ' · <strong>' + dinero(e.importe) + '</strong></summary>' +
        e.turnos.map(t => '<div class="per-fila"><div>' + caja(t.c) + ' · ' + hora(t.inicio) + ' a ' + hora(t.fin) +
          '<p>' + dinero(t.valor) + ' por hora' + (t.solapa ? ' · Se descontó el tiempo compartido' : '') +
          (t.fin - t.inicio > 12 * 3600000 ? ' · Revisá la duración de este turno' : '') +
          '</p></div><strong>' + duracion(t.tiempo) + '</strong></div>').join('') + '</details>'
      ).join('') : '<p>Todavía no hay turnos cerrados en este mes.</p>') + '</div>';
  }

  async function estadisticas(mes) {
    const u = sesion, zona = el('personalStats'), pedido = ++informe;
    zona.replaceChildren();
    if (!vigente(u)) return;
    const actual = () => vigente(u) && informe === pedido && mes === _statsMes;
    zona.textContent = 'Calculando horas…';
    try {
      const [desde, hasta] = limites(mes).map(t => new Date(t));
      const cajas = (await Promise.all(['cajas','cajasViandas'].map(c => cajasDelMes(c, desde, hasta)))).flat();
      if (!actual()) return;
      const ids = new Map(cajas.filter(c => c.estado === 'cerrada').map(c => [c.tarifaId, c.perfilId]));
      const valores = new Map(await Promise.all(Array.from(ids, async ([id, perfilId]) =>
        [id, { perfilId, centavos: await valor(id, perfilId) }])));
      if (actual()) zona.innerHTML = resultado(liquidar(cajas, mes, valores));
    } catch (e) {
      if (actual()) zona.textContent = mensaje(e, 'No se pudieron comprobar todas las horas y tarifas. Volvé a cargar Estadísticas.');
    }
  }

  function salir(sec) {
    if (sec !== 'perfiles') { ficha++; el('personalBody').replaceChildren(); }
    if (sec !== 'stats') { informe++; el('personalStats').replaceChildren(); }
  }
  return { iniciar, preparar, turno, cargar, estadisticas, salir, leerCentavos, prepararImporte, liquidar, limites, duracion };
})();
Personal.iniciar();
