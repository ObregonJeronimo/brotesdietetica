# Brotes Dietética — contexto completo para retomar el trabajo

> Escrito el 28/09/2026 para retomar después de un `/clear`. Complementa a `PENDIENTE.md`
> (el registro detallado de todo, con fechas) y a la memoria de Claude
> (`~/.claude/projects/C--Users-Thiago-Desktop-brotesdietetica/memory/`, índice en `MEMORY.md`).
> No se publica: `.vercelignore` excluye todos los `*.md`.

Si sos Claude y estás leyendo esto después de un clear: leelo entero, después mirá
`PENDIENTE.md` (secciones 0, M, N, 2 y 5) y tu memoria, y recién ahí seguí. La sección 9
tiene el mensaje que Thiago te pasa para retomar.

---

## 1. Qué es el sistema

**Brotes Dietética** es una dietética de Córdoba (retiro en Rivera Indarte). El sistema tiene
dos partes que comparten la misma base de datos:

- **La tienda online** (`index.html` + `app.js`, que se sirve comprimido como `app.min.js`):
  catálogo, carrito y pedidos web. Los clientes entran con Google.
- **El panel de administración** (`/admin` → `admin.html` + módulos `admin-*.js`): mostrador
  (ventas minoristas y mayoristas), caja, pedidos, clientes, cupones, productos, stock,
  insumos, compras, proveedores, estadísticas, historial, etiquetas, ticket térmico, editor de
  la web, configuración, y el Centro de avisos (la primera pantalla).

Brotes es un **clon de YERCO** (otro comercio del mismo equipo, proyecto Firebase
`yerco-bb620`). Los bugs suelen vivir en los dos; lo que falta portar está en
`PENDIENTE.md` §6. **YERCO se toca desde su propia sesión, no desde acá.**

**Infraestructura:**
- **Firebase** proyecto `brotesdietetica-2f78e`: Firestore, Auth (Google), Storage y Cloud
  Functions (región `southamerica-east1`; las dos de Storage en `us-east1`).
- **Hosting:** Vercel, en https://brotesdietetica.vercel.app. Se publica solo con
  `git push origin main`.
- **Repo:** https://github.com/ObregonJeronimo/brotesdietetica (rama `main`).
- **Cloud Functions desplegadas:**
  - `notifyTelegramOnNewOrder`, `procesarUsoCupon`, `rateLimitPedidos`, `sanitizarPedido`;
  - `descontarStockPedido`, que descuenta el stock de los pedidos web (puede dejarlo en negativo);
  - `sincronizarClaimAdmin`, `aplicarClaimAlIngresar` (v1, auth), `premiarResena`;
  - `sumarUsoStorage`, `restarUsoStorage`, `recalcularUsoStorage`;
  - `registrarReposicion`, que anota `stockSubioEn` cuando sube el stock;
  - `registrarCambioDeCosto` (nueva, 27/09), que anota `costoActualizadoEn` cuando cambia el costo.

## 2. Quiénes están

- **Thiago** (git `ThiagoJoelP`): es quien pide los cambios y decide. Trabaja con Claude en esta
  carpeta (`C:\Users\Thiago\Desktop\brotesdietetica`, Windows).
- **Jero** (`jeroobregon03@gmail.com`): el otro desarrollador. Es dueño del repo, y su mail es
  el "dueño" en `config-negocio.js` y en las reglas. Sus cambios se traen con merge (el último fue
  el 26/09).
- **La clienta:** la dueña del negocio, que usa el panel todos los días. Sabe poco de
  tecnología, así que los textos tienen que ser muy simples.
- **Deft** (Deft Software Solutions) es el equipo o empresa. Hay pendientes "para Deft" en
  `PENDIENTE.md` §0.

## 3. Arquitectura, en lo que importa para tocar código

**El panel:**
- `admin.html` tiene HTML, el CSS inline y mucho JS inline, en líneas muy largas.
- Los módulos `admin-*.js` son **scripts clásicos**, no ES modules. Comparten el scope global:
  un `let`/`const`/`function` de arriba de todo en uno se ve por su nombre en los otros.
  El orden de carga son los `<script>` al final de `admin.html`.
- Para enganchar comportamiento se envuelven funciones globales con
  `const orig = window.X; window.X = function(){ const r = orig.apply(this, arguments); ...; return r; }`
  (así lo hace `admin-inicio.js` con `aplicarStockProductos` y `actualizarBadgeAlertas`).

**Módulos del panel:**
- `admin-inicio.js`: Centro de avisos.
- `admin-costos.js`: fecha de costo, aviso al vender y ventana de costos.
- `admin-variantes.js`: presentaciones, tamaños en el formulario, panel de bolsas en la tabla y
  el stock al vender (frenar o avisar: `FRENAR_VENTA_SIN_STOCK`).
- `admin-escalas.js`: granel con bolsas. Precio por cantidad y de qué bolsa sale el stock.
- `admin-stock.js`: "Agregar stock".
- `admin-clientes.js`: clientes del local en la venta.
- `admin-ticket.js` y `admin-ticket-pedido.js`: tickets.
- `admin-atajos.js`: atajos de teclado y Escape.
- `admin-dialogo.js`: diálogos `pedirOpcion`, `confirmar` y pedido de gramos. Todos usan `.dlg-overlay`.
- `admin-proveedores.js`, `admin-etiquetas.js`, `admin-caja.js`, `admin-compras.js`,
  `admin-lector.js` (pistola de códigos), `admin-pagination.js` (tabla de productos) y
  `admin-selector.js` (desplegables).
- `admin-letra.js` (10/11): el tamaño de la letra de Configuración. Es el único módulo que se carga
  en el `<head>` (antes de dibujar). **Ojo al agregar un casillero o una ventana con ancho fijo en
  px**: necesita su regla bajo `html[data-letra]` en `admin.html` (en rem, misma medida al 100%);
  `pruebas/t-letra.js` avisa si falta.

**Datos principales (Firestore):**
- **`productos`**:
  - `nombre` (interno) y `nombreMostrado` (público);
  - `codigo` y `codigoBarras`;
  - `tipoVenta` (`'unidad'` o `'peso'`);
  - `costo`: **por kilo** en los de peso y por unidad en los otros. Puede tener centavos si
    viene de Compras;
  - `porcentaje` y `porcentajeMayorista`;
  - `precio` y `precioMayorista`. El mayorista se redondea **hacia arriba de a $50**
    (`_redondearMayorista`);
  - `descuento` (% de oferta);
  - `stock`: en gramos los de peso, en unidades los otros;
  - `gramaje` (el tamaño) y `gramajePadreId` (el enlace al producto principal);
  - `cajaCerrada`, `oculto` y `depurado`;
  - `costoActualizadoEn`, `stockSubioEn` y `creadoEn`.
- **`ventas`** (minoristas) y **`ventasMayoristas`**:
  - `tipoEntrega` y `envio`;
  - `clienteId` si es un cliente del local, `clienteAuthUid` si es de la web;
  - los renglones de granel llevan `escalaId`;
  - en la mayorista, `fecha` se guarda a las 12:00.
- **`pedidos`**: pedidos web. Hoy las reglas no dejan que el panel los cree (ver pendientes).
- **`clientes`** (del local, cargados en el panel) y **`clientesAuth`** (de la web, con Google).
- **`config/pedidos`**: en producción `haceEnvios:false`, `descontarStock:true`,
  `minimoPedido:30000`, `envioPrecio:2000`, `envioGratisActivo:false`, `envioGratisDesde:100000`.
  Lo lee la tienda (`PEDIDOS` en `app.js`) y el panel (`HACE_ENVIOS`, `DESCONTAR_STOCK`).
- **`config/ticket`**, **`config/siteContent`** (el teléfono del negocio pisa al de
  `config-negocio.js`), **`historial`**, **`cajas`**, **`compras`**, **`cupones`**, **`admins`**.

**Otros archivos:**
- `sandbox/` (ver §4.3).
- `pruebas/`: 85 suites en node con `vm`, que corren los módulos de verdad con un DOM falso.
- `check-admin.js` (`npm run check`): revisa que las clases CSS que se usan en `admin.html` y en
  los módulos listados existan, y que el HTML esté balanceado.
- `dev-server.js`: el servidor local.
- `migracion/`: scripts de la migración de datos (etapa 4, NO se corre sin pedido).
- `PENDIENTE.md`: el registro de todo.
- `SPEC-ROLES-TICKET.md` y `SETUP.md`.

## 4. Cómo trabajamos (reglas que Thiago pidió; todas siguen valiendo)

### 4.1 Reglas

1. **Nunca migrar datos** (la etapa 4 de variantes: agrupar los productos que ya existen) hasta
   que Thiago lo pida explícito. Antes hay que hablarlo con la clienta.
2. **Nunca hacer push a producción, `firebase deploy` ni escribir en la base de producción** por
   iniciativa propia. Solo cuando Thiago lo pide con esas palabras, y con la clienta sin usar el
   sistema.
3. **Cambios mínimos y puntuales.** Si pide algo visual, se toca solo lo visual. Nada de refactors
   ("te pedí un cambio solo visual, no que refactorices todo"). Si aparece otra cosa para
   arreglar, se propone aparte.
