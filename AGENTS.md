# Brotes Dietética · Instrucciones para Codex

Estas reglas de Thiago se aplican a todo el repositorio. Brotes es una dietética de
Córdoba. La clienta usa el sistema todos los días. Thiago decide el alcance y cuándo se
publica. Jero también trabaja en el repo. YERCO se atiende desde su propia sesión.

## Al empezar cada conversación

1. Antes de trabajar, leé `CLAUDE.md` y **todo** `CONTEXTO.md`, especialmente §4
   (cómo trabajamos), §6 (decisiones) y §7 (pendientes).
2. Revisá `PENDIENTE.md`. Mirá §0, las últimas entregas por fecha, §1-bis (M a P,
   las secciones más recientes y las del tema), §2, §4 y §5. Hay notas históricas
   que se contradicen. Contrastá las fechas con el código y el historial. El mensaje
   de ejemplo de §9 de `CONTEXTO.md` puede ser anterior a la última entrega.
3. Si está disponible, consultá la memoria de este proyecto en
   `~/.claude/projects/C--Users-Thiago-Desktop-brotesdietetica/memory/MEMORY.md`
   y sus notas. Las reglas de trabajo están también acá para otras máquinas.
4. Revisá `git status -sb`, los cambios locales y los últimos commits. Antes de
   modificar, hacé `git fetch origin` o verificá el HEAD remoto con GitHub. Compará
   con `origin/main` y preservá el trabajo en paralelo. Para incorporar cambios de
   Jero usá merge cuando corresponda. No descartes cambios ni reescribas historial.
5. Si Thiago solo pidió retomar contexto, confirmá en pocas líneas y esperá. Si ya
   dio una tarea, seguí con esa tarea. Los pendientes y las autorizaciones de otras
   entregas son antecedentes, no instrucciones para ejecutar ahora.

## Límites de trabajo

- Hacé el cambio mínimo que resuelva el pedido. Si es visual, limitate a lo visual.
  No refactorices, borres código ni extiendas el cambio a otras pantallas por
  iniciativa propia. Revisá las pantallas relacionadas y proponé aparte cualquier
  arreglo adicional. Cuidado con lo que borrás. Thiago decide qué sigue.
- **Nunca hagas push, deploy de Firebase ni escrituras en producción por iniciativa
  propia.** Cada acción requiere el pedido explícito de Thiago para ese alcance y
  se coordina con la clienta sin usar el sistema. Un permiso para subir código no
  autoriza cambios de datos, reglas ni funciones. Tampoco corrijas datos de paso.
- **No migres datos** ni ejecutes scripts de `migracion/` sin pedido explícito.
  La etapa 4, agrupar productos existentes en presentaciones y bolsas, además
  requiere que Thiago lo haya hablado antes con la clienta.
- **Nunca inicies sesión en el panel real** (`/admin` o `/admin.html`), ni siquiera
  desde un servidor local. No imprimas, copies, guardes ni manipules credenciales.
- **Nada se publica sin probarlo antes en el sandbox.** Solo se exceptúan cambios
  exclusivamente de documentación Markdown. Las pruebas las hace el agente.

## La plata y el stock van primero

Si algo puede hacer perder plata, informalo **primero y con claridad**, aunque sea
anterior al pedido. Explicá gravedad, esperado y observado con un ejemplo numérico.
Cuando corresponda, medí el alcance con lecturas seguras y proponé el arreglo. Si
no pudiste verificarlo, decí qué falta. Nunca des por bueno un total sin comprobarlo.

- La tienda (`index.html`, `app.js`) y el panel (`admin.html`, `admin-*.js`) comparten
  Firebase. Revisá también `functions/index.js`, las reglas y las configuraciones
  que intervengan. El panel usa scripts clásicos con alcance global. Importan el
  orden de carga y las funciones que otros módulos envuelven o reemplazan.
- Por peso, el costo y el precio son por kilo y las cantidades y el stock van en
  gramos. Por unidad, todo va por unidad. Usá los helpers existentes, incluidos
  `subtotalItem`, `costoItem`, `subtotalCarrito`, `montoAR` y `montoExcel`. No uses
  `parseInt` para plata. Comprobá redondeos por renglón y en el total.
