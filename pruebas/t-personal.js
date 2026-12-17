/* Turnos, cambios de tarifa y superposición entre ambas cajas. */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = { auth: { onAuthStateChanged() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('admin-perfiles.js', 'utf8') + '\nthis.p = Personal;', ctx);
const { liquidar, limites, leerCentavos, duracion, turno } = ctx.p;
let ok = 0;
function t(nombre, condicion) { assert(condicion, nombre); ok++; }

async function main() {
  for (const [texto, n] of [['3.600',360000], ['4500,50',450050], ['8,5',850], ['-10',0], ['0',0],
    ['1.2',0], ['1e5',0], ['1.200,250',0], ['1.234.567,89',123456789]]) {
    t('pago por hora ' + texto, leerCentavos(texto) === n);
  }
  const campo = {
    validity: {}, setCustomValidity(m) { this.validity.customError = !!m; },
    setAttribute() {}, setSelectionRange() {}
  }, ayuda = {};
  const cargar = ctx.p.prepararImporte(campo, ayuda);
  function ingresar(texto, inputType = 'insertText') {
    campo.onbeforeinput();
    campo.value = texto;
    campo.oninput({ inputType, data:inputType === 'insertReplacementText' ? texto : null });
  }
  const escribir = texto => { for (const c of texto) ingresar(campo.value + c); };
  escribir('3.500,23');
  t('muestra el pago por hora con centavos', !campo.validity.customError && ayuda.textContent.includes('$3.500,23'));
  escribir('22222');
  t('bloquea el tercer decimal y avisa', campo.value === '3.500,23' && campo.validity.customError && ayuda.textContent.includes('dos decimales'));
  ingresar('3500,2');
  campo.onblur();
  t('corrige y completa los centavos', !campo.validity.customError && campo.value === '3.500,20');
  for (const mal of ['3.500,2222222','3500.23','3..500','-800','1e3','0,00','99.999.999,99999','100000000']) {
    cargar('3.500,23');
    ingresar(mal, 'insertFromPaste');
    campo.onblur();
    t('no reemplaza ni permite guardar al pegar ' + mal, campo.value === '3.500,23' &&
      campo.validity.customError && ayuda.textContent.includes('No se aceptó'));
  }
  cargar('');
  ingresar('3.500,2222222','insertReplacementText');
  t('rechaza el ingreso en bloque aunque el teclado no indique pegado', !campo.value && campo.validity.customError);
  escribir('3500,');
  campo.onblur();
  t('no guarda la coma sin centavos', campo.validity.customError && ayuda.textContent.includes('Completá'));
  cargar('');
  escribir('3500.23');
  t('un punto decimal no se pierde ni multiplica el pago', campo.validity.customError && !leerCentavos(campo.value));
  cargar('');
  t('cancelar la edición limpia el aviso', !campo.value && !campo.validity.customError);
  for (const [entrada,salida] of [['3500','3.500,00'], ['3500,23','3.500,23'], ['0,01','0,01'], ['99.999.999,99','99.999.999,99']]) {
    ingresar(entrada, 'insertFromPaste');
    campo.onblur();
    t('formato al salir ' + entrada, campo.value === salida && !campo.validity.customError);
  }
  const mes = '2026-12', [inicio, fin] = limites(mes), h = 3600000;
  t('Córdoba, diciembre y cambio de año', new Date(inicio).toISOString() === '2026-12-01T03:00:00.000Z' &&
    new Date(fin).toISOString() === '2027-01-01T03:00:00.000Z');
  const tarifas = new Map([['a', { perfilId:'Ana', centavos:360000 }], ['b', { perfilId:'Beto', centavos:450050 }],
    ['otra', { perfilId:'Ana', centavos:720000 }]]);
  const caja = (a,b,id='a') => ({ perfilId:tarifas.get(id).perfilId, perfilNombre:tarifas.get(id).perfilId, tarifaId:id, estado:'cerrada',
    abiertoEn:inicio + a*h, cerradoEn:inicio + b*h });
  const cuenta = (...cs) => liquidar(cs, mes, tarifas);
  tarifas.set('hora', { perfilId:'Ana', centavos:leerCentavos('3.500,23') });
  const medio = cuenta(caja(9,13.5,'hora'));
  t('cuatro horas y media a $3.500,23', medio.total === 1575104 && duracion(medio.empleados[0].tiempo) === '04:30:00');
  t('dos turnos de cuatro horas y media se redondean juntos', cuenta(caja(9,13.5,'hora'),caja(33,37.5,'hora')).total === 3150207);
  const r = cuenta(caja(11,15), caja(9,13), caja(10,11), caja(11,12,'b'));
  t('no duplica horas parciales o totalmente superpuestas', r.empleados[0].tiempo === 6*h);
  t('cada persona cuenta independientemente', r.total === 2160000 + 450050);
  t('mantiene la tarifa anterior hasta el primer cierre', cuenta(caja(11,15,'otra'),caja(9,13)).total === 2880000);
  t('cuenta turnos separados, sin sumar el descanso', cuenta(caja(9,10),caja(11,11.5)).total === 540000);
  t('el corte de mes solo toma la parte que corresponde', cuenta(caja(-2,1),caja(743,745)).total === 720000);
  t('la otra hora va a enero', liquidar([caja(743,745)],'2027-01',tarifas).total === 360000);
  t('no liquida turnos abiertos ni cajas viejas sin perfil', cuenta({ ...caja(9,10), estado:'abierta' }, {}).total === 0);
  const ms = cuenta({ ...caja(0,0), cerradoEn:inicio+48196 });
  t('redondea una vez por mes', ms.total === 4820 && duracion(ms.empleados[0].tiempo) === '00:00:48,196');
  for (const c of [caja(4,3), { ...caja(0,1),tarifaId:'b' }, { ...caja(0,1),tarifaId:'falta' }]) {
    assert.throws(() => cuenta(c)); ok++;
  }
  ctx.db = { collection: () => ({ doc: id => id }) };
  let ps = null;
  const tx = { get: async () => ({ exists: !!ps, data: () => ({ perfiles:ps }) }) };
  const selector = { value:'', selectedOptions:[{ text:'Ana' }] };
  ctx._cel = () => selector;
  t('la primera apertura sin configurar no bloquea al local', !Object.keys(await turno(tx, {})).length);
  ps = { a:{ nombre:'Ana',activo:true,tarifaId:'x' } };
  await assert.rejects(turno(tx,{})); ok++;
  selector.value = 'a';
  const d = await turno(tx,{});
  t('en caja solo se guarda el nombre, el perfil y la referencia', d.perfilNombre === 'Ana' &&
    d.perfilId === 'a' && d.tarifaId === 'x' && Object.keys(d).length === 3);
  ps.a.activo = false;
  await assert.rejects(turno(tx,{})); ok++;
  console.log(ok + ' pasaron, 0 fallaron');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