4. **Cuidado con lo que se borra.**
5. **REGLA OBLIGATORIA (Thiago, 21/10/2026): toda funcionalidad se prueba en el sandbox antes de subirla.**
   Cualquier cambio que sea una funcionalidad (un botón que hace algo, un cambio en la lógica de una
   función, etc.) lo prueba Claude en el sandbox (`/sandbox`, contra el emulador), de punta a punta y con
   los números, y comprueba que funcione perfecto. **Nada se pushea si antes no se probó así.** Las pruebas
   automáticas y los bancos ayudan, pero no reemplazan esta prueba; lo único que no pasa por el sandbox es la
   documentación (los `.md`). Mientras tanto, todo queda en **commits locales**. Está también en
   `CLAUDE.md`, que Claude lee solo en cada sesión del proyecto.
6. **Commits en español, sin tildes ni ñ**, con formato `tipo(area): resumen`, un cuerpo corto
   con el porqué y al final `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
7. **No dejar puertos abiertos raros.** Al cerrar el sandbox se verifica que no quede nada
   escuchando ni procesos del emulador. **Nunca matar procesos de los MCP.**
8. **No imprimir ni manejar credenciales.**
9. **Nunca iniciar sesión en el panel de producción** (`/admin`). Para verificar alcanza con que
   la pantalla de ingreso cargue sin errores. El panel bueno para probar es **`/sandbox`**.
10. **En el sandbox se entra con la cuenta de Thiago**, `thiagowendler53@gmail.com`, no con la de
    Jero. Antes de iniciar sesión hay que comprobar `firebase.auth().emulatorConfig`.
11. **Los textos para la clienta, muy simples** (interfaz, avisos, ayudas "?"). Los resúmenes
    para Thiago, cortos. Si son para copiar y mandar, sin markdown (pidió sacar los asteriscos
    de las negritas).
12. **Antes de dar por terminado un trabajo grande**, revisión de código y prueba en el sandbox.
    Se usó `/code-review` a esfuerzo máximo el 26/09 y el 27/09.
13. Cuando termina algo, Thiago dice qué sigue: no adelantar etapas que no pidió.

### 4.2 Cómo se hace un cambio

1. **Leer** el código que se va a tocar, con el contexto alrededor.
2. **Hacer el cambio** con un script de node, en el scratchpad de la sesión, que aplica
   **reemplazos exactos todo-o-nada**: si un texto no aparece la cantidad de veces esperada, no se
   escribe ningún archivo. Hay que respetar el final de línea de cada archivo, porque el repo es
   CRLF (`core.autocrlf=true`) y algunos archivos son LF.
   - Reemplazar una función `async` buscando `function X(` deja `async async`. Hay que corregirlo.
   - La herramienta Write decodifica los `\uXXXX`. Si un regex los necesita, se escriben escapados.
3. **Pruebas.** `node --check` del archivo, `npm run check` y `npm test`, que tiene que dar 0
   fallas; al 27/09 eran **3580 pruebas en 85 suites**. Cada arreglo lleva su prueba en
   `pruebas/t-*.js`.
4. **Si se tocó la tienda:** si cambió `app.js` o `styles.css`, correr `npm run build` (check +
   terser + cleancss). La tienda carga `app.min.js` y `styles.min.css`.
5. **Ver el cambio en el sandbox.** Se recarga la página del sandbox en el panel del navegador de
   la app y se revisa con JS, lectura del DOM o capturas. Las capturas a veces fallan si la ventana
   de la app está atrás; en ese caso se verifica con JS.
6. **Documentar y guardar.** Anotar en `PENDIENTE.md`, con la cantidad de pruebas, y hacer el
   commit local.
7. **Contarle a Thiago** en pocas líneas y en español simple.

### 4.3 El sandbox

- **Cómo se levanta:** con la vista previa de la app, entrada **`brotes-sandbox`** de
  `.claude/launch.json`.
  - Por dentro corre `sandbox/con-java.js firebase emulators:exec --only firestore,auth,storage,functions --project demo-brotes "node sandbox/arrancar.js --puerto 5180"`.
  - **El puerto es el 5180 desde el 21/10/2026** (Thiago: el 5173 lo usa otro proyecto en otra sesión). Si está ocupado,
    el sandbox no arranca: no hay forma de abrir sin querer el panel de otro proyecto.
  - Con `--puerto` usa ese puerto o no arranca. Sin `--puerto` (`npm run sandbox`), si el 5173
    está ocupado se corre al 5174 o al siguiente.
  - Tarda unos 40 s: emulador, siembra de datos y servidor.
- **La dirección** es **http://localhost:5180/sandbox**. `/admin` en modo sandbox muestra un
  cartel de aviso. **La raíz (`/` y `/index.html`) lleva a `/sandbox`** desde el 29/10: antes era la tienda contra la base
  REAL y cada arranque leía el catálogo entero de producción (~1.650 lecturas). La tienda contra el emulador está en
  `/sandbox/index`.
- **Los datos son efímeros.** Cada arranque siembra lo mismo con `sandbox/sembrar.js`: 100
  productos, 20 proveedores, 40 ventas, 5 pedidos, 6 compras y cupones. Los admins son jeroobregon03,
  thiagowendler53 y admin@local. Uno de cada cuatro productos tiene el costo con más de un mes.
  Hay un solo grupo de presentaciones: Yerba Mate Tostado (500 Gr) con Te Verde Tostado (1 Kg).
- **Después de arrancar**, Thiago lo quiere **con los envíos apagados, como producción**:
  1. leer `config/pedidos` de producción por REST público;
  2. escribirlo en el emulador con un PATCH a `http://127.0.0.1:8080/v1/projects/demo-brotes/databases/(default)/documents/config/pedidos`,
     con el header `Authorization: Bearer owner`.
- **Para entrar**, desde la página del sandbox:
  `firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential('{"sub":"thiago-sandbox","email":"thiagowendler53@gmail.com","email_verified":true}'))`,
  siempre después de comprobar que `emulatorConfig` existe.
- **Para cambiar datos del emulador** se usa el REST del emulador con `updateMask.fieldPaths`
  para no pisar el documento. Así se atrasa la fecha de costo para probar avisos.
- **Para cerrarlo:**
  1. `preview_stop`;
  2. verificar que no quede nada escuchando en 5180, 8080, 9099, 9199, 5001, 4000, 4400, 4500 y 9150,
     ni procesos `emulators:exec`, `cloud-firestore-emulator`, `dev-server.js` o
     `functionsEmulatorRuntime`;
  3. si queda algo, matar **solo el árbol del sandbox**.
- La app puede cortar el sandbox si se cierra el panel del navegador de la app. Si "se cerró
  solo", se vuelve a levantar.

### 4.4 Producción, con cuidado

- **Lecturas:** solo con scripts de lectura en el scratchpad.
  - REST público para colecciones públicas (productos, config).
  - Para lo demás, la sesión de la CLI de Firebase que ya está iniciada, vía `firebase-tools/lib`
    (`getGlobalDefaultAccount` + `requireAuth` + `new Client({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1' })`),
    sin mostrar el token. La CLI está en `C:/Users/Thiago/AppData/Roaming/npm/node_modules/firebase-tools` (15.5.1).
- **Escrituras:** solo con el OK de Thiago para esa escritura puntual.
  1. contar sin escribir;
  2. probar en UN documento, comparando sus campos antes y después;
  3. recién ahí el resto, con `updateMask` que tenga solo los campos exactos.
- **Functions:** `firebase deploy --only functions:NOMBRE,functions:OTRO --project brotesdietetica-2f78e --non-interactive`.
  Nunca `--force`. Después se miran los logs con `firebase functions:log --only NOMBRE`.
- **Tienda y panel:** `git push origin main` y Vercel publica solo. Para verificar se compara lo
  que sirve https://brotesdietetica.vercel.app con los archivos del repo, y se abren la tienda y
  la pantalla de ingreso de `/admin` (sin iniciar sesión) buscando errores de consola.

## 5. Lo que se hizo del 24 al 27/09 (todo subido a producción el 27/09)

### 5.1 Lista de cambios (la versión corta que se le pasó a Thiago)

- **Centro de avisos** (era "Inicio del día"): la primera pantalla al entrar. Muestra:
  - cómo fue ayer;
  - lo que se vende y está sin stock (el **negativo** también, desde el 29/09; del 26 al 29/09 no se mostraba);
  - los costos desactualizados, de a 10;
  - lo que se está por terminar;
  - la caja abierta de otro día.

  Lee 30 días de ventas una vez por día, unas 250 lecturas.
- **Costos desactualizados:** fecha del último cambio de costo en cada producto. Al vender, si
  pasó más de un mes, avisa: "Modificar costos" o "Ignorar advertencia y vender de todas formas".
- **Ventana de costos** (`abrirEditorCostos`):
  - se usa desde cuatro lugares: al vender (`'min'`/`'may'`), desde el Centro (`'inicio'`,
    "Revisar costos") y desde el panel de bolsas de Productos (`'prod'`, "Cambiar costos");
  - desde el Centro y desde Productos **guarda solo lo que se toca** o se marca "Sigue igual";
    al vender confirma todo;
  - al lado de cada campo muestra cómo queda el precio, con la caja cerrada, la oferta y el
    precio real si no cambia el costo;
  - en las bolsas se escribe **lo que costó la bolsa entera**.
- **"?" del redondeo:** explica que la bolsa puede mostrar unos pesos de diferencia y que
  **NO SE PIERDE DINERO**.
- **Freno de stock:** sin stock suficiente no se puede vender en el mostrador. Los pedidos web sí
  pueden dejar el stock en negativo. **El 29/09 se cambió** (subido ese día): avisa y deja vender (§5.5).
- **"Agregar stock"** en Stock: suma lo que llegó. El lápiz corrige el total.
- **Productos con varios tamaños en una fila**, con un panel de tamaños que tiene la columna Costo.
- **Proveedores:** las listas detrás del botón "Ver listas de proveedores", con buscador.
- **Etiquetas:** hoja A4 llena (24, 14, 40 o 65 por hoja).
- **Caja:** deshacer un ingreso o egreso mientras la caja está abierta. Queda tachado "DESHECHO".
- **Ticket del pedido:** "Imprimir ticket del pedido" en la ventana del pedido. **Falta probarlo
  en la impresora térmica.**
- **Clientes del local en la venta:**
  - "Agregar cliente nuevo" desde la venta;
  - aviso de duplicado por teléfono o DNI;
  - el menú dice "Clientes del local" y "Clientes de la web";
  - se sacó la casilla de promociones por WhatsApp.
- **Ventas con otra cara:** agrupadas por día, con total diario y etiquetas de colores.
- **La venta arranca en Retiro**, minorista y mayorista. Editar una venta vieja guardada como
  envío sin cargo, con los envíos apagados, la pasa a Retiro. Las que cobraron envío quedan como
  están.
- **Buscadores y formulario de producto bien a la vista:** "opción A", borde verde y fondo más
  claro. En el formulario los precios automáticos quedan apagados.
- **Se sacó** el botón del PDF Semanal y la lectura de PDF en Compras. El código quedó comentado.
- **Dos revisiones de código completas** (26/09 y 27/09) con todo lo encontrado ya corregido.
  Entre los arreglos del 27/09 están:
  - una bolsa de menos de 1 kg sin tocar ya no se guarda como cambio;
  - los nombres no repiten el tamaño;
  - guardar dos veces seguidas no escribe dos veces;
  - los atajos de teclado no actúan detrás de una ventana abierta;
  - la columna Costo y la ventana hacen la misma cuenta (`costoDeBolsa` y `kiloDeBolsa`);
  - una venta que sacó de dos bolsas cuenta una vez;
  - el sandbox desde la vista previa no se corre de puerto.

### 5.2 La nueva lógica de productos (variantes, bolsas y cajas cerradas), en detalle

**La idea:** un producto que viene en varios tamaños es **uno solo**. Es una tarjeta en la tienda,
una fila en Productos y una línea en la venta. **Por dentro, cada tamaño es un producto aparte**,
con su código, código de barras, etiqueta, stock, costo, fecha de costo y proveedor, enlazado al
principal por `gramajePadreId` (el mismo enlace de los "gramajes" viejos). El principal también
es un tamaño, el primero.

**Tres casos:**
- **Presentaciones (etapa 1)**, por unidad: Maní x 80 g y x 160 g, Alfajor x1 y x12.
- **Bolsas de granel (etapa 2, "escalas")**, por peso: Yerba en bolsas de 1, 3 y 5 kg.
- **Caja cerrada (etapa 3):** una presentación por unidad marcada con `cajaCerrada`, que se cobra
  al precio mayorista en el mostrador y en la tienda. Las sueltas van a precio normal.
- La **etapa 4**, migrar los grupos existentes, **NO se hace** sin pedido.

**Cómo se carga** (formulario del producto):
1. Se elige "¿Cómo se vende?": por unidad o por peso.
2. "Agregar presentación" o "Agregar bolsa" abre la tabla "Costo y precio de cada
   presentación/bolsa". La primera fila es el mismo producto. Con más de un tamaño, esa tabla es
   **el único lugar de carga** (los campos de arriba se esconden).
3. Cada fila tiene:
   - tamaño (número y unidad, en un widget con la unidad al lado);
   - costo: en las bolsas, **lo que costó la bolsa entera**; se guarda por kilo,
     `round(bolsa × 1000 / gramos)`;
   - stock (gramos o unidades);
   - % de ganancia, % mayorista y % de oferta.

   El precio y el mayorista se calculan solos y se ven al lado.
4. En las presentaciones por unidad está la casilla "Caja cerrada", con su "?".
5. "Asociar uno existente" engancha un producto ya cargado. "Cargar una con su propio formulario"
   sirve para otro nombre, forma de venta, foto o código de barras.
6. **El lápiz de cada tamaño** en la tabla de productos abre su propia ficha, que en las bolsas
   **todavía pide "Costo por kilo"**. Se ofreció cambiarlo a costo de bolsa y Thiago no lo pidió.

**En Productos:**
- Una fila por producto, con la etiqueta "2 bolsas" o "3 presentaciones".
- Esa etiqueta abre un panel con Tamaño, Código, **Costo** ("$2.001 la bolsa / $667 el kilo"),
  Precio y Stock, más "Asociar uno existente" y "Editar bolsas".
- Tocar el costo abre "Cambiar costos" con todas las bolsas.

**En la tienda:** una tarjeta y el cliente elige el tamaño. En el granel con bolsas, el precio
depende de la cantidad.

**Al vender:**
- **Presentaciones:** se elige el tamaño. Si uno no tiene stock, se ofrece otro que lo cubra
  (dos de 80 g en vez de una de 160 g).
- **Granel con bolsas:** se escriben los gramos y **se cobra la bolsa más grande que no supera lo
  que se lleva**. Con 1, 3 y 5 kg: 700 g y 2,9 kg pagan la de 1 kg, y 3,1 kg paga la de 3 kg.
  Si llevando más paga menos, avisa.
- **De qué bolsa sale el stock:** de la bolsa del precio cobrado. Si no alcanza, sigue con la
  siguiente, y si no, con la anterior. En ese caso aparece un **aviso de mezcla** en palabras
  simples: "No alcanza la bolsa de 2 kg", de qué bolsa sale cada parte y cuánto se gana ("$1.300
  en vez de $1.600").
- **Por dentro** son tantos renglones como bolsas de las que sale, todos al precio de la escala
  cobrada (`escalaId`). En la venta se ven juntos en una línea.
- **Caja cerrada:** se cobra el mayorista.
- **Freno de stock:** sin stock suficiente no deja agregar ni registrar. Dice cuánto hay y manda
  a "Agregar stock". Desde el 29/09 avisa y deja vender: ver §5.5.
- **Aviso de costo desactualizado** si algún producto de la venta tiene el costo sin revisar hace
  más de 30 días.

**El redondeo de las bolsas:** $2.000 por 3 kg da $666,67 el kilo, que se guarda como $667. La
bolsa vuelve a mostrarse como $2.001. Lo mismo pasa con 2.200 → 2.199 y 2.300 → 2.301. La
diferencia es de hasta medio peso por kilo: $1 en 3 kg, $12 en 25 kg. **Se decidió dejarlo así**
y explicarlo con el "?". Los precios casi no cambian.

**Los productos que ya existen no se agrupan solos.** El 27/09 había 2 productos enlazados en
producción (de los "gramajes" viejos).

### 5.3 La subida del 27/09

- **Push a `main`** de `86c2470..b83d763`: 43 commits del 24 al 27/09 (el último es la actualización de `PENDIENTE.md`).
  Vercel publicó y **se comprobó que sirve los mismos archivos que el repo**.
- **Functions:** `descontarStockPedido` actualizada (compara precio y costo contra la escala
  cobrada, y la caja cerrada contra el mayorista) y `registrarCambioDeCosto` creada. Sus logs
  quedaron sin errores.
- **`costoActualizadoEn` cargado en los 1316 productos**, el 27/09 a las 18:46 ART, solo ese campo
  y probado primero en uno. **Los avisos de costo viejo empiezan el 27/10** en los productos que no
  cambien de costo.
- **Verificado:** la tienda carga sin errores y con productos. La pantalla de ingreso de `/admin`
  carga sin errores y con todos los módulos nuevos, sin iniciar sesión.
- **Las reglas de Firestore no cambiaron.**

### 5.4 Lo del 28/09 (subido a producción el 28/09, push hasta `86d51dd`, verificado)

- **Stock agrupado:** en Stock, un producto con bolsas o presentaciones es un bloque, como en
  Productos, con cada tamaño abajo y siempre a la vista. La ventana de "Agregar stock" dice el
  tamaño ("Mani prueba x 1 kg"). Detalle en `PENDIENTE.md` §1-bis O, con lo que la revisión
  antes de subir dejó anotado para más adelante (menores).
- **Etiquetas en térmica adhesiva:** ya se podía (rollos térmicos y "Rollo continuo" tildado o no).
  Se agregó el rollo de 50 × 25 mm, el texto en negro puro en la térmica y que se acuerde del
  formato y del tipo de rollo. Falta probarlo con la impresora. Detalle en `PENDIENTE.md` §1-bis P.

### 5.5 Lo del 29/09 (subido a producción el 29/09, push hasta `a2f3f77`, verificado)

- **Vender sin stock suficiente, con aviso** (pedido del dueño): el freno del 26/09 queda apagado
  con un solo interruptor, `FRENAR_VENTA_SIN_STOCK = false` (admin-variantes.js). Se agrega y se
  registra igual; al registrar sale "Stock insuficiente" con "Vender igual" y en cuánto queda el
  stock. El Centro de avisos muestra lo que está en negativo. Detalle en `PENDIENTE.md` §1-bis Q.

### 5.6 Lo del 29/09, segunda parte (subido a producción el 29/09, push hasta `f75f08d`, verificado)

- **Cargar compra con bolsas** (pedido del dueño): en Proveedores > Cargar compra, las bolsas de un
  producto van juntas en un recuadro ("Mani RC · 2 bolsas"), cada una con su tamaño, en la lista
  para agregar y en "Lo que entró". Una bolsa se carga por lo que costó la bolsa, con el kilo al
  lado, como en el formulario; el costo se sigue guardando por kilo. Si una bolsa queda con menos
  de una bolsa (se escribió 2 pensando en 2 bolsas), avisa antes de guardar. Detalle en
  `PENDIENTE.md` §1-bis R.
- **El buscador de Proveedores** (pedido del dueño): al borrar la búsqueda vuelven todos los
  proveedores. Antes, después de tocar uno con algo escrito, la lista se quedaba con lo que había
  encontrado. Detalle en `PENDIENTE.md` §1-bis S.
- **La ficha del proveedor** (pedido del dueño): los tamaños de un producto van juntos en un
  recuadro en lo vendido (el producto entero es un puesto), en lo que no se vendió y en la
  exportación. Detalle en `PENDIENTE.md` §1-bis T.
- **Una compra guardada** (pedido del dueño): al verla, al exportarla y en Deudas, las bolsas de un
  producto van juntas, con el total del producto y cuántas bolsas entraron. Detalle en
  `PENDIENTE.md` §1-bis U.
- **Los recuadros sin "2 bolsas"** (pedido del dueño): en Cargar compra y en la ficha del
  proveedor, la cabecera del recuadro dice solo el nombre del producto. Detalle en `PENDIENTE.md`
  §1-bis V.

### 5.7 Lo del 30/09 al 02/10 (subido a producción el 01/10 y el 02/10, push hasta `fddc4bd`, verificado)

- **Cargar compra, un producto por peso sin otras bolsas** (pedido del dueño): también se carga
  por bolsa, con el kilo al lado, si el producto dice de cuánto es la bolsa (en el nombre, o
  anotado aparte). Si no lo dice (118 en producción), la fila pregunta "¿De cuánto es la bolsa?",
  y al guardar la compra queda anotado en el producto, aparte (`bolsaGramos`, ver §1-bis AA).
  Detalle en `PENDIENTE.md` §1-bis W.
- **El tamaño de la bolsa, solo en Cargar compra** (pedido del dueño): la compra dice qué bolsa es
  ("la bolsa de 2 kg").
  La ventana de costos, los avisos y la ayuda de la ficha siguen por kilo, como en producción: se
  probó llevarlo ahí y Thiago pidió no complicarlo. Detalle en `PENDIENTE.md` §1-bis X.
- **Cargar compra: kg o g, y el aviso de costos claro** (pedido del dueño): el tamaño de la bolsa se
  escribe con un selector kg / g al lado (sin adivinar la unidad), y el aviso de costos dice "Tenía
  cargado" y "En esta compra" por producto, con los botones "Dejar como estaba" y "Actualizar". La
  calculadora de la bolsa de la ficha dice qué hace: "¿La factura dice el precio de la bolsa de 3
  kg? Escribilo acá y se calcula solo el costo por kilo." Detalle en `PENDIENTE.md` §1-bis Y.
- **El tamaño de la bolsa, aparte de Gramaje** (pedido del dueño): "Gramaje / Presentación" es lo
  que ve el cliente (lista de precios en PDF, etiquetas, buscador del mostrador, botones de
  presentación de la tienda) y queda como siempre. La bolsa del proveedor de un producto por peso
  va aparte (`bolsaGramos`): en la ficha, abajo del costo, un campo en kilos (solo números, hasta
  5) con "¿Querés disponer de más tamaños?" debajo, que baja a "Agregar otra bolsa" y lo resalta;
  Cargar compra la anota cuando la pregunta, y su campo acepta hasta 5 caracteres. La lista de
  precios en PDF dice "el kilo" en los productos por peso. Detalle en `PENDIENTE.md` §1-bis Z y AA.
- **Los grupos juntos en la lista de precios; la bolsa en Revisar costos** (pedido del dueño): en
  la lista de precios en PDF (minorista y mayorista) cada grupo de bolsas o presentaciones sale
  junto, de menor a mayor. En la ventana de costos, un granel que sabe de cuánto es su bolsa tiene
  "o la bolsa de 5 kg", opcional, que calcula el costo por kilo. Las demás exportaciones ya salían
  bien con las bolsas. Detalle en `PENDIENTE.md` §1-bis AB.
- **"Por peso" / "Unitario" y qué costo va en cada campo** (pedido del dueño, visual): en la tarjeta
  de costos viejos del Centro de avisos, un cuadradito verde al lado del nombre; en la ventana de
  costos, "Costo por bolsa:", "Costo por kilo:" o "Costo por unidad:" arriba de cada campo. Detalle
  en `PENDIENTE.md` §1-bis AC.
- **Revisión antes de subir (01/10)**: arreglos chicos de lo nuevo (borrar la bolsa dejaba el kilo
  mal, "1/2 kg" en el nombre, "1.500" en gramos, el tamaño que no recalculaba, el PDF con un
  principal oculto). Detalle en `PENDIENTE.md` §1-bis AD.
- **La fecha del costo al instante (01/10)**: al cambiar un costo desde una compra, la ficha o la
  tabla de bolsas, la fecha va en la misma escritura; antes el panel la veía vieja hasta F5. Falta
  en Importar Costos y el PDF semanal. Detalle en `PENDIENTE.md` §1-bis AE.
- **"Actualizar" en Cargar compra recalcula el precio (01/10)**: antes cambiaba solo el
  costo; ahora también el precio y el mayorista con el mismo porcentaje, y el aviso los muestra. Al
  lado del costo de la bolsa, el kilo, el precio y el mayorista. Detalle en `PENDIENTE.md` §1-bis AF.
- **Aviso de la bolsa más cara por kilo (01/10)**: en Cargar compra ("Actualizar") y en la
  ventana de costos, si una bolsa queda más cara por kilo que una más chica del mismo producto, avisa y
  pregunta. En los renglones por unidad de la compra, al lado del costo, el precio y el mayorista.
  Detalle en `PENDIENTE.md` §1-bis AG.
- **Mayorista sin ganancia (01/10)**: con el % mayorista en 0 el mayorista quedaba igual al
  costo (222 productos visibles de producción). Ahora queda en 0 (cobra el de mostrador) en la ficha, la
  ventana de costos y la compra; la venta mayorista avisa si algo se cobra al costo; la lista PDF
  mayorista los deja afuera, avisando. Los 222 se arreglan solos al tocarlos; todos juntos, solo con OK.
  Detalle en `PENDIENTE.md` §1-bis AH.
- **Revisión antes de subir AF a AH (01/10)**: el aviso de la bolsa más cara ya no salta de
  más (el mayorista, solo con el % en las dos bolsas; solo saltos nuevos o peores) y "No actualizar"
  deja como estaban solo esas bolsas; "Se vende sin ganancia" cuenta el descuento de toda la venta,
  dice "perdés $X" o el descuento que lo causa, y marca lo que gana menos del 5%; "Actualizar" en la
  compra no toca el precio de los que no tienen % y marca si un precio baja; esos avisos arrancan en
  "Volver" o "No actualizar". Los menores, anotados. Detalle en `PENDIENTE.md` §1-bis AI.
- **Cargar compra con el mismo costo (02/10)**: si "Actualizar" no se va a ofrecer, al lado del
  costo van los precios que tiene (con centavos mostraba otros, y "Sin mayorista" en uno sin % que lo
  tenía; solo era lo que se veía). Visto de paso: la compra de hoy no aparece en el panel del proveedor
  hasta las 12:00 (viejo; Thiago: queda así). Detalle en `PENDIENTE.md` §1-bis AJ.
- **"Se vende sin ganancia" al guardar y al vender (02/10)**: la ficha (con su tabla de bolsas) y
  la ventana de costos avisan antes de guardar un precio igual al costo (sin % de ganancia) o en $0; al
  vender en mostrador, un aviso con el texto del dueño y "Cargar el % de ganancia" (una ventanita encima
  de la venta, que toma el precio nuevo) o "Vender igual". Detalle en `PENDIENTE.md` §1-bis AK.
- **Borrar una compra vuelve los costos que cambió (02/10)**: con "Actualizar", la compra anota
  cómo estaba cada producto; al borrarla vuelve a como estaba (costo, precio, mayorista y fecha), salvo que
  después lo hayan cambiado (el aviso dice qué compra lo cambió, y esa se queda con el "antes"). La compra
  se borra en la misma transacción, y un doble clic en "Eliminar" abre un solo aviso. Las compras de
  antes no lo anotaban. Detalle en `PENDIENTE.md` §1-bis AL.
- **Cargar compra: el total del renglón se escribe (02/10)**: si el proveedor pasa el total y
  no lo de cada bolsa (o cada unidad), se escribe el total y sale lo que falta: el costo, o la cantidad si
  no se escribió (si no da justo, lo explica en amarillo). El total escrito queda exacto. Solo números (sin
  puntos), "Gramos entrantes" con "Equivale a 5,3 kg", y arriba "escribí primero la cantidad". Detalle en
  `PENDIENTE.md` §1-bis AM.
- **Ventas: qué presentación se vendió (02/10)**: el renglón de la venta muestra el nombre con
  el tamaño ("Mani RC x 80 g"), también en las ventas viejas; no cambia lo que se guarda. Detalle en
  `PENDIENTE.md` §1-bis AN.

### 5.8 Lo del 07/10 (subido a producción el 08/10, push hasta `91275ed`, verificado)

- **Stock con otra cara, como Ventas** (pedido de Thiago, solo visual): arriba el resumen (Productos,
  Stock bajo, Sin stock, Valor del stock a costo), cada producto como tarjeta con el stock en color y
  etiquetas abajo del nombre (estado, oculto, caja cerrada, código, precio), y en los bloques "Entre
  todas". Detalle en `PENDIENTE.md` §1-bis AO.
- **Stock: aviso al seleccionar TODOS y filtro por estado** (pedido de Thiago): si la casilla de arriba deja
  elegidos todos los productos, antes pregunta (con cuántas bolsas y presentaciones entran) y después queda
  "ATENCIÓN: todos los productos están seleccionados" al lado; con un filtro puesto elige los que se ven, sin
  preguntar. Al lado de "Todas", el filtro "Todo el stock / Stock bajo / Sin stock / En negativo", con las
  mismas cuentas que los recuadros. Detalle en `PENDIENTE.md` §1-bis AP.

### 5.9 Lo del 08/10 (subido a producción el 08/10, push hasta `bfad2cd`, verificado)

- **La confirmación de la carga en tanda se lee bien** (pedido de Thiago): una línea por clase con "a cada
  uno" ("Por unidad (65 productos): se suma 1 unidad a cada uno."), la clase que no cambia porque su campo
  quedó vacío, y con todos elegidos "Están seleccionados TODOS los productos." arriba y el foco en
  "Cancelar". Detalle en `PENDIENTE.md` §1-bis AQ.

### 5.10 Lo del 08/10, segunda parte (subido a producción el 08/10, push hasta `88eb353`, verificado)

- **En la venta, el cliente elegido se ve elegido** (pedido de Thiago): en el lugar del buscador, un recuadro
  "Cliente seleccionado:" con el nombre, Local o Web, el teléfono o mail, y "Cambiar" (minorista y
  mayorista; no cambia lo que se guarda). Y en **Clientes del local**, los botones con texto: "Ver cobros",
  "Editar" y "Eliminar". La mayorista cierra la lista de clientes al salir del campo. Probado en el sandbox
  (ventas con cliente del local y de la web, editar, pedido a venta, mayorista, la ficha con sus números).
  Detalle en `PENDIENTE.md` §1-bis AR.
- **Crear un cliente con teléfono se cortaba desde el 26/09 (en producción)**: "Cannot read properties of null"
  en el aviso de repetido. Arreglado (`!!_rep`), probado y subido el 08/10. Detalle en `PENDIENTE.md` §1-bis AS.

### 5.11 Lo del 08/10, tercera parte (subido a producción el 12/10, push hasta `ebbb1d6`, verificado)

- **Proveedores: listas de pedidos** (pedido de Thiago): botón "Lista de pedidos" en la ficha de cada
  proveedor → listas con nombre de los productos de ese proveedor y cantidades (bolsas, kilos o unidades según
  el producto, con las reglas de Cargar compra; pueden quedar vacías, con aviso), "Copiar mensaje" y "Mandar
  mensaje" por WhatsApp Web o la app de escritorio, a la persona guardada en cada lista (el número solo con
  números, acomodado como 351 999 9999). Colección nueva `listasPedido`: **para subirlo hay que publicar las reglas** (`firestore.rules`).
  Detalle en `PENDIENTE.md` §1-bis AT.

### 5.12 Lo del 10/10 (subido a producción el 12/10, reglas y push hasta `ebbb1d6`, verificado): la caja de viandas aparte

- **Caja viandas** (pedido de Thiago, con lo que dijo la clienta): una caja aparte para la plata de las viandas
  (platos de la cocina), igual a la del local (abrir, movimientos, corte parcial, cierre y arqueo, historial), con
  su plata separada; "Caja viandas" en el menú y "Viandas" en Ventas. Es vianda lo de un proveedor tildado "Es la
  cocina" (sin ninguno tildado, todo sigue como antes). Pedidos web mixtos: dos ventas solas. El fiado pregunta cómo
  pagó y va a la caja de cada venta. Centro de avisos y Estadísticas separan caja normal y caja viandas, con el total.
  Hecho en tres etapas (investigación, implementación, revisión con pruebas): 4428 pruebas sin fallas y todo
  probado en el sandbox con los números. **Para subirlo hay que publicar las reglas antes del push.** Detalle,
  decisiones (confirmadas por Thiago) y pasos de subida en `PENDIENTE.md` §1-bis AU. Después (10/10, a pedido de Thiago): el cupón de un
  pedido web ya no se cuenta dos veces (§AV), y en el Centro de avisos un recuadro por caja, la tecla C para la venta de
  viandas y las promos del ticket sin entrar a Cupones (§AW).

### 5.13 Lo del 22/10 (cargado en producción el 22/10): la lista de GR

- **114 productos de GR** (PDF "Lista GR - 19-10-26 - Oportunidades", pedido de Thiago) en el proveedor que la clienta creó ese día,
  "GR - DISTRIBUIDORA (FR. SC)": 306 fichas (96 con bolsas de 1, 2, 5 y/o 10 kg, cada una con su costo por kilo, y 18 simples), 65% de
  ganancia, sin mayorista, stock 0, visibles y sin foto. Códigos 202041 a 202346. Subcategorías nuevas por tipo en 11 categorías (antes
  no había ninguna). Es una escritura de datos, no de código: probada entera en el sandbox y verificada ficha por ficha. Detalle en
  `PENDIENTE.md` §1-bis AZ.

### 5.14 Lo del 29/10 (subido a producción el 29/10, push hasta `e821b07`, verificado): el reporte de costos

- **"Exportar Costos" pregunta qué bajar** (pedido de la clienta; Thiago: el mismo botón): un reporte para comparar costos (filtros
  por categoría, subcategoría, proveedor, nombre sin tildes y visibles; PDF apaisado por familia o Excel en una tabla, con costo por
  kilo o unidad, costo de la bolsa, fecha del costo y precio) o la planilla de siempre, sin tocar (vuelve a entrar por "Importar
  Costos"; agregarle la categoría hacía que reimportarla duplicara el catálogo). Módulo nuevo `admin-reporte-costos.js`. Detalle en
  `PENDIENTE.md` §1-bis BA.

### 5.15 Lo del 29/10, segunda parte (subido a producción el 29/10, push hasta `e821b07`, verificado): las lecturas de la base

- Thiago preguntó por qué se pasaban dos días las 50.000 lecturas diarias con solo 1.636 productos. No hay un N+1: el problema es
  **releer todo cada vez**. Abrir el panel ~2.150; una visita a la tienda ~1.640 (el catálogo entero, con los 937 ocultos); **cada
  venta guardada releía el mes** (~400 a fin de octubre, y crece con el cuadrado de las ventas); Clientes y Proveedores leen todas las
  ventas; y **levantar el sandbox leía ~1.650 de producción** (la raíz era la tienda real): unas 75.000 lecturas mías en 35 días.
- **A** (`dev-server.js`, no se publica): en modo sandbox la raíz lleva a `/sandbox` (ver §4.3). Comprobado en las métricas: 0
  lecturas de producción al levantarlo.
- **B** (`refrescarVentaEnLista` en admin.html): guardar una venta lee **solo esa venta** y la pone en su lugar de la lista, igual
  que si se releyera el mes. Relee como antes cuando no lo puede asegurar (la lectura falla, la última carga de la lista no llegó o
  falló, o con "Todos los meses" y 500 en la lista la venta sale o queda última). **Ojo al tocar la lista de ventas: toda carga de
  `ventasData` que se agregue tiene que marcar `window._ventasCargaOk` con su ficha al llegar entera, como `loadVentas` y
  `loadVentasViandas`** (si no, se releería el mes en cada venta, sin romper nada). Detalle y lo que queda (C, D y E) en
  `PENDIENTE.md` §1-bis BB.

### 5.16 Lo del 05/11 (subido a producción el 05/11, push hasta `d8dd97f`, verificado): la sesión cerrada con el panel abierto

- La clienta vio "Missing or insufficient permissions" al vender: a las 12:03 se le cerró la sesión (con "Salir", en otra
  pestaña de la tienda, que comparte la sesión, o el navegador) y la ventana de la venta quedó encima de la pantalla de ingreso.
  Firebase sin cambios (reglas, auditoría, su cuenta, claves); no se guardó nada a medias. Ahora la pantalla de ingreso tapa
  todo, dice que se cerró la sesión y lo abierto sigue al volver a entrar; otra cuenta no admin tapa el panel; el error de
  permisos sale en castellano. **Para diagnosticar algo así**: la métrica `firestore.googleapis.com/rules/evaluation_count`
  (por `result`) y `api/request_count` (por método y resultado) minuto a minuto, el último refresco de la sesión en Firebase
  Auth y el registro de auditoría. Detalle en `PENDIENTE.md` §1-bis BC.

### 5.17 Lo del 10/11 (subido a producción el 10/11, push hasta `57e0c1b`, verificado): el tamaño de la letra

- **"Cambiar tamaño de fuente del sistema"** (pedido de la clienta; Thiago armó la idea): arriba de todo en Configuración,
  100% (como siempre), 125%, 150% y 200% (el 250% se sacó: "es demasiado"), cada una con un "Aa" del tamaño real. Al tocar otra
  se confirma (el 200% avisa que es muy grande y que algo se puede ver cortado: "Entiendo y continuar" / "Cancelar") y se recarga
  el panel (la sesión sigue). Después pregunta "¿Mantener el nuevo tamaño de letra?" con 15 segundos: si no se aprieta Aceptar,
  vuelve solo al tamaño de antes, como el cartel de Windows. Se guarda en **esa computadora** (localStorage), no en la base:
  cero lecturas, y se aplica antes de dibujar, también en la pantalla de ingreso. Módulo nuevo `admin-letra.js`, el único que
  va en el `<head>`.
- Agranda el tamaño de letra de la página (rem), **no con zoom**: con zoom la ventana de la venta quedaba más alta que la
  pantalla y cortada arriba ya al 125%. Lo que está medido en px (menú, ventanas, ~40 casilleros de números) crece igual con
  reglas bajo `html[data-letra]` (en rem, misma medida al 100%); sin eso, al 150% se cortaban montos ("$250.000" en Cargar
  compra, "Dividir el pago"). **Con 100% el panel queda exactamente como antes.** La venta pasa a una columna antes, en
  proporción a la letra (como hace en pantallas chicas).
- En una notebook de 1366 × 768: 125%, 150% y 200% sin ningún número cortado ni nada que se salga de costado. Detalle en
  `PENDIENTE.md` §1-bis BD (con la segunda vuelta: sin 250, aviso del 200% y "¿Mantener?").

### 5.18 Lo del 16 al 18/11 (subido a producción el 18/11, push hasta `b9e8cea`, verificado)

- **El logo en los productos sin foto** (tienda): sin foto, con el brote gris o con una foto que no abre, la tarjeta, la ventana del
  producto y el carrito muestran `img/sin-foto-tienda.svg`. El panel sigue igual. `PENDIENTE.md` §1-bis BE.
- **Colores del sistema** (panel, Configuración, debajo de la letra): Normal, Alto contraste y Personalizar (fondo, bordes, letra
  gris, color de lo elegido, renglón bajo el mouse), por computadora, en el momento. `admin-colores.js` en el `<head>`; cada ajuste
  pone `data-col-*` en `<html>`; con todo "como siempre", el panel queda igual. §1-bis BF.
- **El mínimo de compra solo para el envío** (tienda): el retiro no tiene mínimo **desde el 18/11**; con envíos, debajo del mínimo no se
  puede elegir envío. Los envíos siguen apagados en producción. §1-bis BG.
- **Etiqueta para bolsita con peso** (panel, Productos, "Etiqueta con peso"): EAN-13 `29` + código interno + gramos; al escanearla
  entra a la venta con esos gramos, con la misma cuenta que tipearlos. §1-bis BH.
- **La lista de precios en PDF con filtros** (Productos, "Exportar PDF" y "Exportar PDF M"): categoría, subcategoría, proveedor y
  nombre; el PDF dice de qué es. `admin-lista-precios.js`. §1-bis BI.
- **El precio de la ficha se puede escribir, el de mostrador y el mayorista** (subido el 19/11): el % se recalcula solo para dar
  ese precio; un precio que no es la cuenta (redondeado, sin costo, mayorista de antes) queda como está al guardar, con un
  cartelito que pregunta cuál dejar o avisa. Si cambia el costo o el %, vuelve a la cuenta. `admin-precio-ficha.js`. §1-bis BJ.

### 5.19 Lo del 25/11 (subido a producción el 25/11, push hasta `f6403c0`, verificado)

- **Filtros en Depuración de productos** (pedido de Thiago): nombre o código, categoría, subcategoría y proveedor, arriba de las dos
  tablas. Solo cambian lo que se ve; "Elegir todos" elige lo filtrado y se depura o restaura solo lo que se ve. `PENDIENTE.md` §1-bis BK.

### 5.20 Lo del 27/11 (subido a producción el 27/11, push hasta `56301b3`, verificado)

- **Ocultar un producto con bolsas o presentaciones** (pedido de la clienta): el ojito de la fila pregunta "Ocultar todas" / "Elegir
  cuáles", y cada bolsa del panel tiene su ojito. Antes solo se ocultaba la principal y las otras salían sueltas en la tienda (13
  productos y 28 bolsas en producción). `PENDIENTE.md` §1-bis BL.

### 5.21 Lo del 09/12 (subido a producción el 11/12, push hasta `8de73d1`, verificado)

- **La tienda con otra cara** (pedido de Thiago): en la compu las categorías en una columna a la izquierda y los productos 3 por fila,
  más grandes (12 por página); filtros **Novedades** (cargados en los últimos 30 días) y **Promociones** (con % de oferta; reemplaza a
  "Ofertas"), automáticos; sin Opiniones; **"Encontranos acá"** con el mapa de Google en Manuel de Falla 6924; letra a 17 px salvo el
  título del inicio; **paleta "Bosque y oro"** (los 4 de marca con más vida, también en Políticas, Distribuidores y Reseña, y en
  `check-admin.js`). En el celular queda como estaba. `PENDIENTE.md` §1-bis BN.

### 5.22 Lo del 11/12 (subido a producción el 11/12, push hasta `8de73d1`, verificado)

- **Presupuesto en PDF** (pedido de Thiago, la versión simple): botón "Presupuesto" en **Productos** (primero estuvo en la venta; pidió
  pasarlo). Se buscan productos, se ponen cantidades, precios de mostrador o mayoristas y un descuento, y baja un PDF para mandar. Cobra lo
  mismo que la venta y no registra nada. `admin-presupuesto.js`. `PENDIENTE.md` §1-bis BO.

### Descartado el 09/12

- **Seleccionados del mes y la letra más grande de la tienda** (hechos y probados el 04/12, nunca subidos): la clienta no los quiere.
  Copia en la rama local `respaldo/seleccionados-del-mes`. `PENDIENTE.md`, arriba de todo.

### 5.23 Proveedores · 16/12/2026 · publicado en 639f7e5 (BP)

- En admin-proveedores.js el informe interno incluye todos los vendidos. El botón **Exportar solo ventas**
  genera un PDF o Excel por proveedor para compartir. Se identifica cada producto por la lista del catálogo
  actual. El neto de mercadería se reparte proporcionalmente en centavos antes de separar proveedores.
  Ventas y compras comparten fechas incluyendo el día de hoy. Ver pruebas y límites en PENDIENTE.md §BP.

### 5.24 Perfiles y sueldos · 16/12/2026 · publicado en 639f7e5 (BQ)

- admin-perfiles.js se carga en el panel y se integra con Caja, Viandas y Estadísticas. La cuenta
  thiagowendler53@gmail.com, con Google verificado y acceso al panel, puede dar y quitar el permiso extra
  en Perfiles a cuentas de administración. Usar una cuenta de mostrador separada. El dueño técnico conserva
  su rol habitual. El permiso de personal se administra por separado. Quitarlo antes de dar de baja un admin.
- personal/directorio contiene nombres, estado y referencias. Las versiones de tarifasPersonal son privadas
  e inmutables. permisosPersonal usa el correo en minúsculas. Las reglas se aplican en Firestore. El panel
  trabaja con caché en memoria para evitar guardar tarifas en disco al compartir equipo. La tienda sigue igual.
- Al crear el primer perfil, ambas cajas pasan a exigirlo. Una persona por apertura. Se guarda la tarifa por
  referencia, el perfil, su nombre y horas de servidor. La apertura actualiza contador, caja y puntero juntos.
  Cerrar y volver a abrir al cambiar de persona. Los turnos sin perfil previos siguen cerrándose normalmente.
- En Estadísticas solo las cuentas habilitadas ven el estimado. Se computan cierres, se recortan al mes de
  Córdoba y se cuenta una sola vez el tramo compartido por persona. La tarifa de la primera apertura se aplica
  hasta que cierre. Se redondea una vez al mes por persona. No se mueve plata.

### 5.25 Catálogo de la tienda · 28/12/2026 · etapa 1 local

- En `tienda/vista.css` la grilla muestra 2 productos hasta 768 px, 3 de 769 a 1649 px y 4 desde 1650 px.
  El botón marrón permite agregar y el verde oliva muestra las cantidades. Se mantienen las 12 tarjetas por página.
  La etapa 2 también quedó local el 28/12. El mapa y el pie mantienen los datos de contacto repetidos.
  La ayuda de compra queda solo en el botón flotante «¿Te ayudamos con tu compra?». Abre el WhatsApp del panel y la X lo minimiza hasta recargar.
  Ver pruebas en `PENDIENTE.md` del 28/12.

## 6. Decisiones ya tomadas (no volver a discutirlas)

- **Búsqueda de productos (29/12/2026, local).** Ventas, Productos, Compras, Etiquetas, listas de precios y tienda comparten `busqueda-productos.js`. No descartar palabras automáticamente. Conservar «con» y «sin» junto a lo que califican en el nombre. «Con sal» también encuentra «salado». No deducir «sin» porque falte un ingrediente ni por menciones en descripciones. En ventas ordenar antes de limitar a 25 y mantener el reconocimiento exacto del lector.

- **Sin stock suficiente se puede vender, con aviso**, y el negativo **aparece** en el Centro de
  avisos (pedido del dueño, 29/09). Del 26/09 al 29/09 frenaba y el negativo no aparecía. Para volver
  a frenar: `FRENAR_VENTA_SIN_STOCK = true` en admin-variantes.js.
- El nombre de la sección es "Centro de avisos". La venta arranca en Retiro. Se sacó la casilla de
  promociones.
- Los buscadores quedan con la "opción A". El formulario de producto va resaltado con la misma
  receta.
- **El mayorista redondea hacia arriba de a $50**, en todo el sistema. Con porcentajes parecidos,
  una bolsa puede quedar con el mayorista más caro que el precio normal. Thiago: "está bien, dejalo".
- **El redondeo de la bolsa ($2.001) se deja** y se explica con el "?" ("NO SE PIERDE DINERO").
  Cambiarlo tocaba demasiada lógica.
- En la ventana de costos, **las bolsas se escriben por bolsa**, y tocar la columna Costo abre esa
  ventana.
- Brotes no hace envíos: `haceEnvios:false` en producción, y el sandbox se prepara igual.
- La parte de Ventas con otra cara y el Centro de avisos son "experimentales", pero quedaron.
- En Stock, los tamaños de un bloque van **siempre a la vista**, no detrás de un botón (28/09).

## 7. Pendientes

### 7.1 Después de la subida (lo más urgente)

0. **Avisarle a la clienta lo nuevo de Compras y Proveedores** (§5.6, subido el 29/09) y lo del 01/10
   (§5.7: en Cargar compra lo que viene en bolsa se carga con lo que costó la bolsa, y si no dice de
   cuánto es se pregunta una sola vez; la lista de precios dice "el kilo"; "Actualizar" en una compra
   cambia también el precio y el mayorista; los avisos de la bolsa más cara y "Se vende sin
   ganancia"; la lista PDF mayorista deja afuera los que no dejan ganancia), y que recargue el panel
   (F5) entre una venta y otra si lo tenía abierto.
1. **Avisarle a la clienta** que desde el 29/09 puede vender sin stock (sale el aviso "Stock
   insuficiente" con "Vender igual") y que el Centro de avisos le muestra lo que quedó en negativo,
   para cargarlo. Del 27/09 al 29/09 estuvo el freno (el 27/09 había 154 de 344 productos a la venta
   sin stock: 123 en 0 y 31 en negativo).
2. **Probar el ticket del pedido en la impresora térmica.**
3. **Ventas viejas guardadas como envío sin cargo** (el default de antes): siguen diciendo "Envío"
   en la lista y en el ticket hasta que se editan. Pasarlas todas a Retiro es un cambio de datos
   que hay que decidir con la clienta.
4. **La migración (etapa 4):** agrupar los productos existentes en presentaciones o bolsas.
   **Solo cuando Thiago lo pida, después de hablar con la clienta.** Hay scripts en `migracion/`.
   Relacionado: `PENDIENTE.md` §1-bis C ("que el agrupamiento de gramajes ande").
5. **Los 222 productos con el mayorista igual al costo** (`PENDIENTE.md` §1-bis AH y AI): hablar con la
   clienta si les pone un % mayorista. Se arreglan solos al tocarlos; todos juntos es una escritura en
   producción, solo con OK de Thiago. Mientras, la venta mayorista avisa y la lista PDF los deja afuera.
6. **6 productos visibles se venden en mostrador a lo mismo que costaron** (precio igual al costo, sin
   % de ganancia): Tortilla de espinaca mediana (la creó el 01/10), Chalitas integrales DeliRe, Tarta brocoli o 3
   cebollas, Crepes de Pollo, Canelones y Pastel de quinoa y mani (`PENDIENTE.md` §1-bis AI). Que la
   clienta les cargue el % de ganancia; tocarlos desde acá es una escritura en producción, solo con OK.
7. **Avisarle a la clienta lo nuevo de Stock** (§5.8, subido el 08/10): el resumen de arriba, el filtro
   "Stock bajo / Sin stock / En negativo", y que "Seleccionar todos" ahora pregunta antes. Que recargue
   (F5). Y decidir con Thiago lo que la revisión dejó anotado sin tocar (`PENDIENTE.md` §1-bis AP): la
   selección con productos depurados y la regla de "poco stock" de la campanita (el texto de la
   confirmación de la tanda ya se arregló y se subió: §1-bis AQ).
8. **Caja viandas** (§5.12, subida el 12/10; Thiago confirmó el 10/10 las decisiones de `PENDIENTE.md` §1-bis AU: el cupón
   de un pedido mixto primero en la venta del local, la numeración compartida y el fondo de $0 la primera vez). Ya subida: falta
   tildar "Es la cocina" en el proveedor de la cocina, pasar las 12 viandas del proveedor general cuando Thiago
   avise, y avisarle a la clienta. El cupón de un pedido web que se contaba dos veces ya está arreglado (§AV, subido el 12/10); los contadores de producción quedan contados de más hasta que Thiago diga si se corrigen.
9. **GR** (§5.13, cargado el 22/10): avisarle a la clienta que están los 114 productos de GR (sin stock ni foto: los carga ella), que la
   tienda muestra subcategorías en 11 categorías y que unos 25 se parecen a productos visibles de otros proveedores. Quedaron afuera 20
   sin precio (13 "Sin Stock" y 7 con solo precio por bulto); los 3 de precio raro se cargaron tal cual (`PENDIENTE.md` §1-bis AZ).
10. **El reporte de costos** (§5.14, subido el 29/10): falta avisarle a la clienta cómo se usa, y que apriete F5 si tenía el panel
    abierto.
11. **Las lecturas de la base** (§5.15, 29/10): A y B hechos, probados y B subido el 29/10 (A es solo del sandbox; a la clienta no
    le cambia nada a la vista). Esperan a Thiago: **C** (la tienda baja solo los visibles: antes hay que anotar `oculto: false` en 359
    productos de producción, con su OK), **D** (el Centro de avisos guarda las ventas en el navegador) y **E** (Clientes y Proveedores
    sin leer todas las ventas). `PENDIENTE.md` §1-bis BB.
12. **La sesión cerrada con el panel abierto** (§5.16, subido el 05/11): falta avisarle a la clienta que si se le cierra la sesión
    el panel se lo dice y lo que cargaba no se pierde (y F5 si tenía el panel abierto).
13. **El tamaño de la letra** (§5.17, subido el 10/11): falta avisarle a la clienta dónde está (Configuración, arriba de todo),
    que se elige en cada computadora, que después de cambiar tiene 15 segundos para apretar Aceptar (si no, vuelve solo al de
    antes), y que apriete F5.

14. **Lo del 16 al 18/11** (§5.18, subido el 18/11): avisarle a la clienta (+F5); probar la etiqueta con peso con la impresora y la
    pistola del local; prender los envíos cuando lo pidan (dato de producción: la clienta o yo con OK, revisando el costo de $2.000 y
    el envío gratis). La leche de coco en $0 ya la corrigió ella (19/11: $34.815).
15. **El precio de la ficha que se puede escribir** (§1-bis BJ, subido el 19/11): avisarle a la clienta (+F5) con las fotos de los
    cartelitos.

16. **Los filtros del depurador** (§5.19, subido el 25/11): avisarle a la clienta (+F5).

17. **Ocultar todas las bolsas** (§5.20, subido el 27/11): avisarle a la clienta (+F5). Los 13 productos con bolsas sueltas los arregla
    ella con el ojito (Thiago, 27/11): no se escribe en producción.

18. **La tienda con otra cara** (§5.21, subida el 11/12): avisarle a la clienta (+F5). Promociones
    hoy sale vacía (ningún producto con % de oferta). Thiago confirmó Manuel de Falla 6924 el 21/12. Quedó en local en la configuración compartida, el retiro, las políticas y los datos estructurados de inicio. Al pasar de Vercel al dominio propio, actualizar los enlaces canónicos, vistas previas, datos estructurados, robots.txt, sitemap.xml y pruebas/t-seo.js.

19. **El presupuesto en PDF** (§5.22, subido el 11/12): avisarle a la clienta (+F5).

20. **El teléfono viejo en la Factura** (visto el 11/12): `config/factura` dice 351 687 2770 y el comercio usa 351 7534851. Lo cambia la
    clienta en Factura; tocarlo desde acá es un dato de producción, solo con OK. Y "La Herbolaria Artemisa" está visible sin precio.

21. **Proveedores y personal** (§5.23 y §5.24) publicados el 16/12 en 639f7e5 con reglas verificadas.
    Recargar todas las pestañas antes de crear perfiles. Thiago habilitará al encargado con su Google personal.
    La tienda adaptable usa tienda/vista.css y tienda/vista.js tanto en producción como en /sandbox/index.
    No requiere parámetros. El 21/12/2026 quedó local la edición desde Editor Web → Administrar portadas (admin-portadas.js y tienda/portadas.js). Usa el campo público config/siteContent.portadas y fotos de site/portadas. Si falta configuración o no hay portadas vigentes, se mantienen las tres bolsas.

### 7.2 Pendientes anotados en `PENDIENTE.md` §M (del 25/09)

1. **El panel no puede crear pedidos telefónicos.** `firestore.rules` solo deja crear pedidos web.
   El arreglo propuesto es agregar `allow create: if isAdmin();` en `/pedidos` y desplegar las
   reglas, pero **espera el OK de Thiago**.
2. Convertir un pedido web en venta cambiando las cantidades no mueve el stock.
3. Hay $1 de redondeo en los renglones de un granel que sale de dos bolsas: cada renglón se
   redondea por separado.

### 7.3 Detalles que la revisión del 27/09 encontró y quedaron afuera (menores)

- **Lentitud en listas largas:** `tieneVariantes` recorre todos los productos y se llama dentro
  de ordenamientos y por cada fila (`_iniOrden`, `_iniClaveTop`, `gramosDeBolsa` en el panel de
  bolsas). Son unos milisegundos.
- **Código repetido:**
  - la cuenta bolsa ↔ kilo sigue escrita a mano en varios lugares del formulario
    (`admin-variantes.js`, `admin-escalas.js`);
  - el CSS de "bien a la vista" está repetido;
  - las flechas de las fotos usan `!important`.
- **"(hoy)":** en "Cambiar costos", un costo cambiado anoche dice "(hoy)", porque cuenta 24 h y
  no días de calendario.
- **Fracciones:** un tamaño escrito "1/2 kg" se lee como 2 kg (`contenidoDeVariante`). No hay
  datos así en producción; el formulario no deja escribirlo.
- **Nombres en los avisos de error:** el nombre del producto en otros ~20 avisos del panel entra
  sin escapar (se arregló solo el de costos).
- **La ficha propia de una bolsa** pide "Costo por kilo" (ver §5.2).
- El aviso "firebase-functions desactualizado" al desplegar: actualizarlo trae cambios que rompen.
  Las functions piden node 22 y la máquina tiene node 20 (es solo un aviso).

### 7.4 Pendientes viejos de `PENDIENTE.md` §0 (al 21/09) y §2

- Lectores de otras marcas: medir si aparece uno de más de 40 ms.
- Cargar los códigos de barras: hay 1 cargado sobre unos 1300.
- Roles por empleado (`SPEC-ROLES-TICKET.md` §A).
- Decidir la sección Etiquetas.
- Limpiar 4 nombres repetidos.
- 34 productos del reporte viejo.
- ~~Alerta de presupuesto de USD 5 en Google Cloud~~: ya existía (visto el 29/10): "Brotes Dietética", en la cuenta de facturación "Pago de Firebase", US$ 10 por mes para el proyecto; Thiago la paso a US$ 5 el 29/10, con avisos por mail al 40, 90 y 100% (real) y al 100% previsto, solo alertas. Sin límite de gasto (un límite pausaría los servicios). En octubre el uso valió US$ 0,08 y lo cubrió el uso gratis: se pagó US$ 0. **Cuenta por cuenta** (29/10, `PENDIENTE.md` §1-bis BB): unos US$ 0,054 son las funciones en Cloud Run (São Paulo), cubiertos por el gratis mensual de Cloud Run (se usó menos del 1%); US$ 0,006 son 13.492 lecturas de más (01/10 y 07/10, los únicos días que pasaron las 50.000; el gratis de Firestore es POR DÍA, cortado a la medianoche del Pacífico); en São Paulo la lectura cuesta US$ 0,045 cada 100.000, no 0,03 (eso es Iowa). En octubre hubo 524.946 lecturas en total. Los ~US$ 0,02 que faltan se ven en Facturación → Informes por SKU.
- Revisar el plan de Vercel.
- Portar a YERCO lo de §6.
- Decisiones abiertas de §2:
  - el QR de reseña exige Google;
  - el contacto de Deft;
  - el registro formal o informal de los textos;
  - un token de GitHub en texto plano en otro proyecto (Autoleads).

## 8. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Registro detallado, con fechas | `PENDIENTE.md` (§0 qué sigue, §1-bis M y N lo último, §2 decisiones, §4 cómo verificar, §5 trampas del código, §7 referencia rápida) |
| Este contexto | `CONTEXTO.md` |
| Memoria de Claude | `~/.claude/projects/C--Users-Thiago-Desktop-brotesdietetica/memory/` (MEMORY.md) |
| Sandbox | `sandbox/` + entrada `brotes-sandbox` en `.claude/launch.json` |
| Pruebas | `pruebas/` (`npm test`), `check-admin.js` (`npm run check`) |
| Functions | `functions/index.js` |
| Reglas | `firestore.rules`, `storage.rules` |
| Producción | https://brotesdietetica.vercel.app — proyecto `brotesdietetica-2f78e` |

## 9. Mensaje para retomar después de un clear

Thiago le pasa este mensaje a Claude después del `/clear`:

```text
Hola Claude, retomamos Brotes Dietética (C:\Users\Thiago\Desktop\brotesdietetica). Hice un /clear, así que no tenés el historial del chat, pero no se perdió nada: está todo en el repo, en CONTEXTO.md, en PENDIENTE.md y en tu memoria del proyecto.

Antes de hacer nada:
1. Leé entero CONTEXTO.md: qué es el sistema, cómo trabajamos (sección 4), todo lo hecho (sección 5, hasta la 5.22), las decisiones (6) y los pendientes (7).
2. Mirá PENDIENTE.md: lo de arriba de todo (las subidas del 25/11 y del 27/11) y las últimas secciones del 1-bis: BJ (precio editable de la ficha), BK (filtros del depurador) y BL (ocultar todas las bolsas o cada una).
3. Revisá tu memoria del proyecto (MEMORY.md y sus archivos).

Dónde estamos (09/12): todo está subido a producción hasta 56301b3 (27/11), verificado. En local solo hay commits de documentación, que van con el próximo push. Lo último subido: el 25/11 los filtros del depurador (nombre o código, categoría, subcategoría y proveedor) y el 27/11 ocultar un producto con bolsas o presentaciones (el ojito pregunta "Ocultar todas" o "Elegir cuáles", y cada bolsa tiene su ojito). "Seleccionados del mes" y la letra más grande de la tienda (04/12) se descartaron el 09/12 porque la clienta no los quiere: se sacaron sin subir y quedó una copia en la rama local respaldo/seleccionados-del-mes. No hay que hacer nada con eso.

Pendientes: avisarle a la clienta lo del 18/11, 19/11, 25/11 y 27/11 (y que apriete F5). Los 13 productos que tienen bolsas sueltas en la web los arregla ella con el ojito: no se escribe nada en producción. Probar la etiqueta con peso con la impresora y la pistola del local. Los envíos siguen apagados (prenderlos es un dato de producción). La optimización de lecturas que falta (C, D y E de §1-bis BB) la vemos más adelante. El resto está en CONTEXTO.md §7.

Reglas (siguen todas igual):
- No migrar datos (etapa 4) ni hacer push, firebase deploy o escrituras en producción sin que yo lo pida explícito. La migración recién después de hablar con la clienta.
- Cambios mínimos y puntuales: si pido algo visual, solo visual, sin refactors. Cuidado con lo que borrás.
- Regla obligatoria: toda funcionalidad la probás vos en el sandbox de punta a punta (vista previa brotes-sandbox, http://localhost:5180/sandbox, entrando con thiagowendler53@gmail.com y con los envíos apagados como en producción). Comprobá los números en cada pantalla que toca, siguiendo todas las relaciones (venta, mayorista, tienda, compras, listas), antes de subirla. Nada se pushea sin eso.
- Commits locales en español sin tildes, con la línea Co-Authored-By. Push solo cuando te lo pida. Después de subir, verificás que Vercel sirva lo mismo que el repo y que la tienda y la pantalla de ingreso del panel anden sin errores.
- Sin puertos abiertos raros: al cerrar el sandbox verificá puertos y procesos (el 5173 es de otro proyecto y no se toca) y nunca mates procesos de los MCP.
- No imprimas credenciales y nunca inicies sesión en el panel de producción (/admin). Producción solo de lectura, con scripts.
- Lo que toca plata (precios, costos, totales) va primero y claro, con números. Los números nunca pueden fallar.
- Textos para la clienta muy simples. Resúmenes para mí cortos, y sin asteriscos si son para copiar.

Cuando termines de leer, confirmame en pocas líneas que tenés el contexto y esperá: te explico lo que sigue en el próximo mensaje. No arranques nada por tu cuenta.
```