- Cada tamaño conserva su propio código, costo, fecha, precio y stock. Distinguí
  `gramaje` de `bolsaGramos` (bolsa del proveedor). En granel se cobra según la
  cantidad total y se descuenta de las bolsas usadas, con el costo de cada una.
  El mayorista calculado redondea hacia arriba de a $50. Respetá precios manuales,
  ofertas y cajas cerradas. La falta de stock avisa y permite vender en negativo.
- Verificá que un pedido web no descuente dos veces y revisá diferencias de
  cantidades, edición, anulación y devolución. Separá las cajas del local y de
  viandas, el efectivo, los pagos mixtos y la parte fiada. El arqueo usa lo cobrado
  con envío y las estadísticas de mercadería usan el neto. El retiro no tiene mínimo.
- Conservá los campos de los registros al volver a abrirlos y guardarlos. Una lista
  en memoria puede estar incompleta. Para decisiones importantes verificá el dato
  de origen. Cuidá las lecturas de Firestore y evitá recargar colecciones enteras.

## Cómo implementar y revisar

1. Leé el código alrededor del cambio y ubicá todos los lugares donde se calcula,
   guarda, vuelve a cargar o muestra el dato. Antes de probar, escribí una lista
   de relaciones directas e indirectas y de resultados esperados.
2. Para reemplazos, usá un script de Node en un directorio temporal de la sesión.
   Validá todas las coincidencias y sus cantidades antes de escribir ningún archivo.
   Si una falla, no escribas. Respetá la codificación y los finales CRLF o LF de
   cada archivo. Cuidá los escapes Unicode y el `async` al reemplazar funciones.
3. Cada arreglo lleva su prueba de regresión en `pruebas/t-*.js`. Ejecutá
   `node --check` sobre los JS modificados, `npm run check` y `npm test`. Exigí cero
   fallas. Según corresponda usá también `npm run test:reglas`, `npm run test:costo`
   o `npm run test:reposicion` contra los emuladores de `demo-brotes`.
4. Si cambia `app.js`, `styles.css`, `toolbar.css` o `footer-dev.css`, ejecutá
   `npm run build` y revisá los minificados resultantes. La tienda los sirve.
   Si agregás módulos, revisá el orden de carga y `check-admin.js`. Para campos o
   ventanas de ancho fijo, revisá `html[data-letra]`, los tamaños de fuente, los
   colores y que los importes se lean completos en escritorio y celular.
5. Revisá el diff y el código antes de terminar, especialmente en trabajos grandes.
   Comprobá que no haya cambios ajenos, archivos temporales ni reformateos masivos.
   Repetí las pruebas afectadas después de cualquier corrección.

## Sandbox obligatorio

1. Usá la entrada `brotes-sandbox` de `.claude/launch.json` o su comando equivalente
   desde la raíz, con el puerto fijo **5180**. El **5173** es de otro proyecto.
   `npm run sandbox` sin puerto fijo puede elegir otro puerto. Si el 5180 está
   ocupado, identificá qué lo usa antes de seguir. No mates procesos ajenos.

   ```sh
   node sandbox/con-java.js firebase emulators:exec --only firestore,auth,storage,functions --project demo-brotes "node sandbox/arrancar.js --puerto 5180"
   ```

2. Esperá la siembra. Los datos se pierden al cerrar. Recargá la pestaña en cada
   arranque. Panel en `http://localhost:5180/sandbox` y tienda en
   `http://localhost:5180/sandbox/index`. Verificá el origen local, el proyecto
   `demo-brotes` y **`firebase.auth().emulatorConfig` antes de iniciar sesión**.
   Si falta alguna comprobación, detené el ingreso. Usá la cuenta emulada de
   Thiago indicada en `CONTEXTO.md` §4.3, nunca la de Jero ni credenciales reales.
3. Con los envíos apagados como en el local, reproducí `config/pedidos` según §4.3.
   Para la tienda, copiá también `config/siteContent` para ver los textos, fotos y
   teléfono que usa la clienta. Leé la configuración pública y escribí **solo en
   el emulador** de Firestore en `127.0.0.1:8080`, proyecto `demo-brotes`. Para
   cambios parciales usá `updateMask.fieldPaths`.
4. Hacé vos el recorrido completo en el navegador con clics y teclado como la
   clienta. Comprobá lo guardado y los números en cada pantalla de la lista.
   Por ejemplo, desde una compra revisá costo, porcentajes, precios, fecha, stock,
   total y deuda, venta minorista y mayorista, tienda, listas PDF, avisos y caja
   según aplique. Cubrí granel suelto, bolsa de proveedor, grupos de bolsas,
   unitarios, presentaciones, caja cerrada y descuentos cuando correspondan.
5. Revisá el DOM o las capturas y los errores de consola. Si la vista quedó
   oculta, verificá que se haya actualizado. Para descartar diálogos elegí
   “Cancelar” o “Ahora no” por su texto. El último botón puede guardar.
   Los tests automáticos y bancos HTML complementan este recorrido. Si falta una
   prueba o algo falla, informalo y no publiques.
6. Para fotos aisladas sin sandbox, si Thiago las pide, usá un banco local
   `_test-*.html` con datos ficticios, sin Firebase, en `brotes-dev-5174`. Abrí
   directamente el banco y cerrá el 5174 al terminar. Esto no habilita un push.
7. Al finalizar, cerrá la vista previa y el sandbox. Comprobá los puertos 5180,
   8080, 9099, 9199, 5001, 4000, 4400, 4500 y 9150 y los procesos
   `emulators:exec`, `cloud-firestore-emulator`, `dev-server.js` y
   `functionsEmulatorRuntime`. Si hay restos, detené solo el árbol de este
   sandbox. **Nunca mates procesos de los MCP** ni del otro proyecto.

## Registro y comunicación

- Anotá en `PENDIENTE.md` la fecha, cambios, pruebas, cantidades y pendientes.
  Diferenciá lo local de lo efectivamente publicado. Actualizá `CONTEXTO.md` si
  cambió algo importante y mantené estas reglas al día si Thiago las modifica.
- Dejá **commits locales** en español sin tildes ni ñ, con título
  `tipo(area): resumen`, cuerpo corto que explique el porqué y una línea final
  `Co-Authored-By` que corresponda al colaborador real. Para Codex usá
  `Co-Authored-By: Codex <codex@openai.com>`. La firma de Claude de §4.1 es para
  trabajos de Claude. Incluí únicamente los archivos del pedido.
- Para Thiago, resumí en pocas líneas y en español simple. Indicá qué probaste,
  con qué productos, los números relevantes y qué quedó sin comprobar. Para la
  clienta, usá textos muy claros, cortos y sin tecnicismos en botones, avisos y
  ayudas. Los mensajes para copiar y mandar van sin Markdown ni asteriscos.

## Producción y publicación

- Para consultar datos reales, usá solo scripts de lectura temporales. REST público
  para datos públicos y la sesión ya iniciada de la CLI de Firebase para lo demás,
  según `CONTEXTO.md` §4.4. Nunca muestres tokens ni inicies sesión en el panel.
- Con autorización explícita para una escritura puntual, primero contá sin
  escribir, probá en **un único documento**, compará todos los campos antes y
  después y recién entonces aplicá al resto con `updateMask` limitado a los campos
  aprobados. Verificá el resultado.
- No cambies ni publiques reglas sin el OK de Thiago. Si autorizó desplegar
  funciones, limitá `firebase deploy --only` a las indicadas, con
  `--project brotesdietetica-2f78e --non-interactive`. Nunca uses `--force`.
  Revisá los logs de cada función desplegada.
- Solo cuando Thiago pida el push, revisá otra vez el remoto, todos los commits
  que saldrán, las pruebas y el build. `git push origin main` publica automáticamente
  en Vercel. Verificá que los archivos servidos en
  `https://brotesdietetica.vercel.app` coincidan con el commit, normalizando CRLF
  al comparar. Revisá la tienda y únicamente la pantalla de ingreso de `/admin`
  sin iniciar sesión, comprobá la consola y registrá la entrega.
