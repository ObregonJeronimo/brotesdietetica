# Brotes Dietética — estado y pendientes

> Actualizado: 18/09/2026.
> No se publica: `.vercelignore` excluye todos los `*.md`.

**El software está terminado.** Lo que falta para entregar no es programar: es cargar
el negocio adentro y probarlo una vez de punta a punta.

| | |
|---|---|
| Código | terminado, desplegado, producción al día |
| Pruebas | 1875 en 55 suites (`npm test`) + 55 contra las reglas de verdad (`npm run test:reglas`) |
| Panel | 20 secciones cargando sin un solo error de consola |
| Infraestructura | reglas de Firestore y Storage, índices, 10 Cloud Functions, bot de Telegram |
| **Datos** | **1488 productos, 28 listas, 30 categorías.** Los 615 del catálogo original + los 873 de FRUTICOR-TODOS, migrados de YERCO el 07/09 (§1-bis A). **Ninguno en $0**: los 373 que faltaban se cargaron el 08/09 (§1-bis I) |
| Último deploy | al día. Vercel despliega solo con `git push origin main`; las functions y las reglas no cambiaron desde el 27/08 |

**Del 28/08 al 04/09 entraron 27 commits**, casi todos de Thiago: compras con lector de
código de barras, remitos, la pantalla de proveedores con lista a la izquierda y detalle a
la derecha, límite de stock bajo separado para envasado y suelto, exportaciones, dos
arreglos de seguridad en el borrado de archivos, y el Brandbook 2025 (paleta, tipografías y
logos). De acá salieron el rediseño de la barra de listas de proveedores y el arreglo de
sus contadores (§3, tanda 7).


## 0. LO QUE SIGUE, EN ORDEN (al 21/09/2026)

Sistema **entregado y en uso diario**. Esta lista es por donde seguir.

1. **Lectores de otras marcas** (§1-bis H) — ya no está bloqueado. Llegó la captura del
   lector de otra PC (22/09) y **no era la velocidad**: 13 dígitos a 16 ms —el umbral son
   40— y **ningún Enter**. Esa pistola no tiene sufijo configurado, y el panel solo
   procesaba el código dentro del `if (e.key === 'Enter')`, así que en esa PC no andaba
   nada, en silencio. Resuelto el 22/09: **cierre por silencio**, **Tab también como
   terminador** y **`e.code` en vez de `e.key`** para los dígitos. Lo que sigue acá es
   medir un lector más lento que 40 ms, si alguna vez aparece uno: hoy las dos pistolas
   medidas dan 16 ms, así que bajar el umbral sería programar contra algo que no se vio.
2. **Cargar los códigos de barras.** Hoy `codigoBarras` está cargado en **1 solo producto
   de 1.312**: el único escaneo que funciona es el de las etiquetas que imprime el local,
   que llevan el código interno. El lector ya busca en los dos campos y la validación
   cruzada ya está puesta (21/09), así que se pueden cargar sin miedo a choques.
3. **Ticket térmico después de la venta** (`SPEC-ROLES-TICKET.md` §B) — ✅ **HECHO** (21/09).
   - ✅ **El papel** (`admin-ticket.js`): `ticketDocumento(venta, cfg)` arma el
     comprobante con lo que quedó **guardado** en la venta -reimprimir una de marzo da el
     mismo papel que salió en marzo-, a granel muestra kg y `/kg`, el vuelto sale solo en
     efectivo, y el ancho 58/80 mm cambia el cuerpo de la letra.
     `pruebas/t-ticket.js`, 27 asertos.
   - ✅ **El diálogo** "¿Imprimir ticket?": sale al cerrar el modal de venta, con
     `Imprimir` enfocado -la venta se cierra con un Enter y el ticket sale con otro-,
     ←→ para elegir, `Esc` = no imprimir, y el foco no se escapa con Tab.
     **El Enter de la pistola NO lo contesta**: `admin-lector.js` ahora marca el evento
     cuando el Enter lo mandó una ráfaga (`enterDeRafaga()`) y `admin-dialogo.js` se
     niega a resolver con ése. Vale para **todos** los diálogos del panel, no solo el
     ticket: un lector apoyado sobre el gatillo tampoco puede contestar "¿Eliminar?".
     Y con un diálogo abierto, escanear ya no sigue de largo por debajo.
   - ✅ **Configuración → Impresión**: ancho (58/80), tipo de rollo, pie y qué hacer
     después de cada venta (preguntar / directo / no). Con el aviso de frente y con esas
     palabras: el navegador **no elige la impresora**, eso lo hace el cuadro de Windows;
     para que no aparezca en cada venta hay que dejar la térmica como predeterminada y
     abrir Chrome con `--kiosk-printing`, que es un paso de instalación en el local.
   - ✅ **Reimprimir** desde la lista de ventas (botón *Ticket* en cada venta), con los
     precios de **esa** venta y `logAction('imprimir', ...)`.
   - Pruebas: `pruebas/t-ticket-dialogo.js`, 39 asertos (17 de ellos fallan contra el
     commit anterior). Banco para verlo a mano: `pruebas/ticket-banco.html`.
   - **Pendiente chico**: el ticket no muestra vuelto en las ventas nuevas porque la
     venta no guarda **con cuánto paga** el cliente; el papel ya lo sabe imprimir si el
     campo aparece. Y el ticket sale en la venta minorista, no en la mayorista.
4. **Roles por empleado** (`SPEC-ROLES-TICKET.md` §A): tocan reglas, una Cloud Function y
   las 17 secciones. Después del ticket.
5. **Decidir qué pasa con la sección Etiquetas** (queda abierto desde el 21/09). La
   ficha del producto ya NO usa el código interno como código de barras, pero la
   sección **Etiquetas** sigue imprimiendo la etiqueta del local, que es un EAN-13
   derivado del código interno con prefijo `2`. No es lo mismo: es para ponerle una
   etiqueta escaneable a lo que **no trae ninguna** -lo que el local envasa-. Si se
   saca, hay dos consecuencias y conviene decidirlas a mano:
   - los **1.311 productos sin código de barras** se quedan sin etiqueta imprimible;
   - las etiquetas **ya pegadas en las bolsas** dejan de escanear, porque el lector las
     decodifica con `etiquetaProductoDe()`.
6. **Pago mixto en la venta MAYORISTA.** El minorista ya lo tiene (19/10); el modal
   mayorista (`ventaMayModal`) sigue guardando un solo medio. El núcleo ya está hecho y
   es retrocompatible -la caja y las estadísticas ya reparten-, así que es portar la UI
   y el guardado, no rehacer nada. Hoy no molesta: una mayorista de un solo medio se
   cuenta bien.
7. **Limpiar los 4 nombres repetidos que quedan en producción** (medido el 21/09).
   Dentro de la MISMA lista, o sea que casi seguro sobra uno: `PRODUCTO PRUEBA`
   (002022 y 002023, los de la prueba del dueño), y en FRUTICOR-TODOS
   `CACAO AMARGO CALIDAD EXTRA X 1 KG` (000093 y 001224),
   `CHIPS DE CHOCOLATE SEMIAMARGO X 500 GR` (001168 y 000112) y
   `AVENA INSTANTANEA X 5 KG` (000764 y 000059). Hay que mirar cuál tiene stock y
   ventas antes de borrar. El de dos listas distintas -`CANELONES`- se deja: es
   legítimo. El informe de repetidos del panel los muestra.
7. **34 productos del reporte viejo que Brotes no tiene** (§1-bis I).
8. **Poner una alerta de presupuesto de USD 5** en Google Cloud → Facturación. Firebase
   está en Blaze, **sin tope y sin ninguna alerta**.
9. **Revisar en qué plan está Vercel.** Hobby es *non-commercial only* y Brotes vende.
10. **Que el agrupamiento de gramajes ande** (§1-bis C): los datos están, el código no.
11. **Portar a YERCO** lo de §6. **YERCO se toca desde su propia sesión, no desde acá.**

### Para el chat DEFT (repo base y alta de clientes con banderas)

- **El panel no guarda quién carga cada producto.** No existe `creadoPor` ni `usuario` en
  los 1.312 documentos de `productos`; se buscó uno por uno. Por eso, para separar lo que
  cargó el comercio de lo que cargamos nosotros, hubo que deducirlo por el rango de
  código. El `historial` sí registra el mail de cada acción, pero eso obliga a un cruce.
  En el repo base, `creadoPor` en el producto tiene que venir de fábrica.
- **Ningún archivo compartido con YERCO es idéntico**, ni siquiera los de mismo tamaño.
  El análisis completo (qué módulo va a bandera, qué es dato del cliente, y por qué
  conviene que la base sea Brotes) está en la conversación del 18/09.
- **Un puerto por cliente en `dev-server.js`.** Brotes y YERCO usan los dos el 5173 por
  defecto: el 18/09 el banco terminó midiendo el panel equivocado sin avisar.

### 29/12/2026 · Solo local · Botones de código de barra

- En Productos, «Código de barra» y «Código de barra por peso» conservan sus acciones. Guía PDF de dos páginas con capturas del sandbox entregada aparte.
- Probados los dos accesos y la vista previa de Harina de Almendra (000011), 6 etiquetas en 1 hoja A4 de 24. Sin verificar el diálogo del sistema operativo, la impresora física ni el lector.
- Sintaxis, check y 5.482 pruebas en 115 suites sin fallas. Sandbox cerrado y puertos libres. Sin publicar.

### 29/12/2026 · Solo local · Búsqueda de productos en dos etapas

- Etapa 1 en ventas minoristas y mayoristas. Busca varias palabras en cualquier orden, admite fragmentos y tildes omitidas, y ordena antes de cortar en 25. Mantiene el lector, las etiquetas, los ocultos, los depurados y la separación de viandas.
- Etapa 2 en Productos, Compras a proveedores, Etiquetas, listas de precios y tienda. Se comparte `busqueda-productos.js`. La tienda conserva las variantes, el orden elegido y la tolerancia a errores comunes. Se eliminó el descarte general de palabras. «Con sal» admite «salado» y «sin sal» exige esa indicación en el nombre.
- Sandbox demo-brotes con seis productos ficticios. «mani con sal» dio tres visibles y un oculto que se mostró con Ver. «mani sin sal» dio dos. Por código de barras apareció solo Maní tostado salado. Una unidad dio $2.000 en minorista y $1.500 en mayorista, sin guardar las ventas. Se mantuvieron las 40 unidades por producto. Se revisaron también catálogo, compras, etiquetas, vistas previas de listas y carrito web de $2.000, luego vacío. La lista mayorista descartó correctamente los ejemplos por debajo del costo y con costo ficticio de $1.000 mostró los dos y los tres a $1.500.
- 37 pruebas nuevas. 5.478 pruebas en 114 suites, cero fallas. Pasaron node --check, npm run check y build. Sin errores en consola. Vista y emuladores cerrados, puertos libres. Sin pruebas de lector físico ni impresión en papel. Pendiente de autorización para publicar. Sin cambios en producción.

### 28/12/2026 · Solo local · Una sola ayuda de compra

- A pedido de Thiago se retiró la ayuda junto a las categorías en escritorio y sobre la grilla en móvil. El botón flotante verde oliva dice «¿Te ayudamos con tu compra?» y se minimiza con la X. Se mantienen el enlace del panel, el formulario y el pie.
- Sintaxis, check y 5.441 pruebas de 113 suites sin fallas. Se adaptaron las pruebas al retiro de la ayuda lateral y su minimización automática. En sandbox se revisaron 9 anchos de 320 a 1920 px, la frase en una línea a 320 px, Frutos secos → Almendras, el enlace sin enviar mensajes y la X. Sin errores de consola. Queda abierto para revisión. Sin publicar.

### 28/12/2026 · Solo local · Texto anterior del WhatsApp flotante

- Thiago pidió volver a «¡Hola! ¿Necesitás ayuda con tu compra?» y «¿Necesitás ayuda?» en celular. Se conserva el verde oliva. HTML idéntico al de 550ee17.
- Verificado en el sandbox a 390 y 1366 px con el mismo enlace y sin errores de consola. Sintaxis, check y 5.444 pruebas en 113 suites sin fallas. Sandbox abierto para revisión. Sin publicar.

### 28/12/2026 · Solo local · Color y texto del WhatsApp flotante

- Botón verde oliva con «¿Te damos una mano con tu pedido?» y versión corta para celular. Se mantienen el destino y el mensaje general.
- Sandbox abierto para Thiago. Revisados 320 y 1366 px, enlace del local y minimizar con teclado, sin mensajes enviados ni errores de consola. Sintaxis, check y 5.444 pruebas en 113 suites sin fallas. Sin publicar.

### 28/12/2026 · Solo local · WhatsApp fijo y colores de los botones

- Acceso fijo abajo a la derecha con consulta general al WhatsApp configurado en el panel. Se minimiza a un ícono con la X. En celular y tablet se compacta mientras está visible la ayuda del catálogo. Se oculta con el carrito, la ficha, la confirmación o el formulario de consultas abiertos. Ver mi carrito en miel claro y Hablar por WhatsApp en verde más claro.
- Sintaxis, npm run check y 5.443 pruebas de 113 suites sin fallas. En /sandbox/index se midieron 14 anchos entre 320 y 2560 px. Se revisaron los colores, el enlace y el texto sin enviar mensajes, desplazamiento, teclado, formulario, ficha de Almendras y carrito vacío. Sin errores de consola. Quedó abierto el sandbox para Thiago. Sin push ni escrituras en producción.

### 28/12/2026 · Solo local · Etapa 2 de la tienda de Santi

- Más ancho para Nosotros, ubicación, bloque de compra y pie. Mapa junto a los datos en escritorio y debajo en pantallas chicas. El pie usa 4, 2 o 1 columnas. Siguen los textos editables, el contador y los datos repetidos, a pedido de Thiago.
- Acceso a WhatsApp debajo de las categorías en escritorio y arriba de la grilla en celular y tablet. Se puede cerrar hasta recargar. Mensaje general sin asociar producto. Se mantienen el formulario y el contacto separado de Deft.
- Sandbox /sandbox/index con 29 categorías y configuración pública. Se corrigió una superposición con Agregar. Comprobados 20 anchos de 320 a 2560 px y horizontal a 844 × 390, sin desborde horizontal ni errores de consola. Frutos secos → Almendras, cierre por clic y teclado, menú, mapa, retorno al catálogo, apertura de carrito vacío, formulario y destinos de los cinco enlaces de WhatsApp del local. Sin enviar mensajes ni pedidos. Se conservan los textos y enlaces anteriores.
- Sintaxis, npm run check y 5.437 pruebas de 113 suites sin fallas tras adaptar la prueba de la columna lateral. Sin cambios de minificados. Pestaña y emuladores cerrados, puertos libres. Pendiente de revisión de Thiago. Sin publicar ni modificar producción.

### 28/12/2026 · Solo local · Etapa 1 del catálogo de Santi

- En tienda/vista.css, 2 columnas hasta 768 px, 3 hasta 1649 px y 4 desde 1650 px. Más espacio para fotos, menú, filtros, descripción y precios. Agregar marrón, cantidades verde oliva y agotados en beige. En anchos de hasta 1080 px el carrito conserva ícono y contador para que se lea el buscador.
- Sintaxis, npm run check y 5.431 pruebas de 113 suites sin fallas, incluidas 33 de t-tienda-vista.js. La hoja se sirve directamente. Sin cambios de minificados ni lógica de compra.
- En /sandbox/index con configuración pública y 29 categorías de muestra, 19 anchos entre 320 y 2560 px sin desborde de página ni errores de consola. Menú, promociones, búsqueda, orden, Frutos secos → Almendras, detalle, Avena sin stock y tope de 2 almendras ($8.400). Al quitar una quedaron $4.200, más semillas con 15 % de descuento ($2.380) y 250 g de castañas a $28.000/kg ($7.000), total $13.580. Se vació el carrito de prueba sin enviar pedido. Sesión, pestañas y sandbox cerrados, puertos libres.
- Pendiente de revisión de Thiago. Fondo, mapa, pie y WhatsApp siguen igual. Sin push, despliegue ni escrituras en producción.

### 28/12/2026 · Publicado y verificado · Foto principal de los productos

- Thiago pidió publicar con el local en actividad en esta ocasión. Se subieron b1f0e84 y 84ed34a a main. GitHub confirmó la revisión y Vercel sirvió los cuatro archivos públicos modificados y el inicio con HTTP 200 y contenido idéntico al commit.
- Se repitieron sintaxis, check, build sin diferencias y 5.426 pruebas de 113 suites sin fallas. En la tienda pública, Pepas La Francia muestra la imagen de las bolsas (399 × 501) en la tarjeta y al abrir el detalle. La flecha muestra la segunda foto (225 × 225). Pepas De Almendra seguía con el marcador, sin fotos adicionales en la consulta previa.
- Tienda y pantalla de ingreso sin errores, con el aviso ya conocido de persistencia de Firestore en la tienda. Sin sesión en el panel ni cambios de datos, reglas o funciones. Las pruebas de guardado del registro de abajo se hicieron solo en demo-brotes. Guardar el trabajo abierto antes de recargar el panel.

### 28/12/2026 · Solo local · Foto principal de los productos

- Santi informó el caso de las Pepas. Lectura pública de Pepas La Francia Membrillo, Batata Y Algarroba con default-product.svg en imagen y dos WebP diferentes en imagenesExtra. Ambas respondieron HTTP 206 a la consulta parcial. Entre los 427 productos con ese mismo marcador, dos visibles sin padre tenían fotos adicionales de Storage.
- La tienda y el panel reconocen la primera imagen real, sin migración. La ficha permite elegir «Usar como principal», conserva las otras y promueve la siguiente al quitar la primera. El carrito se actualiza al cargar el catálogo. Se mantiene la protección de Storage y se reintenta una vez con el permiso actualizado ante un rechazo.
- En demo-brotes se probaron Pepas La Francia y Pepas Almendra de muestra. Tarjeta, detalle, carrito, alta, reordenamiento antes y después de guardar, borrado de principal y reapertura. Precio $1.500, costo $1.000 y 20 unidades sin cambios en ambas. El primer ingreso simulado necesitó renovar la sesión para subir fotos. Se probó el reintento posterior con permisos simulados y las cargas normales en el navegador.
- Sintaxis, check, build y 5.426 pruebas de 113 suites sin fallas, incluidas 21 nuevas. Sandbox cerrado y puertos libres. Sin push, sin escrituras en producción y sin cambios de reglas.

### 21/12/2026 · Publicado y verificado · Portadas y SEO

- Tras el cierre confirmado por Thiago se subieron a main b555725, 3c12c4f y e73fbc5. GitHub confirmó e73fbc5. Los dos registros locales de abajo describen lo probado antes de esta publicación.
- Sintaxis de 10 scripts, check, build sin diferencias y 5.405 pruebas en 112 suites sin fallas. Vercel devolvió HTTP 200 y contenido coincidente con el commit en los 20 archivos públicos modificados, incluido el editor, la portada móvil, robots y el mapa del sitio.
- Producción en modo lectura. La tienda mostró 527 productos, 29 categorías, Manuel de Falla 6924 y el teléfono terminado en 4851. Portada de 1440 px en celular y de 2172 px en tablet y escritorio. Mayoristas, políticas y pantalla de ingreso correctas. Sin errores de consola, solo el aviso previo de persistencia de Firestore. Sin iniciar sesión, enviar pedidos, cambiar datos ni desplegar Firebase. El guardado de portadas se probó únicamente en demo-brotes.
- Pendientes previos. El número de respaldo termina en 2770. El posicionamiento y las vistas previas de terceros no se verificaron. Los puertos del sandbox quedaron libres.

### 21/12/2026 · Solo local · SEO de la tienda (etapa 2, puntos 1 a 3)

- Títulos, descripciones de retiro, enlaces canónicos y vistas previas para inicio, mayoristas y políticas. Sitemap y robots con el dominio de Vercel. Reseñas con noindex y control de las cabeceras existentes de admin, seed y setup. Jerarquía de títulos y portada WebP móvil de 115.996 bytes (original de 367.030), con prioridad para la foto de celular del Editor Web.
- Datos estructurados GroceryStore con dirección confirmada por Thiago (Manuel de Falla 6924), mapa, horarios del sitio, logo, foto, Instagram y teléfono del Editor Web. Al cambiar el dominio, revisar las tres páginas, robots, sitemap y pruebas. Quedan fuera panel SEO, Search Console y cambios en la ficha externa de Maps.
- Riesgo previo para revisar aparte. Si no carga siteContent y no hay caché, el contacto de respaldo de la tienda sigue terminado en 2770 y el actual en 4851. Sin incidentes comprobados. No se cambió el destino de pedidos.
- Sintaxis, check, build, minificados, XML, 5.405 pruebas en 112 suites con 0 fallas (28 de SEO). En demo-brotes a 390, 820 y 1366 px se revisaron portada y títulos. Almendras 250 g, una unidad a $4.200, retiro por $4.200 en la dirección correcta, sin confirmar el pedido. Mayoristas y políticas en bancos temporales conectados al emulador. Reseña sin enlace válido. Sin errores de consola. Se retiraron los bancos y se cerró el sandbox sin puertos ni procesos pendientes.
- Sin push ni cambios en producción. Falta comprobar la publicación y las vistas previas externas cuando Thiago autorice subirlo.

### 21/12/2026 · Solo local · Portadas de la tienda (etapa 1)

- En Editor Web → Administrar portadas se pueden subir fotos, definir ALT, ajustar el encuadre, cambiar textos y botón, ordenar, activar, programar por día de Córdoba y recuperar las tres bolsas. Foto y ALT de celular opcionales. Rotación automática opcional cada 7 segundos.
- Al guardar se controla la revisión y se modifica solo el campo `portadas` de `config/siteContent`. Las portadas ocultas o programadas siguen siendo datos públicos. Se conservaron los 32 campos anteriores en demo-brotes y al eliminar una portada de prueba se retiraron sus dos archivos del emulador.
- Sandbox con portada original, fotos de 268 y 8 KB, dos textos alternativos, validación de ALT y fechas, programación futura, reordenamiento, guardado, recarga, botón a Frutos secos, pausa y navegación. Se corrigió el salto de las categorías al cambiar de foto. Vistas a 320, 390, 820 y 1366 px sin errores de consola. Sin prueba táctil en teléfono físico.
- Sintaxis, check, build y 5.377 pruebas en 111 suites sin fallas, incluidas 21 de portadas. Vistas y emuladores cerrados, puertos libres. Sin push, despliegues, cambios de reglas ni escrituras en producción. Etapa 2 para decidir después. Se descartó la etapa 3.

### 16/12/2026 · Publicado y verificado · Pago por hora en Perfiles

- Alta y edición muestran el valor por hora, limitan los centavos a dos cifras y aplican el formato argentino al salir. Un ingreso rechazado avisa y bloquea el guardado hasta corregirlo. Sin cambios en el cálculo ni en Firebase de producción.
- En demo-brotes, Ana y Luz se guardaron a $3.500,23. Se probaron escritura, pegado, cancelación, recarga y cambio de Ana a $4.500,50. Solo tres tarifas válidas en el emulador. Con turnos simulados de 9 a 13:30 en Local y de 10 a 11 en Viandas, Estadísticas mantuvo la tarifa anterior y mostró 04:30:00 y $15.751,04.
- Sintaxis, npm run check y 5355 pruebas en 110 suites sin fallas. Formulario revisado a 320, 390, 820 y 1366 px y con letra al 125%. Sin errores de consola. Sandbox cerrado y puertos libres.
- Push autorizado de d925a25 a 3503ea9 en main tras repetir el build y las 5355 pruebas. GitHub confirmó el commit. Tras la transición, las 10 rutas de Vercel coincidieron con el commit en dos comprobaciones, incluidas /admin y admin-perfiles.js. La tienda cargó 29 categorías y productos. Sin errores de consola en tienda ni ingreso al panel. Perfiles se probó en el sandbox. Sin iniciar sesión en producción ni cambiar datos o reglas.
- Pendiente de baja prioridad por indicación de Thiago. A 320 px la barra superior del panel desborda a la derecha. Quedó sin cambios.

### 16/12/2026 · Publicada y verificada · Flor del logo en la portada

- Se corrigieron los tres rótulos de las bolsas en `tienda/portada.webp` usando el logo de la cabecera como referencia. Mismo encuadre de 2172 × 724, 367.030 bytes.
- En demo-brotes se revisaron 1366, 820 y 390 px. El recorte de celular conserva dos bolsas visibles. «Ver productos» lleva al catálogo. Sin errores de consola. Sandbox cerrado y puertos libres.
- Se agregó una prueba para detectar la vuelta de la foto anterior. Pasaron node --check, npm run check y 5334 pruebas en 110 suites, sin fallas.
- Tras repetir el build y las pruebas, se publicó 639f7e5..d925a25 en main. GitHub confirmó el commit. Las 12 rutas comprobadas en Vercel coincidieron con el commit, incluida la foto byte por byte. Se revisaron la tienda en 1366, 820 y 390 px y la pantalla de ingreso de /admin, sin errores de consola. Sin iniciar sesión ni modificar datos ni reglas.

### 16/12/2026 · Publicado y verificado · Tienda, proveedores, perfiles y sueldos

- Thiago confirmó el cierre del local y autorizó reglas de Firestore y push. Se comparó el conjunto activo con `8de73d1`, sin diferencias. Tras probar en el emulador, se desplegó solo `firestore:rules` en `brotesdietetica-2f78e`. Se consultó de nuevo el contenido activo y coincidió con el archivo revisado.
- Push `8de73d1..639f7e5` a main. GitHub confirmó ese commit. Vercel sirvió las 22 rutas comprobadas con el contenido del commit, normalizando CRLF en los textos. Quedaron publicados BP, BQ y la tienda adaptable. Las notas anteriores de «solo local» o «solo sandbox» describen las pruebas previas.
- Build, sintaxis, 5.333 pruebas en 110 suites y 104 pruebas de reglas sin fallas. Sandbox cerrado, sin procesos ni puertos residuales. En producción se comprobó la tienda en 320, 390, 820 y 1366 px con las 29 categorías y la primera página de 12 tarjetas, y solo el ingreso de /admin. Cero errores de consola. Aviso conocido sobre la caché de Firestore. Sin ingresar al panel real, crear pedidos, modificar datos ni otorgar permisos.
- Antes de cargar el primer perfil, recargar todas las pestañas del panel de Local y Viandas. Thiago habilita al encargado por correo de Google personal desde Perfiles. Quedan pendientes el control en equipos físicos y la edición de la nueva portada desde el panel.

### 16/12/2026 · Integración de la tienda para publicar

- `index.html` carga `tienda/vista.css` y `tienda/vista.js` junto con las tres imágenes del diseño aprobado. La portada usa el texto y la imagen de la propuesta. La edición de esa portada desde el panel queda pendiente. El catálogo y los precios siguen a cargo de app.js. Las muestras permanecen en sandbox, excluidas del sitio.
- La misma vista abre en `/sandbox/index` sin parámetros. Se verificaron la portada en 320, 390, 820 y 1366 px, las 29 categorías, Almendras dentro de Frutos secos y el ingreso al panel local, sin errores de consola. Build y 5.333 pruebas en 110 suites más las 104 de reglas sin fallas.
- Thiago confirmó que el local cerró y autorizó reglas de Firestore y push a main, sin tocar datos, permisos de cuentas ni funciones. Las reglas vigentes coincidían con `8de73d1`.

### 16/12/2026 · Celulares y tablets · SOLO SANDBOX

- En `/sandbox/index?vista=nueva` se compactaron portada y cabecera, con una fila de filtros deslizable hasta 991 px, subcategorías visibles y menú en dos columnas con poca altura. Se ajustaron controles táctiles, orden, pie, selector de gramos, carrito y confirmación. Al recargar con carrito guardado se vuelven a dibujar sus controles una vez disponible el stock. La tienda publicada sigue sin cambios.
- Probado en navegador con una copia temporal de los datos públicos de 662 productos y presentaciones (29 categorías y 35 subcategorías), con retiro. 22 tamaños de 320 a 1920 px, sin desborde lateral de página. En 820 px la primera fila pasó de 875 a 526 px desde arriba. Probados menú, Contacto, filtros de Almendras y Pistachos, orden al rotar, sesión y visitante.
- Pedido 6 en demo-brotes, retiro a $0. Almendra Non Pareil Mediana 250 g a $45.953/kg ($11.488) y un Hornito de Yeso ($10.500). Total guardado $21.988. Un solo descuento de stock, de 1.395 a 1.145 g y de 2 a 1 unidad. Al recargar y cambiar de 250 a 350 g y volver, $11.488, $16.084 y $11.488. Se retiró la ayuda temporal para Auth y simulación de WhatsApp. Sin mensajes externos.
- Sintaxis y chequeo del panel correctos, 5.333 pruebas en 110 suites sin fallas. Sandbox cerrado y puertos libres. Pendiente probar en equipos físicos, incluido el teclado en pantalla. No se probaron envíos ni WhatsApp real. Antes de publicar hay que integrar el rediseño, hoy excluido de Vercel.

### 16/12/2026 · Navegación por categorías · SOLO SANDBOX

- En `/sandbox/index?vista=nueva`, la fila de fotos se recorre con flechas o deslizando. «Ver todas» abre la lista alfabética con búsqueda por categoría o subcategoría, con o sin tildes. Reutiliza los filtros de la tienda.
- Consulta de solo lectura al catálogo público del 16/12. Se verificó la coincidencia de las 29 categorías y 35 subcategorías visibles. Fotos ilustrativas y productos ficticios. Para repetir la muestra en un emulador nuevo, ejecutar `node sandbox/tienda/categorias-demo.js` después de `node sandbox/tienda/muestras.js`. Las etiquetas de ejemplo son una copia de esa fecha, sin sincronización con producción.
- Probado en celular y escritorio con Almendras, Chía y Viandas. Sintaxis, `npm run check` y `npm test` correctos (5323 pruebas en 110 suites). Pendiente de opinión de Thiago.

### 16/12/2026 · Vista ancha de la tienda · SOLO SANDBOX, pendiente de opinión

- Thiago pidió recorrer una segunda versión antes de decidir. Nueva en http://localhost:5180/sandbox/index?vista=nueva
  y original en http://localhost:5180/sandbox/index. El panel sigue en http://localhost:5180/sandbox.
  Se deja abierto por pedido de Thiago. Al reiniciar, con el sandbox listo, correr una vez
  `node sandbox/tienda/muestras.js` para agregar los 12 productos de muestra solo al emulador demo-brotes.
- Solo firebase-config.sandbox.js carga sandbox/tienda/vista.css y vista.js si se pide esa variante.
  Portada baja, crudo, oliva y mostaza, navegación con buscador y chat, atajos fotográficos, grilla de
  2 a 6 columnas y Nosotros debajo del catálogo. Se reutilizan los filtros y el carrito del sitio.
- Portada, texto «Elegí lo que te hace bien» y orden de muestra son de presentación. Las fotos y los
  envases se generaron como ejemplos. Para una versión definitiva falta acordar las imágenes reales,
  el orden inicial y cómo editar la portada desde el panel. No se cambió la tienda pública ni sus minificados.
- Pruebas de navegador de 360 a 2560 px. Semillas y subcategorías, búsqueda, orden, panel de consultas,
  granola $4.600 × 2 = $9.200 y retiro del carrito, descuento de 15% sobre $2.800 = $2.380 y castañas
  de $28.000 el kilo a $7.000 por 250 g. Sin confirmar pedidos ni enviar mensajes. Sin errores de consola.
  Sintaxis y chequeo del panel bien. 5.317 pruebas en 110 suites, sin fallas.

### Proveedores, perfiles y sueldos · 16/12/2026 · SOLO LOCAL

- **BP y BQ** de §1-bis. Panel y reglas locales de Firestore. Thiago autorizó editar y probar en demo-brotes.
  Producción sigue en 8de73d1. Sin push, deploy, migración ni permisos creados en la base real.
- Pasaron 5.306 pruebas en 109 suites, 104 de reglas en el emulador, la sintaxis y el chequeo del panel.
  Recorrido en sandbox con la cuenta emulada de Thiago, sin envíos, escritorio y celular. Se cerró todo.
- Al publicar con autorización, coordinar con el local. Revisar el diff contra las reglas vigentes, publicar
  primero las reglas, después el panel y recargar todas las pestañas antes de crear el primer perfil.
  El panel nuevo necesita poder leer el directorio y el viejo no sabe pedir el nombre.

### Reglas para Codex · 16/12/2026 (local)

- Thiago pidió que Codex retome el contexto y respete las reglas de trabajo de Claude en cada conversación.
  Quedaron en `AGENTS.md`, en la raíz, con la firma de coautor adaptada a Codex.
- Solo documentación. Se revisaron las referencias y el diff. No corresponde correr pruebas funcionales ni levantar el sandbox.

### Subido a producción el 11/12/2026 (push `56301b3..8de73d1`, verificado)

- Thiago: "genial, pushea todo a produccion". Sube BN (la tienda con otra cara, con el verde más claro) y BO (el presupuesto en Productos), con
  sus docs y las del 27/11 y 09/12: 10 commits. Tienda y panel; sin reglas, funciones ni datos.
- Antes: remoto sin cambios, build sin diferencias, check bien, suite 5265 con 0 fallas. La tienda se miró en el sandbox con el
  `config/siteContent` de producción (copiado al emulador). **Apareció ahí**: `config/factura` tiene el teléfono viejo (351 687 2770, de
  agosto) y el comercio usa 351 7534851 (Editor Web, 23/11). El presupuesto iba a salir con el viejo: ahora usa el de la tienda
  (`8de73d1`). La **Factura sigue con el viejo**: lo corrige la clienta en Factura (es un dato, no se tocó). Sandbox cerrado con puertos verificados.
- Verificado: Vercel = repo (12 archivos por huella; los .md dan 404); la tienda carga 661 productos sin errores, 51 novedades, 0
  promociones, el mapa con el pin en el 6924 y el teléfono bueno; la pantalla de ingreso del panel sin errores y sin iniciar sesión, con
  "Presupuesto" en Productos y no en las ventas.
- Visto de paso: "La Herbolaria Artemisa" está visible sin precio ($0; en la tienda no se puede comprar). Que la clienta lo cargue.
- Falta: avisarle a la clienta (+F5).

### Hecho el 11/12 (subido el 11/12, commits `19c3be2` y `4e7439a`)

- **Presupuesto en PDF, en Productos** (pedido de Thiago): botón "Presupuesto" al lado de "Exportar PDF M". Se buscan productos, se ponen
  cantidades y baja un PDF; no registra nada. Primero se hizo en la venta y pidió pasarlo a Productos: las dos ventas quedaron como
  estaban. Probado en el sandbox; suite 5262, 0 fallas. Detalle en §1-bis BO. Falta: push cuando Thiago avise (junto con lo del 09/12) y
  avisarle a la clienta (+F5).
- **Descartado** (Thiago, 11/12): subir los productos solos al catálogo de WhatsApp Business. No se hizo nada.

### Hecho el 09/12 (subido el 11/12, commit `7cae244`)

- **La tienda con otra cara** (pedido de Thiago): categorías en una columna a la izquierda y productos más grandes, filtros
  Novedades y Promociones, sin Opiniones, "Encontranos acá" con el mapa (Manuel de Falla 6924), letra a 17 px y la paleta "Bosque y
  oro". Probado en el sandbox; suite 5204, 0 fallas. Detalle en §1-bis BN. Falta: que Thiago lo vea (el sandbox quedó abierto), push
  con su OK, y avisarle a la clienta (+F5).

### Descartado el 09/12: Seleccionados del mes y la letra más grande de la tienda

- Hecho y probado en el sandbox el 04/12 (franja "Seleccionados del mes" en la tienda con su apartado en el panel, y la letra de la
  tienda de 16 a 17 px salvo el título del inicio). Thiago, 09/12: "borrá todo lo nuevo que acabamos de hacer, que el cliente al final no
  quiere eso". Nunca se subió y no se escribió nada en producción. Se sacaron los dos commits locales (`68a2623` y su doc `60d3964`) y
  main volvió a `ad9842f`; quedaron guardados en la rama local `respaldo/seleccionados-del-mes` por si algún día se quieren recuperar.

### Subido a producción el 27/11/2026 (push `f6403c0..56301b3`, verificado)

- Thiago: "hace solo el 1" (subirlo; con la clienta usando el sistema, después de preguntar si era seguro: solo panel, sin tienda, reglas,
  funciones ni datos; lo abierto sigue con la versión vieja hasta F5). Sube BL (`041cb47`), su doc (`56301b3`) y la doc de la subida del
  25/11 (`ce3d53d`): 3 commits.
- Antes: remoto sin cambios nuevos, `npm run check` bien, suite 5163 con 0 fallas, sandbox cerrado con los puertos verificados.
- Verificado: Vercel sirve lo mismo que el repo (6 archivos por huella y /admin con el CSS nuevo; los .md dan 404); la tienda carga 710
  productos sin errores; la pantalla de ingreso del panel carga sin errores y sin iniciar sesión, con `varOcultarUna` y el ojito nuevo.
- **Los 13 productos con bolsas sueltas los arregla la clienta** (Thiago, 27/11): el ojito dos veces en cada uno. No se escribe nada en
  producción. Falta avisarle (+F5).

### Hecho el 27/11 (subido el 27/11)

- **Ocultar todas las bolsas de un producto, o cada una por separado** (pedido de la clienta, Almendra Carmel): el ojito de la fila
  pregunta "Ocultar todas" / "Elegir cuáles"; cada bolsa del panel tiene su ojito. Probado en el sandbox; suite 5163, 0 fallas.
  Detalle en §1-bis BL. Falta: push con OK de Thiago, avisarle a la clienta (+F5) y los 13 productos que ya están así.

### Subido a producción el 25/11/2026 (push `e3c9127..f6403c0`, verificado)

- Thiago: "dale subilo entonces" (con la clienta usando el sistema; antes preguntó si era seguro: solo panel, sin tienda, reglas,
  funciones ni datos; lo abierto sigue con la versión vieja hasta F5). Sube BK, los filtros del depurador (`1795e84`), su doc
  (`f6403c0`) y la doc de la subida del 19/11 (`27d9039`): 3 commits.
- Antes: remoto sin cambios nuevos, `npm run check` bien, suite 5140 con 0 fallas, sandbox cerrado con los puertos verificados.
- Verificado: Vercel sirve lo mismo que el repo (6 archivos por huella y /admin con la barra de filtros; los .md dan 404); la tienda
  carga 710 productos sin errores; la pantalla de ingreso del panel carga sin errores y sin iniciar sesión, con las funciones nuevas.
- Falta avisarle a la clienta (+F5, cuando no esté en medio de una venta).

### Hecho el 25/11 (subido el 25/11)

- **Filtros en Depuración de productos** (pedido de Thiago): nombre o código, categoría, subcategoría y proveedor, arriba de las
  dos tablas. Probado en el sandbox; suite 5140, 0 fallas. Detalle en §1-bis BK. Falta: push con OK de Thiago y avisarle a la
  clienta (+F5).

### Subido a producción el 19/11/2026 (push `b9e8cea..e3c9127`, verificado)

- Thiago: "sí, dale, subilo" (con la clienta usando el sistema: solo cambia el panel; lo que tiene abierto sigue con la versión
  vieja hasta F5, y el panel no se guarda en caché). Sube BJ, el precio de la ficha que se puede escribir, el de mostrador y el
  mayorista, con sus cartelitos (`e784a7a`, `844ef98`), sus docs y la doc de la subida del 18/11: 5 commits. Solo panel; sin
  tienda, reglas, funciones ni datos.
- Antes: `npm run check` bien, suite 5111 con 0 fallas, sandbox cerrado con los puertos y procesos verificados.
- Verificado: Vercel sirve lo mismo que el repo (11 archivos por huella y /admin, con `admin-precio-ficha.js` y sin caché); la tienda
  carga 694 productos sin errores; la pantalla de ingreso del panel carga sin errores y sin iniciar sesión, con las funciones nuevas.
- Falta avisarle a la clienta (+F5, cuando termine la venta que esté haciendo).

### Subido a producción el 18/11/2026 (push `57e0c1b..b9e8cea`, verificado)

- Thiago: "cerrá el sandbox, comprobá que todo esté OK y pusheá todo a producción". Sube BE (logo sin foto), BF (colores), BG
  (mínimo solo para envío), BH (etiqueta con peso) y BI (lista de precios con filtros), con sus docs: 11 commits. Panel y tienda;
  sin reglas, funciones ni datos.
- Antes: remoto sin cambios nuevos, `npm run build` sin diferencias, `npm run check` bien, suite 5017 con 0 fallas, sandbox cerrado
  con los puertos verificados.
- Verificado: Vercel sirve lo mismo que el repo (12 archivos por huella y /admin); la tienda carga 697 productos sin errores, con la
  regla nueva (el carrito dice "Confirmar", el retiro sin mínimo) y el logo en los que no tienen foto; la pantalla de ingreso del
  panel carga sin errores y sin iniciar sesión, con los botones y ventanas nuevos.
- **Desde ahora el retiro no tiene mínimo.** Los envíos siguen apagados (`haceEnvios: false`): prenderlos es un dato (la clienta en
  Configuración de pedidos, o yo con OK), revisando el costo ($2.000) y el envío gratis.
- Falta avisarle a la clienta (+F5) y probar la etiqueta con peso con la impresora y la pistola del local.

### Hecho el 18/11 (subido el 18/11)

- **La lista de precios en PDF con filtros** (audio de la clienta: quería exportar solo las tartas y le salía todo): "Exportar
  PDF" y "Exportar PDF M" abren una ventana con categoría, subcategoría, proveedor y nombre. Probado en el sandbox; suite 5017,
  0 fallas. Ver §1-bis BI. Visto de paso en producción: a "LECHE DE COCO EN POLVO x 1 Kg" le quedó el precio en $0 el 18/11
  a las 13:15 (antes $32.000): que la clienta lo revise (no se tocó).

### Hecho el 17/11 (subido el 18/11)

- **Etiqueta para bolsita con peso** (pedido del comercio): botón "Etiqueta con peso" en Productos. La etiqueta lleva el
  producto, los gramos, el precio y la fecha; al escanearla entra a la venta con esos gramos, sin preguntar, y se cobra
  con la misma cuenta que si se tipearan. Probado en el sandbox; suite 4987, 0 fallas. Ver §1-bis BH.

### Hecho el 16/11 (subido el 18/11)

- **El logo de Brotes en los productos sin foto** (tienda, pedido de la clienta): tarjeta, ventana del producto y carrito. Ver §1-bis BE.
- **Colores del sistema** (panel, pedido de la clienta: "la escala de grises confunde"): Normal, Alto contraste y Personalizar
  (fondo, bordes, letra gris, color de lo elegido, renglón bajo el mouse). Ver §1-bis BF.
- **El mínimo de compra solo para el envío** (tienda, pedido de la clienta): retiro sin mínimo. Ver §1-bis BG.
- Probado en el sandbox; suite 4929, 0 fallas. Falta: que Thiago vea los colores, push con su OK, y prender los envíos en
  producción (lo hace la clienta desde Configuración de pedidos, o yo con OK).

### Hecho el 10/11

- **El tamaño de la letra del panel** (pedido de la clienta): en Configuración, "Cambiar tamaño de fuente del sistema" con 100%
  (como siempre), 125%, 150% y 200% (el 250% se sacó); se guarda en cada computadora, al cambiarlo se confirma (el 200% avisa que
  es muy grande) y se recarga el panel, y después pregunta "¿Mantener?" con 15 segundos: si no se acepta, vuelve solo al de antes.
  Con 100% el panel queda exactamente igual. Probado en el sandbox (una venta real al 150% con caja y stock, y los tres caminos de
  la pregunta) y subido el 10/11 (push hasta `57e0c1b`, verificado). Falta avisarle a la clienta (+F5). Ver §1-bis BD.

### Hecho el 05/11

- **"Missing or insufficient permissions" al vender** (la clienta, 12:03 a 12:21): se le cerró la sesión con una venta abierta y
  la ventana quedó encima de la pantalla de ingreso. No fue Firebase ni el código; no se guardó nada a medias. Arreglado en el
  panel (la pantalla de ingreso tapa todo y lo dice), probado en el sandbox y subido el 05/11 (push hasta `d8dd97f`, verificado).
  Ver §1-bis BC.

### Hecho el 29/10

- **Exportar Costos con un reporte para comparar costos** (pedido de la clienta): filtros por categoría, subcategoría,
  proveedor y nombre, en PDF por familia o Excel; la planilla de siempre sigue igual. Probado en el sandbox y subido (push hasta
  `e821b07`, verificado); falta avisarle a la clienta (+F5). Ver §1-bis BA.
- **Las lecturas de la base**: el sandbox ya no lee producción al levantarlo (A) y guardar una venta lee solo esa venta en vez
  de releer el mes (B). Probado en el sandbox y subido (B; A es solo del sandbox). Esperan a Thiago C, D y E. Ver §1-bis BB.

### Hecho el 22/10

- **La lista de GR cargada en producción**: 114 productos (306 fichas con sus bolsas) en el proveedor
  "GR - DISTRIBUIDORA (FR. SC)", con 65%, sin mayorista, stock 0 y visibles; probado entero en el sandbox antes. Ver §1-bis AZ.

### Hecho el 19/10

- **Pago mixto: una venta se puede cobrar con hasta cuatro medios.** La venta suma un
  campo `pagos` y **se conservan** `medioPago` / `medioPagoKey` -con varios valen
  `Mixto` / `mixto`-. **No se migró ni se tocó ninguna venta ya guardada**: el campo
  nuevo lo escriben solo las ventas nuevas, y `pagosDeVenta()` le devuelve a una venta
  vieja un renglón con su total, así que para el que suma plata es idéntica a antes.
  **El hueco que importaba:** el arqueo hace
  `esperado = montoInicial + porMedio.efectivo + ingresos - egresos`, o sea que espera en
  el cajón **solo el efectivo**. Una venta mixta de $10.000 contada entera como efectivo
  hacía que la caja pidiera $10.000 con $6.000 adentro: un **faltante de $4.000
  inventado**, todos los días. Ahora reparte, y como `calcularTotalesCaja(k)` es la misma
  para las dos cajas, **vale igual para la del local y la de viandas**.
  También reparten las **estadísticas** (sobre el neto, proporcional, con el último
  absorbiendo el resto para que no se escape un peso) y el **fiado**, que ahora puede ser
  *parte* de una venta: `_esFiadoImpago()` sigue descartando lo ya cobrado (`ccPagado`) y
  `_montoFiadoImpago()` suma solo la parte fiada.
  **El ticket** imprime un renglón por medio y el **vuelto va contra la parte en
  efectivo**: con $6.000 en efectivo y $4.000 transferidos, pagar con $10.000 devuelve
  $4.000 y no $0. El ticket del **pedido partido** junta los pagos de las dos ventas
  sumando por medio.
  **En pantalla** sigue siendo un `<select>` por defecto; *Dividir el pago* abre los
  renglones y **el último se queda con lo que falta**, así se tipea un número y no dos.
  No deja guardar si no cuadra, y dice cuánto falta o sobra.
  `pruebas/t-pago-mixto.js`, 115 asertos. Bancos: `pruebas/pago-mixto-banco.html` y
  `pruebas/venta-caja-banco.html`.
  **Recorrido entero en el sandbox** (`npm run sandbox`, emulador, proyecto `demo-brotes`,
  cero contacto con la base de la clienta): abrir caja $5.000 → venta mixta de $6.400
  ($4.000 efectivo + $2.400 transferencia) → la caja dice *en efectivo $4.000*,
  *tarjeta/transferencia $2.400* y *debería haber $9.000* → el detalle muestra
  "Efectivo $4.000 + Transferencia $2.400" → cierre contando $9.000: **caja exacta,
  diferencia $0**, y el comprobante del arqueo sale con el desglose.
  Eso es lo que hay que repetir si se toca algo de esto: el sandbox es la forma de
  probar el flujo completo sin tocar datos reales.
  **Queda afuera a propósito** la venta **mayorista**, que es otro modal (punto 6).

### Hecho el 22/09

- **La pistola de otra PC no hacía funcionar nada** y el motivo no era el esperado: no
  manda **Enter**. Medido con `pruebas/lector-diagnostico.html`. Tres cambios en
  `admin-lector.js`, los tres aditivos —con una pistola que sí manda Enter no cambia
  absolutamente nada—:
  - **Cierre por silencio**: si venían teclas en ráfaga y después pasan 60 ms sin nada,
    eso ya fue una máquina. Sin terminador se exige más —**6 dígitos y solo dígitos**—
    porque no hay Enter que confirme.
  - **Tab también cierra la lectura**, que es el otro sufijo común. Solo si hay ráfaga
    en curso: un Tab suelto sigue navegando el formulario.
  - **`e.code` en vez de `e.key`** para los dígitos: es la tecla **física**, no depende de
    la distribución de teclado de Windows. Con Shift no se usa, porque ahí el símbolo es
    a propósito.
  Trampa cubierta: una **tecla mantenida** apretada se repite cada ~30 ms —una ráfaga
  metronómica perfecta— y entraría como escaneo; se descarta con `e.repeat`.
  `pruebas/t-lector-sin-enter.js`, 22 asertos, con la captura real tecla por tecla.
  Verificado además con eventos de teclado **reales** en el navegador.
- El **diagnóstico** ahora registra las teclas con Ctrl/Alt en vez de tirarlas (una
  pistola en otra distribución era invisible para él, igual que para el panel), muestra
  **con qué termina** la lectura y entiende el cierre por silencio.

### Pendiente para Deft

- **Calibración del lector en el panel** (Configuración → Lector): escanear una vez y que
  el panel **mida y guarde** el perfil de esa pistola —velocidad, terminador, prefijo— en
  `config/lector`. Es lo que ya hace `lector-diagnostico.html`, movido adentro y
  guardado. Deja de ser heurística y pasa a ser un paso de instalación de 20 segundos
  por cliente, con resultado visible. Conviene guardar **también el prefijo**: es el
  mismo trabajo y abre el modo exacto para quien configure la pistola bien.
- **Los códigos de sufijo Enter de los modelos comunes**, en el manual de puesta en
  marcha. Aunque el panel tolere que no venga, configurar la pistola sigue siendo lo más
  confiable y es gratis.

### Hecho el 21/09

- **Dos productos podían tener el mismo nombre interno** y el panel no decía nada
  (lo encontró el dueño cargando uno desde una venta). Quedaban dos fichas para lo
  mismo -dos precios, dos stocks, dos lugares donde tocar cuando cambia el costo- y el
  buscador del modal de venta busca **por nombre**, así que en el mostrador salen dos
  renglones idénticos y se elige a ciegas.
  **No se bloquea a secas**, porque medido en producción (solo lectura, 1.313 productos)
  hay 5 grupos repetidos: 4 en la misma lista y 1 entre listas distintas -CANELONES-,
  que es legítimo, porque al mismo producto se le puede comprar a dos proveedores.
  Entonces: **misma lista** no se guarda y se dice con cuál choca; **otra lista** se
  pregunta y se puede seguir; y el que **ya venía repetido** se guarda avisando, porque
  si no los tres que hoy están repetidos (CACAO AMARGO, CHIPS DE CHOCOLATE, AVENA
  INSTANTANEA) no se podrían ni editar para corregirles el precio. Renombrar uno
  *sobre* otro que ya existe sí se bloquea.
  Además avisa **en vivo** debajo del campo, como ya hacía el código. Mismo criterio
  que el informe de repetidos (`claveProducto`), así los dos dicen lo mismo.
  `pruebas/t-nombre-repetido.js`, 39 asertos.
  **Quedan 4 repetidos en producción para limpiar a mano** (ver punto 6).
- **Crear un producto en el medio de una venta abre la ficha DETRÁS de la venta**
  (lo probó el dueño escaneando de verdad). Todos los `.modal-overlay` comparten
  `z-index: 200`, así que desempata el orden del HTML, y ahí `productModal` está
  **antes** que `ventaModal`: la venta pinta encima y parecía que el botón no hacía
  nada. Ahora la ficha se **levanta** cuando se abre sobre una venta, una venta
  mayorista o una compra; **no se cambia de sección** -al cerrarla se vuelve a la venta,
  que sigue ahí-; y al guardar, **el producto entra solo** a lo que estaba abierto, sin
  el paso de volver a escanear. `closeModal()` devuelve la ficha a su nivel y olvida el
  destino, por si se canceló.
  `pruebas/t-crear-desde-venta.js`, 27 asertos (18 fallan contra el commit anterior).
  Banco: `pruebas/capas-banco.html`, que le pregunta al navegador cuál de los dos
  modales está adelante -antes: la venta; ahora: la ficha-.
- **El preview de la ficha mostraba el código interno como si fuera el código de
  barras.** Un producto con código `002022` y el campo de barras vacío dibujaba el
  símbolo `2000000020228` -el EAN que el sistema deriva del interno-, así que los 1.311
  productos sin código de barras aparentaban tener uno; y al cargar el de verdad el
  dibujo **no cambiaba**, porque dependía del otro campo. Ahora el símbolo sale de
  `codigoBarras` y de nada más (`codigoBarrasDe()`): sin él se ven **trece ceros** y no
  se puede imprimir. Se redibuja al escribirlo, al escanear el envase con la ficha
  abierta y al abrir la ficha. Un código cuyo verificador no cierra se ve pero tampoco
  se deja imprimir, porque ninguna pistola lo lee.
  **No hubo que tocar ningún dato**: el preview se calcula, no se guarda, así que el
  arreglo vale para los 1.312 productos de una vez.
  `pruebas/t-codigo-barras-ficha.js`, 38 asertos (30 fallan contra el commit anterior).
  Banco: `pruebas/codigo-barras-banco.html`.
- **Ticket térmico, completo** (`admin-ticket.js`): el papel, la pregunta después de
  cobrar, Configuración → Impresión y el reimprimir desde la lista de ventas. Ver el
  punto 3 de arriba. De paso quedó arreglado algo que era del panel entero y no del
  ticket: **la pistola podía contestar cualquier diálogo**. El Enter de una ráfaga llega
  a la página igual que el de una persona, y `stopPropagation()` no frena a los otros
  handlers del mismo `document`; ahora el lector marca el evento y el diálogo se niega.
- **Datos, en producción** (solo lista `FRUTICOR-TODOS`, 720 documentos, con respaldo):
  656 productos al **65% de ganancia** mínima -578 con precio recalculado, y **78 con
  costo $0 a los que NO se les tocó el precio**, porque el reporte viejo traía precio de
  venta y no costo-, y **468 ocultados** por tener código mayor a `000684`, que es donde
  termina el reporte de Zoo Logic. Los **168 códigos propios** que viven en esa lista y
  los **35 que cargó el comercio** quedaron intactos.
- **La Arveja duplicada**: `57` y `000057` eran el mismo producto; el stock pasó al
  `000057` y el otro se borró.
- **Merge con origin**: las dos ramas venían de `de24553` (07/09). Se tomó origin como
  base y se re-aplicaron encima los cambios locales.

---

**Costos, medido el 14/09:** hoy **$0**. El gasto escala con las visitas a la tienda, porque
cada visita baja el catálogo entero (~1.500 lecturas, con caché de 3 minutos). Límite gratis:
50.000 lecturas/día; el peor día del mes fueron 50.505. Estimado: ~80 visitas/día ≈ USD 1/mes,
~300 ≈ USD 6, ~1.000 ≈ USD 20. Si alguna vez pasa las ~100 visitas diarias, el arreglo barato
es servir el catálogo desde **un solo documento** en vez de 1.491.

---

## 1. Lo que bloquea la entrega

### a) ~~Probar un pedido web desde una cuenta que NO sea admin~~ · **HECHO** (27/08/2026)

> **El pedido #00001 entró en producción**, desde `elhacker0920@gmail.com`, que no es admin.
> Era el bloqueante más importante de todo el proyecto: el camino del cliente nunca se
> había ejecutado de verdad, ni una vez.
>
> | verificación | resultado |
> |---|---|
> | número | **#00001** — el primero de verdad (el contador fósil se había limpiado antes) |
> | `origen` · `clienteAuthUid` | `web` · puesto (la regla de la tanda 3 lo exige) |
> | entrega | `retiro`, `envio: 0`, `direccion: null` — exactamente lo que predice `t-sin-envios.js` con `haceEnvios:false` |
> | total | $80.500 = 35 × $2.300 |
> | `stockDescontado` | **true** — `descontarStockPedido` corrió |
> | `subtotalCatalogo` | 80.500 con `diferenciaCatalogo: 0` y **sin** chapa de "revisar precio" |
> | `stockFaltante` · `itemsDesconocidos` | null · null |
> | stock | **206 → 171**, exactamente −35 |
> | aviso de Telegram | llegó |
>
> Lo que este pedido **no** ejerció, por tenerlo apagado: dirección, envío y cupón. Los tres
> están cubiertos por pruebas y se verificaron contra el emulador (tandas 4 y 5).

#### Lo que costó, y la lección



Hay **0 pedidos** en la base: el camino más crítico de toda la app —que un cliente
compre— nunca se ejecutó de verdad, ni una vez.

Importa más de lo que parece. El bug más grave que encontramos en toda la revisión
era justamente ahí: el checkout escribía en `/productos`, que las reglas sólo
permiten a admins, así que **todo pedido web fallaba en silencio** — todos numerados
1, sin descontar stock, y marcados como si hubiera salido bien. Se había escapado
porque el checkout siempre se probó con una cuenta de admin, que tiene permisos que
un cliente no tiene.

**Lo que ya se puede dar por verificado sin hacer el pedido.** `npm run test:reglas`
levanta el emulador de Firestore con las reglas reales y ejecuta cada operación del
camino de compra con la identidad de un cliente común: el primer pedido de la base
con `pedidosCount` inexistente, el objeto exacto que arma `app.js`, envío, cupón,
Mis Pedidos, reseñas. 55 asertos, todos verdes. Lo que **no** puede verificar es lo
que pasa del lado de las Cloud Functions y de Google Auth.

La tanda 4 (§3) agregó la otra mitad: **con 0 pedidos, el lado del comercio tampoco
corrió nunca**. Cuando entre el primero, el panel lo va a dibujar por primera vez en su
vida, y ahí había cuatro cosas rotas —entre ellas que la dirección del envío no se veía
en ninguna pantalla—. La tanda 5 encontró ocho más, del mismo lado. Todas arregladas y
probadas, pero **falta desplegarlas**.

**Lo que YA se verificó de punta a punta (contra el emulador, no contra producción).**
Se levantaron Firestore + Auth + las 10 functions reales con las reglas de verdad, se
compró desde la tienda con una cuenta que **no** es admin, y después se abrió el panel
con la cuenta del dueño. Medido:

| | |
|---|---|
| pedido | **#2** correlativo (no 1), con `clienteAuthUid` puesto |
| granel en el resumen del checkout | `300 g … $5.400` (antes: `x300 … $5.400.000`) |
| dirección y notas | guardadas, **y visibles en el modal del panel** |
| envío $2.000 → total | $34.800 |
| `stockDescontado` | `true`; stock 5.000 → **4.700 g** (−300 g, no −300.000) |
| `subtotalCatalogo` | 32.800 con `diferenciaCatalogo: 0` (no lo marcó sospechoso) |
| candado del doble login | `clientesAuthCount` subió **exactamente 1** (6 → 7) |
| ticket térmico · factura A4 · listado | `300 g` y `$18.000/kg`, subtotal $5.400 en los tres |
| conversión a venta | envío **$2.000** aunque la tarifa del día fuera $3.000 |
| `repetirPedido` con la forma de venta cambiada | *"Omitidos: Nueces mariposa (cambió la forma de venta)"* |

**Lo que falta y no se puede hacer desde acá:** el pedido real **en producción**, que
necesita iniciar sesión con una cuenta de Google de verdad. Antes de hacerlo, acordate de
que hoy `haceEnvios` está en **false** (§1b): si querés probar la dirección en el panel,
prendelo desde **Editor Web → Pedidos y envío**.

Cómo cerrarlo: anotá el stock de un producto, compralo desde la tienda con otra
cuenta de Google, y confirmá que el pedido queda con número correlativo (**va a ser el #2**,
§1b), que el stock baja, y —si es con envío— que en el panel se ve la dirección. Si podés,
metele un producto **a granel** al pedido: es lo que menos kilometraje tiene.

```bash
firebase functions:log --only descontarStockPedido
```

**El contador de clientes se rompió por creerle a este archivo en vez de medir.** Esta tabla
decía `clientesAuth: 0`, y sobre eso se puso `clientesAuthCount` en 0. **Había 4 documentos**,
con `clienteId` 1, 4, 5 y 6: el próximo cliente habría recibido el 2, después el 3, y el
siguiente **habría chocado con el 4**. Se corrigió dejando el contador en **6**, que es el más
alto que existe, así el próximo es el 7.

La colección no se puede leer sin sesión de admin —por eso el chequeo por API pública decía
`PERMISSION_DENIED` y se completó con lo que decía el documento— pero el token de admin
estaba a mano. **Antes de tocar un contador hay que contar los documentos, no leer el
contador ni este archivo.**

### b) ~~Cargar el catálogo~~ · **HECHO**

Entró entre el 28/08 y el 04/09: **611 productos, 27 listas de proveedor, 30 categorías**.
Era el último bloqueante de la entrega. La tabla de abajo quedó de cuando había un solo
producto; se deja como referencia de cómo se verifica el estado por API.

Estado de la base **cuando se escribió esa tabla** (27/08), no el de hoy:

| colección | cuántos |
|---|---|
| productos | **1** — *Semillas Chía*, ya con `codigo: P-0002` y `tipoVenta: unidad`. El *"Producto de ejemplo"* del setup se borró el 27/08/2026 (respaldo del documento en el scratchpad de esa sesión, por si hiciera falta) |
| categorías | **0** |
| pedidos · ventas · cupones · clientesAuth | 0 |
| listas | 1 (FRUTICOR) |

Y los documentos de `config`, que no son colecciones pero deciden lo que ve el cliente:

| documento | valor | por qué importa |
|---|---|---|
| `config/pedidos` | **`haceEnvios: false`** | **decisión tomada: Brotes no hace envíos** (§2.5). No está hardcodeado: se prende desde **Editor Web → Pedidos y envío** el día que quieran. Mientras esté apagado, ningún pedido trae dirección ni cobra flete |
| `config/pedidosCount` | `{count: 0}` | puesto en 0 el 27/08/2026, con 0 pedidos en la base. Traía un `1` fósil de los intentos que fallaban en silencio antes de la tanda 2, que habría hecho que el primer pedido real fuera el #2. **Ahora el primero es el #1** |
| `config/ventasCount` | `{count: 0}` | mismo fósil (traía 2), misma limpieza |
| `config/clientesAuthCount` | `{count: 0}` | mismo fósil (traía 6) |

> **Los contadores ya no se tocan a mano.** Hay un botón en **Configuración → Numeración**
> que los corrige solo: cuenta los documentos y deja cada contador en el número **más alto
> que existe de verdad**. Baja si quedó adelantado (pruebas borradas) y **sube** si quedó por
> debajo —que es el caso grave, porque los próximos documentos chocarían con los viejos—, y
> no toca nada si no puede averiguar el máximo. Escribe siempre **número**, nunca texto: un
> `count` de texto deja a **todos** los clientes sin poder comprar (el cliente lo tolera con
> `parseInt`, la regla no).
>
> Cuesta 3 lecturas por contador, no una por documento: con 880 documentos hace 9 lecturas.
> Por eso no se ejecuta solo al entrar a Configuración, se pide a mano.
> Cubierto por `pruebas/t-contadores.js` (27 asertos).

Un cliente que entre hoy a la tienda ve **dos productos**. Para cargar en tanda está
**Productos → Importar Nuevos** (Excel).

**El importador estaba roto de la peor manera y ya se arregló** (§3, tanda 1). Leía
los números con `parseInt` directo: `20.000` se guardaba como **20**, `$ 1.500` como
**0**, y un `STOCK` de `1.500` como **1**. Un catálogo entero entraba con los precios
divididos por mil, sin un solo error de consola.

Antes de importar, la pantalla ahora muestra un resumen y pide confirmación cuando
hay algo que mirar: filas repetidas dentro del mismo archivo, filas sin `CATEGORIA`,
y —lo más importante— cuántos productos quedarían en **$0**. Un producto en $0 no se
puede comprar: la regla de `/pedidos` exige `total > 0`.

### c) ~~Borrar el producto de ejemplo y lo que quedó del setup inicial~~ · HECHO

Borrado el 27/08/2026, junto con los tres contadores fósiles (§1b). Queda **un solo
producto** en la base.

> **Ojo con esto para la prueba de fuego (§1a):** con un único producto de $2.300 y stock 6,
> el carrito más grande posible son **$13.800**, y `minimoPedido` es **$30.000**. Hasta que
> no entre el catálogo **no se puede hacer el pedido de prueba** — o hay que bajar el mínimo
> un rato desde Editor Web.

### d) La pantalla de permisos de Google dice `brotesdietetica.vercel.app`

Cuando alguien inicia sesión por primera vez, Google le muestra *"Accede a
**brotesdietetica.vercel.app**"* y después le manda un mail avisando que le compartió datos
a esa app. **El mail es inevitable**: lo manda Google cada vez que una cuenta autoriza una
app nueva, y YERCO manda exactamente el mismo. Lo que sí se puede cambiar es **el nombre**.

Google muestra el dominio pelado porque la pantalla de consentimiento de OAuth no tiene
nombre de app cargado. Con el nombre puesto, el cliente lee *"Accede a Brotes Dietética"* —
que es lo que uno quiere que vea— en lugar de una URL, que es lo que uno esperaría de una
estafa.

**Dónde:** [Google Cloud Console → APIs y servicios → Pantalla de consentimiento de OAuth](https://console.cloud.google.com/apis/credentials/consent?project=brotesdietetica-2f78e)
→ campo **Nombre de la aplicación** → `Brotes Dietética` → Guardar.

**Cómo está hoy** (visto en la consola, 27/08/2026):

| campo | valor |
|---|---|
| Nombre de la aplicación | `project-365050888270` ← el número del proyecto, sin tocar |
| Correo de asistencia | `deftinternal@gmail.com` ← **es de Deft, y esto lo ve el cliente** |
| Logo, página principal, privacidad, condiciones | vacíos |
| Dominios autorizados | `brotesdietetica.vercel.app`, `brotesdietetica-2f78e.firebaseapp.com` |

**Qué poner:** nombre `Brotes Dietética`; página principal
`https://brotesdietetica.vercel.app`; privacidad y condiciones
`https://brotesdietetica.vercel.app/politicas` (esa página existe y responde 200). **El
logotipo no se sube.**

El correo de asistencia es **decisión del dueño**: aparece en la pantalla de permisos para
que el cliente escriba si tiene dudas. Hoy es el interno de Deft; el del comercio es
`brotesdietetica@gmail.com`, que es el que ya sale en sus comprobantes.

> **CORRECCIÓN.** Antes acá decía que cambiar el nombre era inmediato porque los scopes son
> no sensibles. **Es falso**, y la propia consola lo desmiente: *"La información de tu marca
> debe verificarse antes de que se pueda mostrar a los usuarios"*. Los datos se cargan igual
> —hacen falta para poder verificar algún día— pero **hasta que la marca no se verifique, la
> pantalla de permisos va a seguir mostrando el dominio**.

**Y la verificación choca con el dominio.** Google pide que los dominios autorizados estén
verificados en Search Console, y hoy el sitio **no tiene ninguna verificación** (no hay
`google*.html` ni el `<meta name="google-site-verification">`). Peor: `brotesdietetica.vercel.app`
no es un dominio propio, es un subdominio de Vercel. **El camino limpio es el dominio propio**
(`brotesdietetica.com.ar`), y ahí sí se verifica y la marca queda con el nombre del negocio.

Cuando llegue ese dominio hay que tocarlo en tres lugares a la vez —están anotados en el
comentario de `firebase-config.js`—: `DOMINIOS_PROPIOS`, los dominios autorizados de Firebase
Auth, y el `frame-src` del CSP en `vercel.json`.

Nada de esto se puede hacer desde acá: es una pantalla de la consola.

### e) La foto del hero

En `config/siteContent`, `heroImg` y `ctaImg` siguen guardados como
`https://brotesdietetica.vercel.app/admin` — la página del panel, no una imagen.
Es basura de un bug viejo ya arreglado.

**Se limpia solo**: entrá a **Editor Web**, subí la foto del hero y apretá **Guardar**.
El panel detecta los valores inválidos, no los muestra en la vista previa y los borra
del documento al guardar. No hay que tocar la base a mano.

### f) ~~Rotar el token del bot de Telegram~~ · DECIDIDO NO ROTARLO (27/08/2026)

El token estuvo un rato legible sin login por una regla de Firestore. La regla **ya está
cerrada**. Jero decidió **no rotarlo**.

Queda anotado qué alcanza ese token, para que la decisión se pueda revisar con el dato y
no de memoria. Quien lo tenga puede, **sólo sobre el bot** —no toca Firestore, ni la
tienda, ni el panel—:

- mandar mensajes **como el bot** al chat del comercio (avisos de pedido falsos);
- y leerse los avisos que el bot recibe. Eso es lo único con peso: el aviso de pedido
  lleva **nombre, teléfono y dirección del cliente**, más lo que compró.

O sea que el riesgo no es para el negocio sino para **los datos de los clientes**. Si
alguna vez entra un pedido real y el bot sigue con el token viejo, conviene revisarlo.

**El bot SÍ está configurado y funcionando.** Verificado el 27/08/2026: `config/telegram`
tiene `token` (46 caracteres, con la forma `<id>:<secreto>` de un token de bot) y `chatId`,
así que `notifyTelegramOnNewOrder` **manda el aviso**. Jero ya lo probó haciendo un pedido
desde la página y el mensaje llegó.

> Ojo con esto al leer este archivo: en una vuelta anterior quedó escrito que el bot no
> estaba configurado. Era un supuesto, no una medición — `config/telegram` no se puede leer
> sin sesión de admin (`allow read: if doc != 'telegram' || isAdmin()`) y se dio por hecho
> lo que no se pudo ver. Está corregido.

Como el bot está vivo, el aviso de cada pedido real va a viajar con el nombre, el teléfono y
—si algún día se prenden los envíos— la dirección del cliente. Eso es lo que hay que tener en
la cabeza si alguna vez se revisa la decisión de no rotar el token.

Si en algún momento se quisiera apagar el bot, alcanza con vaciar `token` o `chatId`: la
function escribe *"Telegram no está configurado, omito notificación"* en el log y **corta sin
error**. El pedido se guarda igual y el stock se descuenta igual.

---

### g) El popup de Google se colgaba · PORTADO DE YERCO (27/08/2026)

Al ir a hacer el pedido de prueba, el popup de login quedaba **en blanco y cargando para
siempre** en `brotesdietetica.vercel.app/__/auth/handler?state=...`. En YERCO el mismo login
funciona, así que se comparó todo — y **la infraestructura resultó ser idéntica**:

| | |
|---|---|
| `vercel.json` | los dos tienen los **dos** rewrites: `/__/auth/:path*` y `/__/firebase/:path*` |
| Headers | mismo COOP (`same-origin-allow-popups`), mismo `X-Frame-Options`, misma CSP salvo los dominios |
| Dominio autorizado | `brotesdietetica.vercel.app` **sí** está en Firebase Auth |
| SDK | 10.12.0 en los dos |
| App Check | `UNENFORCED` en identitytoolkit, firestore y storage |
| `/__/auth/handler` | mismo status, mismos bytes y **mismo cuerpo**, en GET y en POST |
| La ida a Google | funciona: cargando el handler a mano, la pestaña termina en `accounts.google.com` |

Lo único distinto era **el código de la aplicación**, en tres cosas:

- **`_onUserLogin` lo llamaban CUATRO lugares** —el `DOMContentLoaded`, el `.then` de
  `getRedirectResult`, el `.then` de `signInWithPopup` y `onAuthStateChanged`— contra **uno**
  en YERCO. Firebase avisa la misma sesión por varios de esos caminos a la vez. El candado
  por uid de la tanda 2 se deja, pero pasa a ser red de seguridad en vez de la única defensa.
- **En móvil se arrancaba con `signInWithRedirect`.** El redirect depende de cookies de
  terceros, que Safari, Firefox y Chrome bloquean: es **menos** confiable que el popup, no
  más. YERCO es popup-first en todos los dispositivos, con redirect sólo como fallback.
- **No había guarda de reentrada, ni de "mismo uid ya procesado", ni `try/catch`.** Sin el
  `finally`, una excepción de Firestore dejaba `_authProcesando` en true para siempre y
  ningún login posterior se volvía a procesar.

Se portó la estructura de YERCO tal cual: `setPersistence` primero, `onAuthStateChanged`
como única fuente de verdad con los dos guardas y `try/catch/finally`, y `getRedirectResult`
reducido a reabrir el carrito. Cubierto por `pruebas/t-login.js` (23 asertos), que además
deja fijo **por contrato** que `_onUserLogin` tenga un solo llamador. Contra el código
anterior la suite ni termina.

#### La causa, encontrada al reintentar

El port de arriba no alcanzó, y el segundo intento mostró el problema **en pantalla**: la
pestaña de la tienda en el selector de cuentas de Google **y, al lado, un popup en la
pantalla de permisos**. Dos flujos a la vez.

La secuencia:

1. Clic → se abre el popup → va a Google.
2. Algo rechaza esa promesa con **`auth/cancelled-popup-request`** — lo típico es un segundo
   clic, que es exactamente lo que hace cualquiera con un botón que parece colgado.
3. El `catch` lo tomaba como *"el popup no es viable"* y disparaba `signInWithRedirect`.
4. **La pestaña de la tienda se va a Google.** Y ahí muere todo: el popup sigue abierto pero
   su `opener` ya no existe, así que **no tiene a quién devolverle el resultado**. Queda en
   blanco para siempre.

`auth/cancelled-popup-request` significa literalmente *"otra petición de popup dejó sin
efecto a esta"*: **hay otro popup vivo**. Redirigir ahí es romperlo, garantizado. Y
`auth/popup-closed-by-user` en escritorio es la persona cerrándolo a propósito: tampoco hay
que secuestrarle la página.

Los dos salen de la lista de `necesitaRedirect`. En móvil `popup-closed-by-user` sigue
cayendo a redirect por `esCierreEnMovil`, que es donde casi siempre es el navegador
bloqueando el popup. Y se agregó un candado `_authLoginEnCurso`: **un login a la vez**, para
que el segundo clic no genere el `cancelled-popup-request` de entrada. Se suelta en los tres
finales posibles, así que se puede reintentar.

> **Esto NO está en YERCO**: su lista tiene los dos códigos. El defecto vive en los dos
> repos; acá está corregido y en §6 queda anotado para portarlo.

---

## 1-bis. LO QUE SIGUE (pedido el 04/09/2026)

### A) Traer los productos de FRUTICOR de YERCO a Brotes · **HECHO** (07/09/2026)

**Lo pedido:** copiar **todos** los productos de la lista `FRUTICOR` de YERCO a Brotes,
dentro de una lista **nueva** llamada `FRUTICOR-TODOS`. **No se borra ni se toca nada de las
listas que ya existen.** Todo completo —imágenes, descripciones, precios— **y las
asociaciones padre-hijo**.

**Entró el 07/09/2026.** El script vive en `migracion/` (ver su `README.md`): `dump.js`
baja los dos catálogos, `migrar.js --dry` deja el informe sin escribir, `--escribir` lo
aplica. Se corrió en seco cinco veces antes de escribir.

| | antes | después |
|---|---|---|
| productos | 611 | **1484** |
| listas | 27 | 28 (`FRUTICOR-TODOS` = `WFVxjmicGagEqSRAM117`) |
| archivos en Storage | 2 (~0 GB) | **895 (19,3 MB, 0,4% del tope de 5 GB)** |

**Auditado después de escribir, con un script aparte que no confía en el que migró:
reconstruye todo desde YERCO y compara. 47 controles, 0 fallaron.** Lo que probó:

- **Que no se tocó nada de lo que ya estaba.** Los 611 viejos, campo por campo (16 campos)
  contra el respaldo tomado *antes* de escribir: **ni uno cambió**, ninguno se borró.
- **Las asociaciones padre-hijo, reconstruidas desde YERCO por NOMBRE.** Los 153 vínculos,
  y **cada hijo apunta al mismo padre que en YERCO**; ninguno de más, ninguno roto, ninguno
  fuera de la lista, sin ciclos, y `padreNombre` diciendo el nombre real del padre. Es la
  única forma de probar que el remapeo de ids no cruzó padres.
- Los 2 `gramajePadreId` igual, y los **221 grupos** de gramajes con exactamente los mismos
  integrantes (`grupoId` es un id sintético `grp_...`, no un id de documento: no se remapea).
- **Los 873 uno por uno contra YERCO**: precio, costo, stock, categoría, descripción,
  valores nutricionales, gramaje, código de barras, porcentajes, descuento y popular.
- Códigos: los 1484 con código, **ninguno repetido en todo el catálogo**, ninguno pisó uno
  viejo.
- Imágenes: **ninguna apunta ya al bucket de YERCO**, mismos productos con imagen que allá,
  y 15 al azar abren con **HTTP 200**.

**Verificado también abriendo las páginas**, que es lo que las pruebas no ven:

- En la **tienda**: `PERA WILLIAM'S MEDIANAS x 5 Kg` se dibuja como **"$13.960 el kilo"**, y
  `subtotalCarrito` da **$6.980 por 500 g** y $13.960 por 1 kg — sin el x1000 de §5. Por
  unidad, 2 × $2.800 = $5.600.
- En el **panel**: 1484 productos, 30 categorías, **0 sin categoría**, 47 duplicados. El
  modal de envasado propio de `LASFOR ARITOS DE MIEL x 1 kg` muestra *"Padre actual: LASFOR
  ARITOS DE MIEL x 2 kg"*, y los precios cierran: el hijo de 1 kg a **$7.700/kg** y el padre
  de 2 kg a **$6.950/kg**, más barato por kilo por ser bulto más grande.

**Lo único que hubo que arreglar después de escribir:** 6 productos tenían `padreNombre` con
la grafía vieja del padre (`x 5 KG` cuando hoy se llama `x 5 Kg`, `-BLANCA-` por `-Blanca-`).
**Venía así desde YERCO** —renombraron al padre después de crear el vínculo— y se copiaba
tal cual. Como es el campo que muestra el panel, se corrigieron los 6 y el script ahora toma
el nombre del padre de verdad, no el que traía guardado.

#### Las tres decisiones, tomadas el 05/09

1. **Imágenes → se copian al bucket de Brotes.** El miedo era el tope de 5 GB; **medido, son
   18,9 MB** (893 archivos, los 893 encontrados en el bucket de YERCO). Brotes hoy tiene 2
   archivos y ocupa ~0 GB: después de copiar queda en **0,4 % del tope**. La copia es
   servidor-a-servidor y cada archivo estrena su token de descarga, así que las URLs quedan
   apuntando a Brotes y no dependen más del Storage de otro cliente.
2. **`codigo` y `tipoVenta` se generan.** Códigos de **6 dígitos con ceros adelante**
   siguiendo la serie real (607 de los 611 productos usan `######`, el máximo es `000684`):
   los nuevos van de `000685` a `001557`. **No** se usó `P-####`, que es lo que sugiere
   `sugerirCodigoProducto()` — manda lo que hay cargado, no lo que dice el código.
3. **`grupoId`, `grupoMascara`, `grupoOrden`, `grupoPrincipal` y `slug` se copian igual**,
   aunque hoy tengan 0 usos en Brotes. Es lo que pidió el dueño: *"que tenga las mismas
   asociaciones que YERCO tiene ahora"*. Copiarlos no cambia nada del funcionamiento y deja
   la puerta abierta; no copiarlos perdía el agrupamiento de gramajes de 658 productos.
   **Que esa función ande en Brotes es otra tarea** (§1-bis C).

#### Cómo se decidió el `tipoVenta` (el que podía costar plata)

En Brotes, **a granel el precio es POR KILO y el stock va en GRAMOS**. Marcar mal un
producto no da error de consola: da un precio mil veces corrido. Por eso se midió antes:

| medición | resultado | qué implica |
|---|---|---|
| stock de los 873 en YERCO | va de **1 a 100** (872 entre 1 y 99) | cuenta **bultos**, no gramos |
| granel que Brotes ya tiene | `ARROZ LARGO FINO x 1kg` stock **3760**, `BICARBONATO x 1 Kg` **6890** | la convención de la casa: **gramos** |
| cruce de precios | YERCO `MIJO PELADO x 2,5 Kg $7000` = **$2.800/kg**; Brotes vende `Mijo Pelado` a **$3.517/kg** | mismo orden, con margen: dividir por los kilos del bulto da el número correcto |

La regla que quedó: **el envase en KILOS es un bulto que el comercio abre y vende suelto
(`peso`); en gramos, cc, litros o unidades se vende como viene (`unidad`)**. Y un `peso`
**no se copia tal cual**: se divide `costo`, `precio` y `precioMayorista` por los kilos del
bulto, y se multiplica el stock por los gramos.

**Dos correcciones que salieron de medir, no de suponer:**

- **El dueño manda sobre la regla.** 47 de los 873 **ya están cargados en Brotes** (lista
  `FRUTICOR 1`) con su `tipoVenta` elegido a mano. Contrastada contra esos 47, la regla del
  envase **acierta 40 de 47**. Las 7 que falla son **de 500 gr que él sí vende sueltas**
  (canela en rama, anís estrellado, clavo de olor, chips de chocolate, almendra bañada) más
  una fécula de 1 kg que vende envasada. O sea: **el corte no es la unidad del nombre, es el
  producto**. Donde hay dato suyo se usa el dato; donde no, la regla del envase.
- **Un producto al que el proveedor le comió la unidad.** `MIX FRUT. SECOS CLASICO x 2,5`,
  sin "kg". No se adivinó por el nombre: se miró el `grupoId`, y sus hermanos (`x 1 kg`
  $16.000, `x 5 kg` $75.900) confirman que ese $39.300 son 2,5 kg. La regla exige además que
  el precio por kilo quede en el mismo orden que el de los hermanos. **Alcanza a 1 producto.**

**Resultado: 517 a granel, 356 por unidad.**

#### El ensayo en seco (05/09, no se escribió nada)

| | antes | después |
|---|---|---|
| productos en Brotes | 611 | **1484** (+873) |
| listas | 27 | 28 (+1) |
| código más alto | `000684` | `001557` |

| asociación | cuántas | huérfanas |
|---|---|---|
| `padreId` a remapear | 153 | **0** |
| `gramajePadreId` a remapear | 2 | **0** |
| `grupoId` | 658 | — es id sintético (`grp_...`), **no se remapea** |

Ejemplos de la conversión, que es donde está la plata:

```
PERA WILLIAM'S MEDIANAS x 5 Kg     5 kg    $69800 -> $13960/kg     11 ->  55000 g
SALVADO DE AVENA x 25 kg          25 kg    $53500 ->  $2140/kg     10 -> 250000 g
ARVEJA ENTERA x 1 Kg               1 kg     $1400 ->  $1400/kg      9 ->   9000 g
CANELA EN RAMA x 500 gr          0,5 kg    $37500 -> $75000/kg     10 ->   5000 g   (a granel porque él ya lo cargó así)
GALLETA ARROZ BAÑADA CHOC. x 88 gr   —      $2700 ->  $2700        10 ->     10     (unidad, sin conversión)
```

**Los 10 controles dan 0:** precio inválido, stock inválido o no entero, sin nombre, código
repetido entre los nuevos, código que choque con Brotes, formato de código, granel sin kilos
parseados, precio incoherente con el bulto (`precio/kg × kg` tiene que devolver el precio del
bulto), stock incoherente, y padres huérfanos.

#### Las dos decisiones que faltaban, resueltas el 07/09

1. **Los 47 duplicados entran OCULTOS.** Los 47 nombres que ya existían están **todos en
   `FRUTICOR 1`**, la carga parcial hecha a mano. `FRUTICOR-TODOS` entra completa con los
   873 —es lo que dice el nombre de la lista— pero esos 47 con `oculto: true`: si entraran
   visibles, el cliente vería la misma ficha dos veces y con **dos precios distintos**, el
   cargado a mano y el de YERCO. **No se tocó ninguno de los que ya estaban.** Quedaron
   **751 visibles y 122 ocultos** (85 que ya venían ocultos de YERCO + estos 47), y
   **0 duplicados visibles**.
   Para verlos hay una tarjeta **Duplicados** en Productos, al lado de "Sin Categoría", que
   los lista agrupados y separa *misma lista* (casi siempre sobra uno) de *listas distintas*
   (puede ser el mismo producto comprado a dos proveedores). El día que se limpie
   `FRUTICOR 1`, se destildan desde ahí.

2. **Las categorías de YERCO NO se copiaron: se tradujeron a las 30 del negocio.** Las 30 de
   Brotes son las que el comercio ya usaba; las 17 de YERCO son de otro comercio. Copiarlas
   dejaba al cliente con **47 categorías** en el filtro de la tienda y conceptos pisados
   (`FRUTAS SECAS` al lado de `Frutas secas y desecadas`).
   El mapeo (`migracion/categorias.js`) no se inventó: se midió contra los **47 productos que
   el dueño ya había categorizado a mano**, que son la única verdad disponible sobre cómo
   clasifica él.

   | método | acierto |
   |---|---|
   | por categoría sola | 68% |
   | por (categoría, **subcategoría**) | 74% |
   | + capa de palabras sobre el nombre | **94%** |
   | *(por nombre con tf-idf contra los 611 ya categorizados)* | *49% — peor; descartado* |

   Por categoría sola no alcanza porque él parte `CEREALES` entre *Cereales y copos* y
   *Golosinas*, y `REPOSTERIA` en cuatro. Las subcategorías de YERCO son justo lo que
   desambigua: `BARRITAS` es Golosinas, `INFLADOS` y `AVENAS` son Cereales y copos, y
   `REGIONALES Y OTROS` —que parecía un cajón de sastre— adentro trae `ENDULZANTES`,
   `MERMELADAS`, `LECHES VEGETALES`, `MIEL` y `PASTA DE MANI`, cada una con su categoría en
   Brotes. Resultado: **0 categorías nuevas**, los 873 entran en 21 de las 30 que ya
   existían, y sólo **6** caen en *General*.

   **La trampa del azúcar, que casi se escapa.** La primera versión de la capa de palabras
   marcaba como endulzante cualquier nombre con "azúcar" o "stevia": **94% sobre la muestra
   de 47**, pero mirando qué movía en los **873** se llevaba puestas ~40 fichas. Las
   `MERMELADAS C/STEVIA` se iban a Endulzantes en vez de Conservas y dulces, las
   `LECHES VEGETALES sin azúcar` también, y las `TABLETAS S/AZUCAR` igual. En esos nombres la
   palabra es un **descriptor** —dice que NO lleva—, no el producto. Ahora se exige que no
   venga precedida de `sin` / `s/` / `c/` / `con` / `bajo`, y "stevia" y "miel" quedaron fuera de
   la regla. **Eso no se ve en la muestra: sólo mirando el efecto sobre los 873.**

   La **subcategoría va en `null`**, igual que los 611 que ya tenía Brotes: **ninguno** usa
   subcategoría, y las 31 de YERCO son jerga de proveedor (`CEREALES LINEA LASFOR`,
   `PRODUCTOS CACHAFAZ`). No se pierde nada: quedan en YERCO y en `clasificacion.csv`.

#### Lo que queda abierto

- **Los de 500 gr que no estaban entre los 47.** La regla los dejó en `unidad`, que es lo
  conservador (no puede dar un precio x1000 mal). Si hay más que van sueltos, salen de
  `clasificacion.csv` filtrando por `envase de 500 g`, y se cambian desde el panel.
- **Limpiar `FRUTICOR 1`**, que quedó con sus 126 productos y 47 nombres pisados por la
  lista nueva. La tarjeta **Duplicados** es la herramienta.
- **Que el agrupamiento de gramajes ande** (§1-bis C): los datos están, el código no.

#### Para revertir

`migracion/mapa-ids.json` guarda el id de la lista y el mapa `idYerco → idBrotes`. Todo lo
creado vive en `FRUTICOR-TODOS` (`WFVxjmicGagEqSRAM117`), así que alcanza con borrar los
productos de esa lista y la lista. Las imágenes copiadas quedan en el bucket (19,3 MB) y se
borran aparte si molestan. El script se planta solo si la lista ya existe, para no duplicar.

### B) El botón PDF Semanal: una sola lista, elegida en su propio modal · **HECHO** (05/09/2026)

Salió en `7fef2f0`. El botón no se tocó: sigue siendo el de YERCO. Cambió sobre qué lista
trabaja y cuándo aparece.

**Lo que estaba mal, medido:**

- El modal traía un desplegable con **"Todas las listas"** y había que elegir proveedor cada
  vez. Con "Todas" elegido, `processWeeklyPdf` comparaba el PDF de **un** proveedor contra el
  catálogo **entero**: todo lo que no estuviera en ese PDF —o sea, los otros 26 proveedores—
  caía en *"ocultar del catálogo"*.
- `listaUsaPdfSemanal` trataba el campo **ausente** como `true`. **Corrección del 05/09:**
  en un primer informe dije que por eso el botón se veía en las 27 listas. **Es falso, y el
  error fue mío**: lo verifiqué en el navegador con listas que inventé yo, sin el campo, y
  leí ese resultado como si fuera producción. Medido contra la base: **las 27 tienen el
  campo escrito — 3 en `true`, 24 en `false`, 0 ausentes**, así que el botón se veía en 3,
  que es lo que este archivo decía desde el principio.
  Donde ese default **sí** hacía daño era en una **instalación nueva**: `setup-inicial.html`
  sembraba la primera lista **sin** el campo, y el botón aparecía sin que nadie lo pidiera.
  Se le agregó `pdfSemanal:false` para que ningún camino cree listas sin la bandera.

**Cómo quedó:** la elección vive en la misma bandera `pdfSemanal` de siempre, pero ahora es
**excluyente**: al guardar una se apagan las demás, en un solo `batch` y tocando sólo las que
cambian. El campo ausente cuenta como **no**. Se sacó la casilla del modal de crear/editar
lista (dos controles para lo mismo dejaban prender una segunda a mano), y `guardarLista` ya
no escribe la bandera al renombrar — **renombrar una lista le apagaba el PDF Semanal**.

**Diferencia deliberada con YERCO.** Allá `openWeeklyPdfModal` busca la lista **por nombre**,
clavada a `'FRUTICOR'`. Acá sale de la base, así el comercio puede renombrarla o cambiar de
proveedor sin tocar código — que es exactamente lo que el comentario de `filterTable()` dice
que se buscó al pasar a bandera por lista. El modal se ve igual: rótulo fijo con el nombre,
más un **Cambiar** discreto. Se portó también la guarda `wpListaElegida()`: sin lista no se
procesa nada, ni por click, ni por drop, ni por el input de archivo.

**Medido abriendo el panel** (no sólo con pruebas). Ojo: se ejercitó con listas **armadas a
mano** para cubrir los tres estados, no con la base — es lo que confundí más arriba:

| estado | qué pasa |
|---|---|
| una sola elegida | el botón sale **únicamente** en ella; las demás, incluidas las que no tienen el campo, ocultas |
| tres prendidas de antes | el modal **pide elegir** en vez de adivinar cuál |
| ninguna elegida | avisa *"Primero elegí la lista del PDF Semanal"* y **bloquea** el drop |

Ahí apareció un defecto que las pruebas no ven: `wpOcultarSelector` devolvía el rótulo con
`style.display=''`, que **no** lo devuelve a `flex` sino que **borra** el `display` del style
inline, y el div caía a `block` perdiendo el `gap` y el centrado. Sin un solo error de
consola — la misma familia que las once clases CSS de §5. Va con prueba propia.

`t-pdfsem.js` pasó de 7 a **47 asertos**, de los cuales **38 fallan contra `72762d6`**.
Suite completa: **1301 pruebas, 0 fallaron**. `check-admin` limpio.

**Queda pendiente y es de él:** hoy siguen prendidas `FRUTICOR`, `FRUTICOR 1` y `OTRO`, así
que el botón se ve en esas tres. **En cuanto entre al modal y guarde una, las otras dos se
apagan solas.** No se tocó la base.

### C) Que el agrupamiento de gramajes ande en Brotes · NO EMPEZADO

> **Lo reemplaza K** (variantes, 25/09/2026): los tamaños del mismo producto ya se muestran
> juntos, en la tienda y en la venta. Lo que queda de C es la migración de los grupos de
> YERCO, que es la etapa 4 de K y no se hace hasta que el dueño lo pida.

La migración copia `grupoId`, `grupoMascara`, `grupoOrden` y `grupoPrincipal` de los 658
productos que los tienen, pero **en Brotes esos campos no los lee nadie** (0 usos en
`admin.html`, `app.js` y los 8 módulos). En YERCO sí: 11 usos en el panel, 19 en la tienda y
uno en `admin-alertas.js`, y son los que hacen que los distintos gramajes del mismo producto
se muestren juntos con un selector en vez de como productos sueltos.

Sin portarlo, después de la migración la tienda va a mostrar —por ejemplo— las cinco
presentaciones de `YERBA MATE TUCANGUA` (1, 2, 5, 10 y 20 kg) como cinco productos
separados, todos a granel y con distinto precio por kilo. Los datos quedan listos; falta el
código.

### D) El PDF Semanal cotizaba el bulto y Brotes guarda el costo por kilo · **ARREGLADO** (07/09/2026)

Lo encontró el dueño preguntando lo correcto: *"en Brotes funcionará igual que en YERCO ese
botón?"*. **No funcionaba**, y la culpa era de la migración.

El PDF del proveedor cotiza **el bulto**. En Brotes un producto a granel guarda el costo
**POR KILO** (§5). La planilla venía de YERCO, donde no existe `tipoVenta` y todo se vende
como viene, así que tomaba el número del PDF y lo escribía derecho en `costo`.

**Medido sobre los 873, con un PDF que no cambiaba ni un precio:**

| | antes | después |
|---|---|---|
| marcaría como "cambio de precio" | **290** | **0** |
| coinciden exacto | 323 | **613** |
| no se pueden convertir | — | **0** |

Y aplicarlo multiplicaba el precio de venta **hasta x30**: `AVENA INSTANTANEA x 30 Kg` pasaba
de $2.003/kg a **$60.098/kg**, `FLOR DE HIBISCUS x 25 kg` de $16.568 a **$414.198**. **281
productos quedaban a más del doble**, sin un solo error de consola. Es la familia del x1000.

**El arreglo:** el costo que sale del PDF pasa siempre por `costoDesdePdf()`, que divide por
lo que pesa el bulto cuando el producto va a granel. El peso sale del nombre
(`bultoEnKilos()`, la misma lectura que usó la migración) o del campo `bultoKg` cuando el
proveedor se comió la unidad. **Si no se puede saber, no se toca nada y se avisa en el
modal** — quedarse callado sería escribir el costo del bulto como si fuera el del kilo.
Hoy hay **un solo** producto así, `MIX FRUT. SECOS CLASICO x 2,5`, y ya tiene su `bultoKg`.

**Lo que quedó bien de la migración, y era lo que preocupaba:**

- El botón empareja **sólo por `nombre`**, y de los 873 del PDF **0 no encuentran su ficha**.
- Los **110 productos con nombre externo distinto del interno** (`ALMIDON DE MAIZ x 5 Kg` →
  *"FECULA DE MAIZ (envasado) x 5 Kg"*) se copiaron todos: **0 perdidos**.
- **Las categorías no lo afectan**: sólo se muestran en pantalla y se piden para los
  productos nuevos. Traducirlas no cambió nada del emparejamiento.

**De paso, dos cosas que ya estaban rotas y no se veían** (venían de YERCO, donde esos campos
no existen): los productos nuevos que crea la planilla se guardaban **sin `codigo`** —que en
Brotes es obligatorio y único, y sin él el producto **no se puede editar** (§3, tanda 5g)— y
**sin `tipoVenta`**. Ahora se crean con los dos, con el costo y el stock ya convertidos si
van a granel, y `sugerirCodigoProducto()` acepta los códigos reservados en la misma tanda
(sin eso, dar de alta varios de una vez les ponía **el mismo código a todos**).

`t-pdfsem-granel.js`: 58 asertos, de los cuales **53 fallan contra `0dc821f`**.

### F) El botón PDF Semanal, revisado contra YERCO función por función · **ALINEADO** (07/09/2026)

El dueño pidió revisar *"muy bien y con atención cómo funciona el botón en YERCO"* y dejarlo
igual en Brotes. Se compararon **las 19 funciones** del bloque, normalizando sangría y
comentarios.

**17 son idénticas**, incluidos los cuatro ayudantes del parser (`normName`, `extractQty`,
`similarName`, `parsePdfPrice`) y `wpApplyPrices`. Las que difieren son `wpAddNewProds` y
`renderNoCatList`, por los arreglos de §1-bis D y E.

**Y apareció una diferencia que no era nuestra y rompía el botón entero:**

```
YERCO   const COL_SPLIT = page.getViewport({scale:1}).width * (280/595);
Brotes  const COL_SPLIT = 280;
```

Es el corte entre las dos columnas del PDF. **En 07/2026 el proveedor pasó el PDF de A4
(595pt de ancho) a A5 (420pt).** Con el 280 fijo, el nombre de la columna derecha (x=212 en
A5) caía del lado izquierdo, se rompía el apareo nombre/precio y **se leían 10 productos de
661**. YERCO ya lo tenía arreglado; Brotes había quedado con la constante vieja. Portado, y
movido adentro del bucle de páginas, que es donde tiene que calcularse.

**El callejón sin salida que había dejado la tanda anterior.** La lista se elige **adentro**
del modal, y al modal se entra **por el botón**; si el botón sólo salía con una lista ya
elegida, sin ninguna elegida no había forma de entrar. Pasó de verdad: la migración creó
`FRUTICOR-TODOS` con `pdfSemanal:false` y el botón no aparecía ni seleccionándola. Ahora el
botón también sale mientras no haya ninguna elegida, y el modal abre pidiéndola.
**`FRUTICOR-TODOS` quedó como la lista predeterminada** (las otras tres se apagaron).

**"Volvieron al PDF" no filtraba por lista.** Las otras tres secciones sí. Recorría el
catálogo entero y podía ofrecer desocultar productos de otros proveedores que se llamaran
igual — y en Brotes hay 47 nombres repetidos entre listas. Acotado. **Falta portarlo a
YERCO** (§6): allá casi no se nota porque tiene una sola lista real, pero el defecto está.

**Verificado contra el hecho de que en YERCO anda.** El dueño confirmo que un amigo suyo
sube el PDF todas las semanas hace mas de un mes sin errores. Eso vuelve a YERCO la
referencia buena, asi que se comprobo lo unico que importa: que el camino de LECTURA de
Brotes sea el mismo.

| control | resultado |
|---|---|
| version de pdf.js | **3.11.174 en los dos** |
| `processWeeklyPdf`, diff estricto y en orden | las **85 primeras sentencias, identicas** |
| donde empieza a diferir | sentencia 86, ya con `uniquePdf` armado: **toda la lectura termino antes** |
| las 4 ayudantes del parser | identicas |
| funciones que llama la lectura | **25 de 25** existen en Brotes |
| ids del DOM que toca | **5 de 5** existen |

Y se probo de verdad, fabricando PDFs de dos columnas y dandoselos al lector real:

| | A4 (595pt) | A5 (420pt) |
|---|---|---|
| codigo anterior | 200/200 | **0 de 200** |
| ahora | 200/200 | **200 de 200** |

Queda `pruebas/pdfsem-local.html`, un banco que **saca el lector de `admin.html`** (no es una
copia) y no toca Firebase: fabrica PDFs en cuatro tamanos de papel, y acepta el PDF de verdad
arrastrandolo para decir cuantos productos reconocio. Se abre con `node dev-server.js 5174` y
`http://localhost:5174/pruebas/pdfsem-local.html`.

**Sobre las categorías, que era la otra duda.** Dentro del bloque del PDF Semanal `categoria`
aparece 25 veces y **ninguna decide nada**: sólo se muestra en los listados de "ocultar" y
"volvieron", y arma el desplegable de subcategoría para los productos **nuevos**. El
emparejamiento es `bddByName[pp.nombre]` y el filtro es `p.lista===wpListaId`. **Nunca por
categoría.** Que se hayan traducido a las 30 del negocio no le afecta en nada.

### E) El stock a granel se mostraba sin unidad · **ARREGLADO** (07/09/2026)

También lo vio el dueño: *"hay productos que tienen un número altísimo de stock, ¿por qué es
eso?"*. Eran correctos —`3 ARROYOS COPO AZUCARADO x 4 Kg` con **40000** son 40 kg, o sea los
10 bultos de 4 kg que había en YERCO— pero **la tabla de Productos mostraba el número pelado,
sin decir que eran gramos**. Además de confuso es peligroso: invita a "corregir" 40000 a 40 y
dejar el producto con **40 gramos**.

Ahora lo escribe `stockTexto()`, en un solo lugar, y por arriba del kilo lo dice en kg, que es
como lo piensa el comercio: **40 kg**, **37,5 kg**, **800 g**, **10 u**. Lo usan las cuatro
pantallas que dibujaban el stock —la tabla, el tooltip de stock bajo, el modal de "sin
categoría" y el informe de duplicados—, que es lo que pide §5: cuando la misma cosa se dibuja
en varios lados, se arregla en uno solo.


---

### G) Los productos sin precio se podian llevar GRATIS · **ARREGLADO** (09/09/2026)

Salio del barrido previo a la entrega. `addToCart` miraba **solo el stock**:

```js
const p=productos.find(x=>x.id===id); if(!p||(p.stock||0)<=0)return;
```

Un producto en **$0 con stock se podia agregar al carrito**, y como el minimo de pedido se
controla sobre el **total**, alcanzaba con sumar $30.000 de productos de verdad para llevarse
los de $0 **gratis** — y el stock se descontaba igual.

**Medido en produccion:** 197 productos visibles en $0, y **141 con stock cargado**, entre
ellos 6,9 kg de bicarbonato, 4,2 kg de mani y 2,7 kg de mix. **Ninguno viene de la migracion**
(los 873 de FRUTICOR-TODOS tienen todos precio): son del **catalogo original**, que tiene 378
productos en $0 — el **62%** —, al que le falta cargar precios.

La regla de `/pedidos` exige `total > 0`, asi que un carrito de puros $0 fallaba igual, pero
recien al confirmar y sin explicar por que.

**El arreglo.** Un producto sin precio no esta a la venta: `sinPrecio()` en un solo lugar, la
guarda dura en `addToCart` —que es el unico camino comun a todos los botones: la tarjeta, el
modal de detalle y los de gramaje— y el aviso visual en los **cuatro** renders que dibujan
precio y boton (§5: la misma cosa se dibuja en varias pantallas). En vez de "$0" dice
**"Consultar precio"** y el boton queda deshabilitado.

Verificado abriendo la tienda con los datos reales y una sesion de cliente: el de $0 **no
entra** al carrito y avisa por que; el que tiene precio **sigue entrando**.

`t-sin-precio.js`: 27 asertos, 13 fallan contra `ddc1dfe`.

**Los precios que faltaban se cargaron el 08/09** desde las fotos del reporte del sistema
viejo: ver §1-bis I. Hoy **no queda ningún producto en $0**, así que el aviso "Consultar
precio" no se dibuja en ninguna pantalla — pero la guarda queda, que es lo que importa: si
mañana alguien carga un producto sin precio, no se puede llevar.

---

### H) La pistola en la venta: escanear agrega x1 sin pasar por el buscador · **HECHO** (09/09/2026)

**Lo pedido:** que al abrir la venta con **V**, escanear agregue **x1** del producto, con el
código coincidiendo **exacto**, sin tener que hacer click en la barra de búsqueda. Y que al
cargar un código de barras no se pueda repetir.

**Por qué no andaba.** El lector ya ruteaba al modal de venta y llamaba a `addVentaItem` —eso
estaba bien—, pero `buscarPorCodigo` miraba **sólo `codigoBarras`**, y en producción hay
**1 producto de 1484** con código de barras cargado. Los **1484 sí tienen `codigo`**, que es
el que sale en las etiquetas que imprime el comercio. Por eso en la práctica no encontraba
nada y había que escanear **dentro** de la barra del modal, que sí mira el `codigo`.

Ahora reconoce los dos campos, y los dos **exactos**:

| se escanea | antes | ahora |
|---|---|---|
| `000685` (código interno) | no encuentra | **GALLETA x1** |
| `000686` (interno, sin cód. de barras) | no encuentra | **YERBA x1** |
| `7790009999999` (código de barras) | YERBA | YERBA |
| `685` (parcial de `000685`) | no encuentra | **no encuentra** |

**Exacto, y no por coincidencia parcial**, que es lo que pidió el dueño y además es
necesario: el buscador del modal usa `includes()` —`'000320'.includes('320')`—, que está bien
para elegir a mano, pero para agregar **solo** no sirve: `320` entraría en media docena de
productos y se cargaría cualquiera.

**Y si el código lo tienen dos productos, no se elige ninguno**: avisa cuáles son y no agrega.
Agregar el equivocado a una venta es plata mal cobrada y stock mal descontado.

**La otra mitad: el código de barras no se puede repetir.** Había tres caminos que lo escriben
y sólo dos validaban: escanearlo dentro de la ficha (avisaba) y asignarlo desde el mostrador
(consultaba la base). **Escrito a mano y guardado no lo miraba nadie.** Se agregó
`validarCodigoBarras()`, con el mismo criterio que el código interno: primero en memoria,
después contra la base —que es la que manda, porque otro admin pudo cargar uno hace un
minuto—, excluyéndose a sí mismo al editar. Vacío sigue siendo válido: casi ningún producto
tiene código de barras.

Verificado abriendo el panel: con el foco en `BODY` —sin tocar nada— escanear el código
interno agrega x1, el de barras también, repetirlo suma x2, y `320` no agarra `000320`.
`t-lector-codigo.js`: **41 asertos**. Las cuatro funciones nuevas no existían en `92492ec`.

---

### I) Depuración de productos · **PUBLICADO, CON LA PARTE DE FIREBASE** (14/09/2026)

**Lo pedido:** una sección nueva, **Depuración de productos**, que junte los productos que ya no
se mueven para esconderlos sin borrarlos: 30/60/90 días a elección, una tabla con qué criterio
cumple cada uno, **Depurar**, la lista de **Productos depurados** con **Restaurar**, y
**Productos excluidos** para los que no se tienen que sugerir nunca (lo estacional).

**Cómo decide.** Es candidato si cumple 2 de 3 en los últimos X días, y uno de los 2 es **Sin ventas**
(obligatorio desde el segundo chequeo del 14/09: algo vendido ayer y sin stock salía para depurar):

| criterio | de dónde sale |
|---|---|
| Sin ventas | ventas y ventas mayoristas. Los pedidos web entran: no pasan a confirmado ni a entregado sin generar la venta |
| Sin stock | stock en 0 o negativo |
| Sin reposición | `stockSubioEn`, que escribe la función `registrarReposicion` cuando sube el stock. Mientras `config/depuracion.registroStockDesde` no cubra los días elegidos, dice "sin datos" y no cuenta |

No se ofrece aunque cumpla si se dio de alta hace menos de X días (`creadoEn`), si tiene un pedido
abierto (cualquier estado que no sea entregado o cancelado), o si sus presentaciones
(`gramajePadreId`) o sus envasados propios (`padreId`) se siguen vendiendo. La pantalla dice
cuántos quedaron afuera por cada motivo.

**La regla que no se puede romper: el depurado sigue en `allProducts`.** Se saca solo de las
pantallas donde se elige un producto —tablas, buscadores, exportaciones, alertas— y de la tienda.
Hay 22 funciones que usan esa lista para buscar datos, y si faltara: Importar Nuevos lo crearía
duplicado y le repetiría el código, el lector del mostrador no lo encontraría, y
`borrarImagenesQueSobran` le **borraría las fotos**. `t-depuracion.js` falla si alguna lo filtra.

**Chequeo profundo del 14/09: cinco errores, arreglados y probados en el sandbox.**

1. Depurar releía el stock pero no las ventas: algo vendido con la lista abierta se depuraba igual.
2. Un granel cuyos envasados se venden —o un principal cuyas presentaciones se venden— se
   ofrecía para depurar.
3. Vender un depurado por peso pedía los gramos dos veces: el control estaba en `addVentaItem`,
   que se reemplaza por `_agregarItemVenta`.
4. Convertir un pedido web en venta no avisaba si traía un depurado.
5. Con el panel abierto desde temprano, la lista usaba ventas viejas.

Y dos menores: la ficha de proveedor contaba los depurados, y la barrida de clics podía apretar
Restaurar.

**Lo de Firebase, hecho el 14/09/2026 (con la clienta sin usar el sistema):**

- **`registrarReposicion`** (functions/index.js), Gen 2 en `southamerica-east1`, escucha
  `productos/{productoId}` y escribe `stockSubioEn` cuando el stock **sube**, también en un alta
  con stock y aunque siga en 0 o negativo: una compra de -3 a -1 es mercadería que entró, y hay
  36 productos con stock negativo. (La primera versión pedía que quedara positivo; se corrigió y
  se redesplegó el mismo 14/09.) Sin reintento automático: activarlo exige `--force` al
  desplegar porque los reintentos se cobran, así que queda para decidir. Se
  desplegó sola (`firebase deploy --only functions:registrarReposicion`): las otras funciones no
  se tocaron.
- **`config/depuracion.registroStockDesde` = 14/09/2026 21:57 (Córdoba)**, escrito una sola vez,
  con la función ya activa y con la condición de que el documento no existiera.
- **`creadoEn` completado en los 1346 productos** con el `createTime` de cada documento. Se hizo
  antes de desplegar la función, para no dispararla 1346 veces; solo en los que no lo tenían, y
  exigiendo que el producto no hubiera cambiado desde que se leyó. No falló ninguno.

Las escrituras en producción se hicieron con la sesión del CLI de Firebase (su cliente
autenticado), sin claves en archivos.

**Qué va a ver la clienta, y desde cuándo.** El catálogo se cargó en dos tandas (442 productos el
28/08 y 874 el 07/09) y la primera venta es del 31/08. Con `creadoEn` completado, un producto no se
ofrece hasta que cumple en el sistema los días elegidos: con 30 días, los primeros candidatos
aparecen desde el **27/09**, y los productos del 07/09 desde el 07/10. Es a propósito: antes no hay
historial para decir "no se vendió en 30 días". "Sin reposición" dice "sin datos" hasta que el
registro cubra el período: desde el **14/10** con 30 días, el 13/11 con 60 y el 13/12 con 90.

**Chequeado el 14/09:**

- Todos los caminos que suben stock escriben el campo `stock` del producto (compra y remito, Stock,
  carga en tanda, edición, Excel e Importar Nuevos, devolución de un pedido y de una venta
  borrada), así que la función los ve a todos. Probado en el sandbox con las funciones reales del
  panel: la sección Stock anota, una venta no, la devolución vuelve a anotar y un alta con stock
  anota.
- Sin bucle: `npm run test:reposicion` corre la función de verdad en el emulador (9 asertos, con el caso de -3 a -1). Cada
  reposición la dispara dos veces: la que anota y la de su propia escritura, que sale sin escribir.
- "Sin reposición" según el período: `t-depuracion.js` (119 asertos).
- `t-reposicion.js` (20 asertos, con simulaciones), la suite entera y la barrida sobre la sección:
  38 elementos, 31 apretados, sin errores. Los "sin efecto" eran el menú lateral y los botones de
  período, que sí cambian: se comprobó a mano.

Verificado en el sandbox: depurar con el aviso de stock y de presentaciones, restaurar, sacar de la
lista y volver, vender un depurado (también por peso), escanearlo en una compra, Importar Nuevos con
un depurado adentro, la tienda sin depurados, 30/60/90 días, paginado y celular.
`t-depuracion.js`: **119 asertos**. Suite: **2237 / 0**.

**Segundo chequeo profundo del 14/09 (después de publicar):** arreglado, probado y verificado en el sandbox.

- **Depuración:** sin ventas es obligatorio; las ventas se leen sin tope arriba (una venta mayorista
  de hoy se guarda a las 12:00 y, cargada a la mañana, no contaba); la familia mira `gramajePadreId` y
  `padreId` en todos los niveles; Recalcular relee también los productos; dice "sin ventas en 90 días"
  en vez de "hace más de 90 días", y sin candidatos dice desde cuándo puede haber.
- **Con el producto en la mano:** en la venta, con uno oculto y depurado pregunta primero lo de oculto
  (si no, quedaba restaurado sin venderse); en la compra mira el proveedor antes de ofrecer restaurar;
  el lector avisa que está depurado al abrir la ficha; el PDF semanal marca y restaura los depurados
  que vuelven; Importar Nuevos avisa cuando lo que "ya existe" está depurado; la etiqueta de un
  depurado lo trae en el buscador de la venta, marcado.
- **Ventas y formulario:** "Ver" ocultos vale solo para el texto exacto (con "empieza con", un Ver
  tocado con "a" dejaba agregar ocultos de "avena" sin preguntar); el aviso cuenta todos los ocultos
  y la lista dibuja 25; abrir o editar una venta limpia el buscador; sin categoría no se ofrecen
  subcategorías; un panel escondido ya no frena el Escape.
- **Tienda:** al confirmar, lo ocultado o depurado con la página abierta sale del carrito.
- **Queda para decidir:** si el buscador de *pedidos* tiene que esconder los ocultos como el de la
  venta, y si `registrarReposicion` reintenta sola ante un error (se cobra).

---

### J) El lector de remitos cargaba bolsas como kilos · **ARREGLADO** (19/09/2026)

Lo encontró el dueño revisando un mensaje viejo. Un renglón en bolsas:

```
000123 MANI TOSTADO X 5 KG   2   4900   9800
```

son **2 bolsas de 5 kg**: 10.000 g a $980 el kilo. El lector cargaba **2.000 g a $4.900 el
kilo** —cinco veces menos stock, el costo al quíntuple— y **con el tilde de verificado**, que
es lo peor, porque invita a no revisarlo.

La causa: el control de "KG" miraba el renglón entero, así que el "X 5 KG" del **nombre**
contaba como si la cantidad viniera en kilos, y la cuenta de control cerraba igual
(2 × 4.900 = 9.800). Falló en las cuatro variantes probadas: `X5KG` pegado, `$4.900,00` y con
una sola bolsa. Los renglones en kilos de verdad los leía bien.

Las pruebas no lo agarraban porque los 5 remitos reales de `pruebas/remitos/` tienen 48
renglones y **ninguno viene en bolsas**.

**La decisión, del comercio (19/09):** desde el papel no se puede saber si el número son kilos
o bultos —cada proveedor escribe distinto—, así que **los productos por peso no cargan cantidad
ni costo**. El renglón carga el producto y queda en "revisar", igual que cuando la cuenta no
cierra; la cantidad y el costo los pone la persona mirando el remito. Es menos cómodo y no se
equivoca. Los productos por unidad no cambian: ahí el número no es ambiguo.

De paso se sacó `enKilos` de la lectura del renglón: era una bandera que decía una verdad a
medias, y es la que provocó el error. Si alguien la vuelve a necesitar, que la saque de la zona
de los números y no del renglón entero.

`t-remito.js`: **87 asertos** (antes 80). Verificado en el sandbox con un PDF armado para eso:
los dos renglones por peso quedan sin cantidad y con el costo que ya tenían, los dos por unidad
cargan normal, y el cartel los agrupa: *"2 productos por peso: el remito no dice si el número
son kilos o bultos, así que la cantidad y el costo van a mano"*.

**Queda por mirar:** si en producción ya entró alguna compra así. Se revisa comparando las
compras de productos a granel cargadas desde un remito contra el papel.

### I) Los 373 productos que quedaron en $0 ya tienen precio · **HECHO** (08/09/2026)

El arreglo de §G tapó el agujero —un producto sin precio no se puede llevar— pero dejaba
**373 productos del catálogo original invisibles como "Consultar precio"**. El dueño pasó
las **16 páginas** del reporte *Stock valorizado* del sistema viejo (Zoo Logic Dragonfish)
**en fotos**, y de ahí salieron los precios.

**Por qué se pudo emparejar por código, y no a ojo.** Los códigos del reporte
(`000001`–`000684`) son los **mismos** que los de Brotes. Donde Brotes **ya** tenía precio
cargado se pudo cotejar: de **231 cotejables, 165 dan exacto**. Los 66 que difieren **no son
errores de lectura sino subas de precio**, y se nota porque son *sistemáticas* —las 6
Milanesas Sojitas todas en +28 %, las chalitas en +9 %—, cosa que un error de transcripción
no hace. Esa es la prueba de que la transcripción de las fotos sirve.

**El costo no está en el reporte y se deduce.** El margen de la casa es **65 % sobre el
costo**, así que `costo = precio / 1,65`. Tampoco es una creencia: de los **82 productos que
ya tenían costo y precio cargados, 79 están exactamente en 1,65** —la mediana, el p25 y el
p75 son los tres 1,65—.

**El granel no se convierte.** A granel Brotes guarda el precio **POR KILO** y el reporte ya
viene así: de **70 productos a granel cotejables, 63 dan exacto**. Por eso el script no
divide por nada y **no aplica la trampa del x1000 de §5**. De los 373 cargados, **129 son a
granel**.

**Las filas a $1,05 se descartan**: es el relleno que usa el sistema viejo para las filas sin
precio real, no un precio de un peso.

| | antes | después |
|---|---|---|
| catálogo original en $0 | **373** | **0** |
| visibles en la tienda en $0 | 190 | **0** |

**Medido releyendo los documentos de la base, no contando lo que se mandó:** los **373 de 373**
quedaron con `precio`, `costo` y `porcentaje 65` correctos, **0 fallaron**. Antes de escribir,
el script guardó los valores previos de los 373 documentos en `respaldo-precios.json`.

Los cinco controles que corren antes de escribir —y que abortan si alguno da distinto de 0—:
precio inválido, costo inválido o mayor o igual al precio, **pisar un precio ya cargado**,
margen que no dé 1,65, y precio fuera de $100–$200.000. Los cinco dieron **0**.

Dónde estaban: **206 en `OTRO`**, 93 en `FRUTICOR 1`, 32 en `MARTIN F.S`, 13 en `NATURA` y el
resto repartido en 10 listas más.

El script es `migracion/precios.js` (`--dry` no escribe nada y deja `informe-precios.txt`;
`--escribir` aplica). Los precios transcritos viven en `migracion/lista1.txt` como
`codigo|precio`, **644 filas con precio real**.

**Lo que queda decidir (es del dueño).** El reporte trae **37 códigos que no existen en
ninguna lista de Brotes** —contados contra el catálogo entero y **normalizando los ceros de
adelante**, porque hay productos cargados como `272` y `00295`—. Tres no son productos
—`000001`, `000148 Envios` y `000407 Saldo`—, así que son **34 productos reales del negocio
que no están cargados**. No se pueden crear solos: en Brotes **categoría y lista son
obligatorias** y el reporte no las trae. Hay que decidir a qué categoría y a qué lista van
antes de subirlos.

---

### J) FRUTICOR 1 fundida contra FRUTICOR-TODOS · **HECHO** (09/09/2026)

**Lo pedido:** que `FRUTICOR 1` desaparezca, que **no quede ningún producto repetido**, y
que **no se pierdan los códigos** —es con lo que buscan en el mostrador en vez de tipear el
nombre—. `FRUTICOR-TODOS` es la lista de Fruticor completa y **no cambia**.

**Por qué sobrevive el de FRUTICOR-TODOS pero con los datos del de FRUTICOR 1.** Medido
sobre los 52 nombres repetidos, el patrón era siempre el mismo: el de FRUTICOR-TODOS estaba
**oculto**, con el stock redondo que traía de YERCO (8 kg, 10 kg, 25 kg) y **con el precio de
YERCO**; el de FRUTICOR 1 estaba **visible**, con el stock real y el precio de este negocio.
Borrar el de FRUTICOR 1 sin más habría dejado el bicarbonato a **$2.600 en vez de $4.100** y
con 8 kg que no existen. Así que el documento que queda es el de FRUTICOR-TODOS —nombre, foto
y lista de Fruticor— y **recibe del otro el código, el precio, el costo, el stock, la
visibilidad y la categoría**.

| | antes | después |
|---|---|---|
| FRUTICOR 1 | 188 productos | **0, lista borrada** |
| FRUTICOR-TODOS | 883 | **883** (no entra ni sale ninguno) |
| OTRO | 208 | 236 |
| productos | 1491 | **1331** |

**160 fusiones y 28 mudanzas a `OTRO`.** Los 28 **no son de Fruticor** —tés Tucangua,
tostadas Molinos del Bosque, mieles Paneles del Mistol, goma xántica, espirulina— y por eso
no entran a FRUTICOR-TODOS; se mudan enteros, con su código.

**Medido releyendo la base:** 160 de 160 fusiones correctas (código y precio pasados, el
viejo borrado), 0 fallaron, 28 de 28 mudados, **0 códigos repetidos**, **0 códigos que
choquen ignorando los ceros de adelante**, 0 sin código, 0 en $0.

**Verificado abriendo la tienda:** `OREGANO EXTRA x 1 Kg` quedó en $9.150 con 420 g —los
datos del `000336 Oregano`—, `PAPRIKA x 1Kg` en $17.900 con 660 g, y `Lenteja turca` con
**7,5 kg** (5 kg + 2,5 kg sumados, porque el negocio la había recreado a mano). **0 nombres
repetidos** en las 952 que dibuja la tienda.

#### Las tres trampas del emparejamiento de nombres

YERCO escribe `MIJO PELADO x 5 kg` y el negocio `Mijo Pelado`. Cada versión del comparador
falló distinto, y las tres se vieron sólo mirando qué movía:

1. **Pedir 2 palabras en común** decía que `Oregano` no estaba en FRUTICOR-TODOS. Es una
   sola palabra: nunca podía llegar a dos. Daba **148 productos perdidos** que sí estaban.
2. **Sacar la medida sólo cuando viene con x delante** dejaba fuera `Mermelada De Higo
   C/Stevia **330Gr**`, que allá es `MERMELADA DE HIGO C/STEVIA x 330 gr` —el mismo
   producto—. Y exigir marcas que del otro lado no existen (`CACHAFAZ`) rompía el resto.
3. **Una sola palabra en común no alcanza** si enfrente el nombre dice tres cosas más:
   `Fibras` caía en `SALUTARIS FIBRA VEGETAL incaico x 250g` —granel a $7.420 el kilo contra
   un envase de 250 g a $23.400—, `Miel Paneles Del Mistol` en `GALLETA -ORGANICA- CACAO Y
   MIEL` y `Mango Trozado Congelado` en `MERMELADA DE MANGO`.

Y el desempate entre varios candidatos **no puede ser el precio solo**: `Lentejas` ($4.724)
se iba a `LENTEJA TURCA x 1 kg` ($5.200) en vez de a la lenteja común, y encima la turca ya
tenía su propio producto. Gana el que **agrega menos palabras**, y recién después el precio.

#### Lo que apareció de paso

El personal estaba **recreando a mano productos que ya existían**, con el código mal tipeado
—`272` por `000272`, `00295` por `000295`—, porque al buscar el código correcto no
aparecía. El catálogo usa **6 dígitos con ceros adelante**. Se normalizaron los 4 que
quedaban fuera de formato. **Falta que el buscador del panel encuentre `000272` cuando se
tipea `272`**, que es lo que evita que vuelva a pasar.


---

### K) La pantalla de Productos, como la queria el duenio · **HECHO** (17/09/2026)

Cuatro pedidos sobre `Productos`, más uno de la ficha:

1. **Al entrar no queda ninguna lista seleccionada.** Antes se restauraba la última usada y
   el catálogo aparecía recortado a un proveedor sin que nadie lo pidiera: el total de
   arriba no coincidía con lo de abajo y parecía que faltaban productos.
2. **La lista que se clickea ya no se va al primer lugar.** Saltaba al principio y las
   demás se corrían, así que la que uno acababa de mirar no estaba donde la había dejado.
   Ahora el orden es **alfabético fijo**.
3. **Se ven todas las listas de una.** El "Ver todas" pedía dos clics para llegar a una del
   fondo, y el primero no filtraba nada. Se sacó el colapso entero.
4. **Casilla "No mostrar ocultos", tildada por defecto**, en lugar del desplegable de
   visibilidad. Destildarla muestra también los ocultos, en el mismo orden alfabético.
   **Se perdió el filtro "solo ocultos"** que tenía el desplegable; nadie lo pidió.
5. **Los campos de la ficha del producto** vienen con el borde pintado del color del foco
   al **45%**, para que se vea dónde se escribe sin hacer clic antes. Un cliente no
   encontraba los campos. Acotado a `#productForm`: el resto del panel no cambia.

Verificado abriendo la página y ejecutando las funciones reales con datos de prueba: 4 de 4
pastillas sin recorte ni botón, orden idéntico después de clickear, la casilla filtra y
deja de filtrar, `#pNombre` en `rgba(95,168,122,0.45)` y `#searchInput` sin tocar, sin
errores de consola. Commit `b8bd5ff`.

---

### L) Entrar a Caja después de vender tardaba · **ARREGLADO Y MEDIDO** (18/09/2026)

**Lo reportado:** con la caja abierta, venden tocando **V** parados en Productos, y *"tarda
en cargar la venta en la caja"*.

#### Lo medido ANTES de tocar nada

Contra la base real, leyendo y sin escribir. Tres vueltas seguidas, en ms:

| etapa | v1 | v2 | v3 | lo que trae |
|---|---|---|---|---|
| `config/cajaConfig` | 90 | 65 | 91 | **no existe el documento** |
| `config/cajaEstado` | 68 | 75 | 67 | el puntero a la caja abierta |
| `cajas/<id>` | 83 | 66 | 89 | la caja |
| `cargarDatosCaja()` (3 en paralelo) | 117 | 116 | 90 | 22 ventas + 0 may. + 3 movimientos |
| `cargarVentasSueltas()` (2 en paralelo) | 93 | 112 | 92 | las 22 del día |
| historial (`limit 120`) | 75 | 88 | 75 | 11 cajas |
| **total** | **527** | **521** | **504** | |

**El tamaño no era el problema.** En toda la base hay 159 ventas, 11 cajas y 0 mayoristas;
el día más cargado fueron 22 ventas. Cada consulta tarda entre 65 y 117 ms **porque es una
ida y vuelta**, no por lo que trae. El problema era que salían **en seis tandas, una atrás
de la otra**, y que `switchSection('caja')` rehacía las seis **en cada visita**.

Para medirlo en el navegador -y para poder repetirlo- quedó `pruebas/caja-banco.html`:
carga `admin-caja.js` tal cual, trae la sección de `/admin` en vivo, y le pone a cada
consulta la demora medida arriba. Se abre con `npm run dev`.

#### Lo que se cambió

1. **Las nueve consultas, en tres tandas.** De las seis, solo tres dependían de la anterior:
   la config, el puntero y el historial no se necesitan entre sí; la caja necesita el
   puntero; y las cinco del final necesitan la caja. `cargarDatosCaja()` y
   `cargarVentasSueltas()` se esperaban una a la otra sin motivo.
2. **Volver a entrar no consulta nada.** `switchSection('caja')` ahora llama a
   `entrarACaja()`: si ya hay datos cargados de hace menos de 5 minutos, dibuja con lo que
   hay en memoria y **relee por detrás**; si son más viejos, espera la lectura como antes,
   porque dibujar plata de hace cuatro horas es mentirle a alguien que está contando. Una
   sola relectura a la vez, aunque se entre y salga diez veces.
3. **`saveVenta` le avisa a la Caja** (`cajaRegistrarVenta()`): la venta recién escrita se
   suma a `cajaVentas` y se redibuja, sin consultar. No se cuenta dos veces -se chequea el
   `docId`-, no entra si es de otra caja, y la mayorista hace lo mismo.

#### Lo medido DESPUÉS, con el mismo banco y la misma demora

| | antes | después |
|---|---|---|
| entrar por primera vez | 572 ms (6 tandas) | **282 ms (3 tandas)** |
| vender y entrar a la Caja | 565 ms | **1 ms** |
| entrar de nuevo sin cambiar nada | 564 ms | **2 ms** |

Las nueve consultas siguen siendo nueve: no se sacó ninguna lectura, se sacó la espera.
El dibujado tarda 1 ms.

**Verificado abriendo la página**: la sección dibujada por `renderCaja()` con la venta
recién hecha ya adentro (Ventas (23)), el arqueo cuadrando -efectivo + tarjeta = bruto, y
esperado = fondo + efectivo + ingresos − egresos-, las 10 cajas del historial en su tabla,
**cero errores de consola**, y el historial **sin parpadear** durante la relectura de atrás
(muestreado cada 20 ms: ninguna muestra en blanco).

`pruebas/t-caja-entrar.js` (39 asertos) afirma todo eso contra el fuente real: cuenta las
tandas **por el momento en que sale cada consulta**, no por milisegundos, así que no depende
de lo rápida que esté la máquina. **Contra el commit anterior fallan 25 de 39** (6 tandas:
1+1+1+3+2+1, y no existen ni `entrarACaja()` ni `cajaRegistrarVenta()`); los 14 que pasan son
los que cuidan que no se haya perdido nada: las mismas nueve consultas, la pantalla dibujada,
el resumen del historial.

**El precio de dibujar primero y leer después:** si alguien **edita o borra una venta**
desde la sección Ventas y entra a la Caja, el primer dibujado muestra el número viejo y la
relectura de atrás lo corrige medio segundo después. Se corrige solo, y no se tocó ninguno
de esos dos caminos para no meter mano en más lugares de un panel que está vendiendo. Si
alguna vez molesta, el arreglo es una línea: `_cajaCargadaEn = 0` al editar y al borrar.

**Lo que sigue abierto:** `config/cajaConfig` **no existe** en la base, así que la Caja usa
los valores por defecto (tolerancia $500, exige motivo si difiere, arqueo no ciego). Es una
ida y vuelta por carga para traer un documento que no está. No se tocó: crearlo es escribir
en producción, y eso se avisa antes.

---

### M) Variantes: presentaciones, escalas de granel y cajas cerradas · **SUBIDO A PRODUCCIÓN el 27/09/2026** (hecho el 25/09)

Pedido del comercio (24/09): un producto que viene en varios tamaños es UNO —una tarjeta en
la tienda, una fila en la venta— y cada tamaño tiene su costo, su ganancia y su stock.
- **Etapa 1, presentaciones:** maní x 80 g y x 160 g, alfajor x1 y x12. Si falta una, la
  venta ofrece la que la cubre (dos de 80 g en vez de una de 160 g).
- **Etapa 2, escalas de granel:** yerba en bolsas de 1, 3 y 5 kg; se cobra la escala más
  grande que no supera lo que se lleva, avisa si llevando más paga menos, y el stock sale de
  la bolsa de la escala, después de la siguiente y después de la anterior, avisando la mezcla.
- **Etapa 3, caja cerrada:** la caja se cobra a precio mayorista; los sueltos, a precio normal.
- **Etapa 4, migrar los grupos de YERCO:** **no se hace** hasta que el dueño lo pida.
- **El formulario:** con más de un tamaño, la tabla "Costo y precio de cada bolsa" es el
  único lugar de carga (lo de arriba se esconde).
- **Sin stock suficiente la venta NO se puede hacer** (26/09), para cualquier producto: ni
  agregar más de lo que hay (los gramos, una unidad más, la cantidad de la línea) ni
  registrarla. El aviso dice cuánto hay y que se cargue en Stock con "Agregar stock". El
  25/09 solo avisaba y dejaba "Registrar igual"; el dueño pidió que no deje.
- **El aviso de la mezcla de bolsas, con palabras simples** (26/09): "No alcanza la bolsa de
  2 kg", de qué bolsa sale cada parte y lo que costó, y cuánto se gana ("$1.300 en vez de
  $1.600") en un recuadro de color. Sin la palabra "escala" en la venta.
- **Stock: "Agregar stock"** en cada fila suma lo que llegó (el lápiz corrige el total).
- **Productos: un producto con presentaciones es una fila**, con un panel que muestra cada
  tamaño y "Editar presentaciones".

Está en commits locales, probado en el sandbox; **no se subió**. Pruebas: 2989 en 71 suites.

**Antes de subirlo, que la clienta cargue el stock.** Con el freno, lo que figura sin stock
no se puede vender. En producción (lectura del 26/09): de 344 productos visibles, 123 están
en 0 y 31 en negativo; de los 211 vendidos en los últimos 30 días, 35 hoy están en negativo
(97 renglones: se vendieron sin stock cargado) y 31 en 0. Esos, sin cargarles stock, van a
quedar frenados en el mostrador.

**Al subirlo** (solo cuando lo pida el dueño, y con la clienta sin usar el sistema):
- desplegar las functions `registrarCambioDeCosto` y `descontarStockPedido` (esta cambió: compara
  contra la escala que se cobró y la caja cerrada contra el mayorista);
- backfill de `costoActualizadoEn` para el momento de la subida;
- si se decide el pendiente 1 de abajo, desplegar también las reglas.

**Subido el 27/09/2026**, con la clienta sin usar el sistema (lo pidió el dueño):
- push a `main` hasta `1ddf88e` (M, N y los arreglos de la revisión del 27/09). Vercel publicó y se
  comprobó que sirve los mismos archivos que el repo (panel, módulos, `app.min.js`, estilos);
- functions: `descontarStockPedido` actualizada y `registrarCambioDeCosto` creada (southamerica-east1),
  sin errores en sus logs;
- `costoActualizadoEn` cargado en los 1316 productos (27/09, 18:46; solo ese campo, probado primero
  en uno). Los avisos de costo viejo empiezan a salir desde el 27/10 en los que no cambien de costo;
- la tienda y la pantalla de ingreso del panel cargan sin errores (sin iniciar sesión en el panel);
- las reglas no cambiaron: el pendiente 1 de abajo sigue sin decidir.

**Lo que falta después de subir:**
- **avisarle a la clienta del freno de stock**: el 27/09 había 154 de los 344 productos a la venta sin
  stock (123 en 0 y 31 en negativo). Esos no se pueden vender en el mostrador hasta cargarles stock con
  "Agregar stock";
- probar el ticket del pedido en la impresora térmica;
- las ventas viejas guardadas como envío sin cargo (el default de antes) siguen diciendo "Envío" en la
  lista y en el ticket hasta que se editan: si se quieren pasar todas a retiro, es un cambio de datos
  para decidir con la clienta;
- **la migración (etapa 4)**: antes, hablar con la clienta. Hasta entonces el sistema anda con los
  productos como están (no se agrupan solos).

**Pendientes (anotados el 25/09/2026):**

1. **Los pedidos telefónicos no se pueden crear desde el panel.** `firestore.rules` solo deja
   crear pedidos web (`origen == 'web'` y el `clienteAuthUid` de quien escribe); el admin tiene
   `update, delete` pero no `create`, así que "Nuevo pedido" da PERMISSION_DENIED. Está así desde el
   primer commit (11/08); en producción había 0 pedidos, así que no afectó a nadie. Arreglo
   propuesto: `allow create: if isAdmin();` en `/pedidos` y desplegar las reglas. **Decisión tuya.**
2. **Convertir un pedido web cambiando cantidades no mueve el stock.** Si el pedido ya
   descontó (la tienda y el servidor), la venta no descuenta nada: la diferencia entre lo
   pedido y lo vendido no se suma ni se resta. Viene de antes de las variantes.
3. **Un granel que sale de dos bolsas puede diferir en $1 del total.** Cada renglón se
   redondea por separado (precio × gramos de su bolsa), y la suma puede diferir en $1 del
   total que vio el cliente o el diálogo de gramos.
4. **El ticket térmico (de Jero) imprime una línea por bolsa** (anotado el 26/09/2026, a
   pedido del dueño; no hay impresora térmica a mano para probarlo). Un granel que salió de
   dos bolsas sale como "Maní Pelado 500 g $800" y "Maní Pelado 1,5 kg $2.400": el total
   está bien, pero el cliente ve dos renglones del mismo producto. Arreglo propuesto: que
   `ticketDocumento` (admin-ticket.js) junte los renglones de un mismo granel con escalas en
   uno, como `vistaItemsVenta` en la venta ("Maní Pelado 2 kg $3.200"), sumando los
   subtotales de cada renglón para que el total no cambie. Probarlo con la impresora.

### N) Pedidos del 26/09 en el panel, e "Inicio del día" (experimental) · **SUBIDO A PRODUCCIÓN el 27/09/2026** (hecho el 26-27/09)

- **Productos:** las listas de proveedores detrás del botón "Ver listas de proveedores"
  (abierto de entrada), en un recuadro y con buscador. La elegida ya no salta al principio:
  siempre en orden alfabético, solo marcada.
- **Etiquetas:** el botón de la ficha imprime la HOJA A4 llena (24, 14, 40 o 65 por hoja,
  hasta 5 hojas, con o sin precio). Antes era una sola etiqueta y el resto de la hoja se perdía.
- **Caja:** un ingreso o egreso se puede **deshacer** mientras la caja está abierta. No se
  borra: queda tachado con "DESHECHO", quién y cuándo, y deja de contar (cierre, planilla y PDF).
- **Centro de avisos (era "Inicio del día"; EXPERIMENTAL, a pedido del dueño para ver qué sale):** una sección nueva,
  la primera al entrar, pensada para la dueña (`admin-inicio.js`). Muestra cómo fue ayer
  (neto, ventas, ganancia, contra el mismo día de la semana anterior, lo más vendido), lo que
  **se vende y está sin stock** (con "Agregar stock" ahí mismo; una bolsa vacía de un granel
  que tiene otra va aparte), los **costos viejos de lo que se vende**, de a 10 y con el mismo
  editor que sale al vender, lo que **se está por terminar** al ritmo del último mes y la caja
  abierta de otro día. Lee las ventas de 30 días una vez por día (~250 lecturas en producción).
  **El aviso de costos depende del backfill de `costoActualizadoEn`** (hecho al subir, el 27/09): sin fechas dice que no
  se sabe (no dice "al día"). El dueño la vio y le gustó; pidió dos ajustes, ya hechos: **el
  stock negativo no aparece** (ojo: el mostrador ya no vende sin stock, pero un pedido web todavía puede
  dejarlo en negativo; esos no se ven. **Decidido por el dueño el 26/09: quedan ocultos**), y en "Revisar costos" **solo
  sale de la lista el costo que se cambia** (o el que se tilda "Sigue igual"); al vender el
  editor sigue confirmando todo.
- **Ticket del pedido:** "Imprimir ticket del pedido" en la ventana del pedido
  (`admin-ticket-pedido.js`), para darle al cliente cuando retira. Misma impresora y formato que el
  ticket de la venta. Si el pedido ya se cobró, salen los renglones de la venta y el medio de
  pago. **Falta probarlo con la impresora térmica.**
- **Clientes del local en la venta:** el buscador de cliente de la venta (minorista y
  mayorista) muestra también los clientes cargados en el panel, no solo los que entraron con
  Google, y trae "Agregar cliente nuevo" (`admin-clientes.js`). La ficha avisa si ya hay uno
  con ese teléfono o DNI (la casilla de promociones se sacó). En el menú: "Clientes del local"
  y "Clientes de la web". Comprar en la TIENDA sin entrar con Google es otra cosa (reglas,
  functions y protección contra abuso): no se hizo.
- **Ventas con otra cara (experimental):** encabezado, números con íconos, la lista agrupada
  por día con lo cobrado en el día, filas con etiquetas de color, y la ventana de la venta más
  clara. Mismos ids y funciones.

- **La venta arranca en Retiro** (minorista y mayorista). En producción los envíos están
  apagados y el botón se esconde, pero cada venta nueva arrancaba igual en "envío": decía
  "Envío GRATIS" y se guardaba como envío. Venía de antes.

- **Los buscadores, bien a la vista** (opción A, elegida por el dueño): más altos, con borde
  verde y la lupa más grande, en Ventas (minoristas y mayoristas), Pedidos, Clientes del local
  y de la web, Cupones, Productos (también el de las listas de proveedores), Stock, Insumos,
  Proveedores e Historial. Es solo CSS (`.search-box.campo-destacado`); el de Proveedores
  además pasó a tener lupa, como los demás.

- **Costos viejos: las bolsas y presentaciones de un producto van juntas** (Centro de
  avisos). Cada una tiene su costo y su fecha; aparecen una abajo de la otra, y también
  la que no se vendió sola en el mes si el producto sí se vende (antes la bolsa de 2 kg
  del maní no salía nunca).
- **El tamaño en el nombre, en todos los avisos del Centro**: "Maní Pelado x 1 kg", con la
  misma forma que la otra bolsa ("Maní Pelado x 2 kg"). También en la ventana de revisar
  costos y en los avisos de stock al vender, que decían "Maní Pelado (1 kg)".
- **Formulario del producto, bien a la vista** (27/09): al crear o editar un producto, los
  campos, los desplegables y los botones resaltan (la misma receta que los buscadores). Es
  solo CSS; los precios que se calculan solos quedan apagados, porque ahí no se escribe.
- **El costo de una bolsa, por bolsa** (27/09): la ventana de costos (al vender, desde el
  Centro de avisos o desde Productos) pide lo que costó la bolsa entera, como el
  formulario, y al lado muestra el kilo, el precio y el mayorista que quedan. En la lista
  de productos, el panel de las bolsas tiene la columna Costo: tocarla abre esa ventana con
  todas las bolsas del producto. Ojo: la bolsa de 3 kg cargada a $2.000 se ve como $2.001,
  porque el kilo se guarda en pesos enteros ($667). Se decidió dejarlo así (27/09): un "?"
  lo explica donde aparece el costo de una bolsa, y dice primero que NO se pierde dinero.

- **Arreglos de la revisión del 27/09** (15 puntos, todos con su prueba):
  - la ventana de costos ya no cambia sola el costo de una bolsa de menos de 1 kg que no se
    tocó (el redondeo de ida y vuelta entre la bolsa y el kilo); lo escrito que da el mismo
    kilo se confirma con la fecha y se dice ("quedó igual por el redondeo del kilo");
  - el aviso al vender y el Centro de avisos muestran el costo de la bolsa, como lo pide la
    ventana ("$2.001 la bolsa ($667 el kilo)");
  - los nombres no repiten el tamaño ("x 25 Kg x 25kg"), no agregan el nombre público como
    tamaño, y las bolsas de un producto usan todas el nombre interno;
  - el "?" dice "unos pesos" (hasta $12 en una bolsa de 25 kg) y en la ventana va abajo;
  - guardar dos veces seguidas no escribe dos veces, y un guardado no cierra otra ventana;
  - los atajos de teclado no actúan detrás de una ventana abierta;
  - con los envíos apagados, editar una venta vieja guardada como envío sin cargo la pasa a
    retiro (las que cobraron envío quedan como están);
  - la vista previa muestra la caja cerrada, la oferta y el precio real (el redondeado);
  - la columna Costo y la ventana hacen la misma cuenta; una venta que sacó de dos bolsas
    cuenta una vez al ordenar;
  - el sandbox desde la vista previa no se corre de puerto: si el 5173 está ocupado, no arranca.

Pruebas: 3580 en 85 suites.

### O) Stock: un producto con bolsas o presentaciones es un bloque · **SUBIDO A PRODUCCIÓN el 28/09/2026**

Pedido del dueño: en Productos, un producto con varias bolsas ya era una fila, pero en Stock,
buscando "Mani", salían separadas la de 1 kg y la de 3 kg, y la de 1 kg (la principal) sin el
tamaño en el nombre.
- **Stock:** ahora es un bloque, como en Productos. Arriba van la foto, el nombre, "2 bolsas" (o
  "3 presentaciones") y la categoría. Abajo, **siempre a la vista** (lo eligió el dueño), una fila
  por tamaño ("1 kg", "3 kg"), cada una con su casilla, su stock, "Agregar stock" y el lápiz.
  `agruparParaStock` (admin-variantes.js) arma la lista y `renderStockList` (admin.html) la dibuja.
  - Se agrupa antes de paginar: una página son 20 productos, no 20 tamaños.
  - El bloque va donde aparece el primero de sus tamaños: con "Menor stock", a la altura de su
    bolsa más vacía.
  - Buscando "3 kg" sale el bloque entero, con esa bolsa resaltada. "Seleccionar los visibles"
    alcanza solo a las que coinciden: la de 1 kg se ve, pero no entra en la carga en tanda. (Lo
    encontró la revisión de código: antes del arreglo, le sumaba también a la de 1 kg.)
  - El nombre del bloque va sin el tamaño y sin paréntesis vacíos ("Yerba Mate (500 Gr)" ->
    "Yerba Mate"). `baseDeNombre` no se tocó, porque también arma el nombre que se guarda.
  - Si un tamaño es otro producto (enganchado con "Asociar uno existente"), su nombre va abajo
    del tamaño, chico: en el sandbox, "1 Kg" dice abajo "Te Verde Tostado". (Lo encontró la
    segunda revisión, antes de subir: la fila decía solo "1 Kg".)
- **El nombre con su tamaño** (`_stkNombre`, admin-stock.js): las ventanas de "Agregar stock" y
  de corregir, el aviso, el historial y la carga en tanda dicen "Mani prueba x 1 kg". Es solo lo
  que se muestra: el nombre guardado del producto no cambia.
- **Visto en el celular (viene de antes, no se tocó):** las filas de Stock no entran en una
  pantalla angosta. El nombre queda tapado y el lápiz cortado, tanto en las filas sueltas como en
  el bloque (ahí no se ve el "1 kg"). Si se quiere, se acomoda aparte.

**Revisión antes de subir (28/09):** además del arreglo de arriba, quedaron anotados sin hacer
(menores):
- un nombre con fracción ("1/2 KG") queda raro en el bloque ("YERBA PLAYADITO 1/"). Es lo de las
  fracciones de CONTEXTO §7.3, y no hay grupos así;
- buscando "3 kg", el texto dice "Seleccionar los 1 visibles" con dos filas a la vista. Es a
  propósito: la de 1 kg no entra en la carga en tanda;
- con muchos grupos, agrupar tarda más en cada tecla del buscador: 0,7 ms hoy (1 grupo) y 12,7 ms
  con 400 (medido con 1316 productos). Mirarlo después de la migración;
- en Compras la bolsa principal sigue sin el tamaño ("Mani prueba"): el nombre con el tamaño se
  agregó solo en Stock (**arreglado el 29/09**, §R);
- código: `agruparParaStock` repite el recorrido de `agruparParaTabla`, la carga en tanda repite
  la regla de `_stkNombre`, y queda un `if` que nunca se cumple;
- si un tamaño se cargó con el mismo nombre pero con un punto de más ("Mani pelado."), la fila
  repite el nombre abajo, chico. No molesta.

En producción hoy hay un solo grupo, AJI MOLIDO EXTRA (1 kg por peso; 250 g y 500 g por unidad):
en Stock va a ser un bloque "AJI MOLIDO EXTRA · 3 presentaciones" con las tres filas.

Pruebas: `pruebas/t-stock-agrupado.js`, 54 asertos (fallan contra el commit anterior). Total:
3634 en 86 suites. Probado en el sandbox con clics de verdad (agregar y corregir el stock de un
tamaño del bloque, y dejarlo como estaba).

### P) Etiquetas en papel térmico adhesivo · **SUBIDO A PRODUCCIÓN el 28/09/2026**

Pregunta del dueño: si "Imprimir etiquetas" sirve para una térmica con papel adhesivo. **Ya
servía**: en Formato están los rollos térmicos (58 × 40, 50 × 30 y 40 × 30 mm, y "Personalizado"
con la casilla "Térmica"), y con un rollo térmico aparece "Rollo continuo":
- **tildado** (viene así): papel de ticket adhesivo, en tira. Salen todas juntas y se cortan con
  tijera;
- **destildado**: rollo de etiquetas ya cortadas (troquelado), el de las impresoras de etiquetas.
  Cada etiqueta es su propia página, del tamaño exacto de la etiqueta.

Lo que se cambió (`admin-etiquetas.js` y la ayuda en `admin.html`):
- **El rollo de 50 × 25 mm**, la etiqueta adhesiva térmica más común. El código sale al 123% y
  entra de sobra; en el sandbox, con "Aceite De Almendras Tostado" y el precio, no se sale nada.
- **En la térmica el texto va en negro puro.** El gramaje (#333) y el código interno (#666) iban en
  gris, y la térmica no imprime grises: los imita salteando puntos, y en letra chica sale
  desflecado. En A4 siguen en gris.
- **Se acuerda de lo último que se usó** (lo encontró la revisión antes de subir): el formato,
  "Rollo continuo" y la separación se guardan al imprimir y vuelven la próxima vez que se abre la
  ventana, en ese navegador. Antes volvía siempre a "Hoja A4" y con "Rollo continuo" tildado: con
  un rollo de etiquetas ya cortadas, olvidarse de destildarlo un día imprimía una tira corrida y se
  perdía esa tanda.
- **La ayuda de "Rollo continuo", en palabras simples**: decía "troquelado"; ahora dice "si el
  rollo trae las etiquetas ya cortadas, separadas una de otra" y que se recuerda.

Para tener en cuenta (no se tocó; falta probarlo con la impresora, como el ticket):
- en rollo continuo el largo de la tira lo decide la impresora: Chrome descarta
  `@page{size:58mm auto}` (no es una medida válida; lo mismo pasa en el ticket). Si la tira sale
  partida en varias páginas, en la configuración de la impresora hay que elegir el papel de rollo
  más largo;
- el botón de la ficha del producto sigue imprimiendo solo hojas A4 (pedido del comercio del
  26/09); las térmicas se imprimen desde "Imprimir etiquetas".

Pruebas: 6 asertos nuevos en `pruebas/t-etiquetas.js` (148) y `pruebas/t-etiquetas-recuerda.js`
(17, que fallan contra el commit anterior). Total: 3660 en 87 suites. Probado en el sandbox: se
eligió el rollo de 50 × 25 sin "Rollo continuo", se recargó la página y volvió así.

**Subido el 28/09/2026** (O y P juntos, pedido por el dueño después de la revisión de código): push a
`main` hasta `86d51dd`. Vercel sirve los mismos archivos que el repo (`admin.html`,
`admin-etiquetas.js`, `admin-variantes.js`, `admin-stock.js`, `app.min.js`, `styles.min.css`) y los
`.md` no se publican. La tienda y la pantalla de ingreso del panel cargan sin errores (sin iniciar
sesión) y el panel ya trae lo nuevo. Las functions y las reglas no cambiaron. Falta probar las
etiquetas con la impresora térmica, junto con el ticket.

### Q) Vender sin stock suficiente: se avisa y se deja · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño: el freno del 26/09 no dejaba vender, por ejemplo, 3 bolsas de maní de 80 g con 2
en stock. Ahora se puede, con un aviso claro. Y el Centro de avisos muestra lo que está en negativo.
- **Un solo interruptor:** `FRENAR_VENTA_SIN_STOCK` (admin-variantes.js), en `false`. Ya cambió dos
  veces (el 25/09 avisaba, el 26/09 frenaba, el 29/09 avisa): para volver a frenar alcanza con poner
  `true`, porque todo lo que frenaba pregunta ahí (`stockFrena`). Las pruebas del freno siguen
  corriendo con el interruptor prendido.
- **Al vender** (mostrador y mayorista), se agrega y se cambia la cantidad sin freno. La línea dice
  en amarillo "Solo hay 2 unidades en stock: va a quedar en negativo" (o "Sin stock: ..."). El
  diálogo de gramos deja agregar y avisa ("Ojo: quedan 220 g en stock. Se puede vender igual, y el
  stock va a quedar en negativo."). La otra presentación vuelve a ofrecer "Agregar la de 160 g
  igual". El granel con bolsas se agrega aunque no alcance, con el aviso de la mezcla ("faltan 7,5
  kg... queda con el stock en negativo").
- **Al registrar**, si algo no alcanza sale "Stock insuficiente", con el ícono amarillo: "Estás por
  vender más de lo que tenés en stock", cada producto con cuánto hay, cuánto se vende y en cuánto
  queda ("Va a quedar en -1 unidad."), que se puede vender igual y que después se carga en Stock con
  "Agregar stock". Botones: "Vender igual" y "Revisar la venta".
- **Centro de avisos:** la tarjeta de lo que se vende sin stock ahora incluye el negativo ("3
  productos que se venden están sin stock o en negativo"), cada uno con "se vendió más de lo que
  había cargado", y el texto ya no dice que el sistema no deja vender.

Probado en el sandbox con clics de verdad: 3 castañas con 2 en stock y 1 harina que estaba en -2
(el aviso con los dos, "Vender igual", y quedaron en -1 y -3), el Centro con los negativos, y el
diálogo de gramos con 500 g de un producto que tiene 220 g.

**Revisión de código (29/09), anotado sin hacer:**
- el negativo que no se vendió en el último mes solo se cuenta ("Además hay N productos..."), no se
  lista: **decisión del dueño**, si lo quiere en la lista también;
- el granel con bolsas avisa dos veces (la mezcla al agregar y "Stock insuficiente" al registrar), y
  la otra presentación también;
- una bolsa en negativo, con otra bolsa que tiene stock, sale en "Bolsas vacías" sin decir que está
  en negativo;
- Enter confirma "Vender igual" (el foco arranca ahí, como en los otros avisos);
- el freno queda en el código detrás del interruptor: son dos modos para mantener.

Pruebas: `t-escalas.js` (242: las del freno con el interruptor prendido, y 25 nuevas del aviso),
`t-variantes.js` (238) y `t-inicio.js` (89). Total: 3688 en 87 suites.

**Subido el 29/09/2026** (pedido por el dueño, con la clienta usando el sistema: se vio antes que era
seguro, porque solo cambia el panel, la pestaña abierta sigue con lo viejo hasta recargar, y Vercel
sirve el panel con `no-store`): push a `main` hasta `a2f3f77`. Vercel sirve los mismos archivos que
el repo, la tienda y la pantalla de ingreso del panel cargan sin errores (sin iniciar sesión), y el
panel ya trae el aviso. La clienta lo ve al recargar (F5). Functions y reglas, sin cambios.

### R) Cargar compra: las bolsas de un producto van juntas y se cargan por bolsa · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño: en Proveedores > Cargar compra, "Mani RC" de 1 kg y de 3 kg salían separados,
como dos productos distintos, y el costo se pedía por kilo. Ahora va como en Productos y Stock
(`admin-compras.js` y el CSS en `admin.html`):
- **En la lista para agregar**, las bolsas (o presentaciones) de un producto van en un recuadro,
  "Mani RC · 2 bolsas", cada una con su tamaño, también la principal ("Mani RC x 1 kg"). Una bolsa
  dice lo que cuesta la bolsa, con el kilo entre paréntesis ("$999 la bolsa ($333 el kilo)"); la de
  1 kg, solo la bolsa. El buscador encuentra por el nombre de la tienda, el interno, el que se ve
  con el tamaño o el código. Buscando "Mani RC" no salía la de 1 kg, que en la tienda se llama
  "Mani Recubierto de Chocolate".
- **En "Lo que entró"**, las bolsas de un producto van juntas en un recuadro, de menor a mayor,
  donde entró la primera. Una bolsa pide "Costo de la bolsa", y al lado dice cómo queda el kilo
  ("$400 el kilo"), como en el formulario del producto, con el "?" del redondeo. La cantidad sigue
  en gramos, porque el stock va en gramos.
- **Las cuentas:** el subtotal de una bolsa sale de lo que costó la bolsa: 3 kg a $1.000 son
  $1.000, no $999 del kilo redondeado. El costo se sigue guardando por kilo, con la cuenta del
  formulario (`kiloDeBolsa`). Si se vuelve a escribir la misma bolsa que ya tenía, queda el kilo
  que tenía: la ida y vuelta no es exacta y salía como un cambio de costo. Cada bolsa de la compra
  guarda además `costoBolsa` y `gramosBolsa`.
- **Al guardar:** el resumen dice "6 kg a $1.200 la bolsa". El aviso de costos dice "Mani RC x 3
  kg: $999 → $1.200 la bolsa ($333 → $400 el kilo)". Al ver o exportar la compra sale
  "$1.200/bolsa". Las compras viejas se ven como antes.
- Si admin-variantes.js no carga, todo sigue como antes: por kilo y sin recuadros.

Probado en el sandbox con clics de verdad (ANDNUTS, Mani RC de 1 y 3 kg). Los recuadros salen en
las dos listas. Se cargaron 6000 g de la de 3 kg a $1.200 la bolsa ($400 el kilo, $2.400), 2000 g
de la de 1 kg a $500 y 1 kg de Tostada Integral por kilo: total $9.500. La compra #0007 se guardó
con el stock sumado en gramos y el costo actualizado a $400 el kilo, y "Ver" muestra
"$1.200/bolsa".

Anotado sin hacer: en la ficha del proveedor, "No se vendieron en 90 días" sigue mostrando cada
bolsa por separado, y la principal con el nombre de la tienda (**hecho el 29/09**, §T).

Pruebas: `pruebas/t-compras-bolsas.js` (56, fallan contra el commit anterior), y se ajustaron
`t-exportar.js` (58) y `t-lector-compra.js` (24). Total: 3745 en 88 suites.

**Revisión independiente (29/09), después del commit:** no encontró errores en las cuentas. Se
agregó un aviso: si una bolsa queda con menos gramos que una bolsa (se escribió 2 pensando en 2
bolsas de 3 kg), al guardar sale "Revisá la cantidad", con "Volver y corregir" o "Guardar igual".
Sin eso se cargaban 2 g y la cuenta daba $8 en vez de $24.000, sin que nada lo marcara. Además, el
buscador arma el nombre con el tamaño solo si no encontró por los otros nombres (más liviano con
los proveedores grandes). `t-compras-bolsas.js` quedó en 63 (3 fallan sin el aviso). Probado en el
sandbox: 2 g de la bolsa de 3 kg, sale el aviso, "Volver y corregir" no guarda nada. Anotado sin
hacer: al ver una compra guardada, las bolsas siguen una por renglón, con el tamaño en el nombre
(**hecho el 29/09**, §U).

### S) Proveedores: al borrar la búsqueda vuelven todos · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño: en Proveedores, buscando un proveedor y borrando después, la lista se quedaba
con lo que había encontrado. Pasaba después de tocar un proveedor, o de cambiar el período, con
algo escrito: la lista se volvía a dibujar solo con los que coincidían, y el buscador, que filtra
escondiendo y mostrando (`provBuscar`), no tenía de dónde sacar a los otros. Ahora
`renderProveedores` (`admin-proveedores.js`) dibuja todos y esconde los que no coinciden. Si no
coincide ninguno, el cartel "Ningún proveedor coincide" va después de las filas, como lo pone
`provBuscar`, que lo saca cuando vuelve a haber resultados. El buscador de proveedores de
Productos no tenía el problema, porque se dibuja entero en cada tecla.

Probado en el sandbox con clics y teclas de verdad. Primero: "andnuts", tocar ANDNUTS y borrar;
vuelven los 20 y ANDNUTS sigue abierto a la derecha. Después: "zzz" y cambiar a 30 días (sale el
cartel) y borrar; vuelven los 20, sin cartel.

Pruebas: 6 nuevas en `pruebas/t-prov-lista.js` (35; 4 fallan contra el commit anterior). Total:
3751 en 88 suites.

### T) La ficha del proveedor: los tamaños de un producto van juntos · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño, después de §R: en la ficha de ANDNUTS, "No se vendieron en 90 días" mostraba "Mani
Recubierto de Chocolate" (la bolsa de 1 kg, con el nombre de la tienda) y "Mani RC x 3 kg" por
separado. Ahora, en toda la ficha (`admin-proveedores.js` y el CSS en `admin.html`), los tamaños de
un producto van en un recuadro, "Mani RC · 2 bolsas", cada uno con su tamaño ("Mani RC x 1 kg"):
- **No se vendieron:** el recuadro con los tamaños que no se vendieron. Si una bolsa se vendió,
  queda la otra, y la cabecera sigue diciendo cuántas tiene el producto.
- **Los 10 más vendidos y el resto:** el producto entero es un puesto, con lo que facturaron sus
  tamaños juntos. En el recuadro va arriba el total y abajo lo de cada tamaño. La cantidad total va
  solo en las bolsas: sumar unidades de presentaciones distintas (x1 con x12) no dice nada. Un
  producto que ya no está en el catálogo va suelto, como siempre.
- **La lista de proveedores:** "Lo que más deja" sale del mismo ranking agrupado, así dice lo mismo
  que el primer puesto de la ficha.
- **La exportación (PDF y Excel):** igual que en pantalla, con el producto ("Mani RC (2 bolsas)") y
  abajo cada tamaño ("· Mani RC x 1 kg"). En "No se vendieron", que va por categoría, el producto va
  entero en la categoría de su principal: cada tamaño guarda la suya, y si eran distintas salía
  partido en dos bloques (lo encontró la revisión).
- **Los números de la ficha** (productos en el catálogo, cuántos se vendieron, "No se vendieron
  (N)") siguen contando cada tamaño, como la pantalla de Productos.
- Si admin-variantes.js no carga, todo sale como antes.

Probado en el sandbox con clics de verdad. En "No se vendieron" de ANDNUTS, el recuadro del Mani RC
muestra las dos bolsas. Después se hicieron dos ventas de prueba (4 kg, que se cobra como la bolsa de
3 kg, y 500 g, que sale de la de 1 kg), y la ficha muestra el puesto 4 "Mani RC · 2 bolsas", con 4,5
kg y $2.358, y abajo cada bolsa. En la tarjeta angosta, la cabecera baja de línea en vez de cortarse.
Quedaron en el sandbox las ventas #41 y #42 y las compras #7 y #8 de prueba.

Pruebas: `pruebas/t-prov-bolsas.js` (30; 21 fallan contra el commit anterior), y se ajustaron
`t-exportar.js` y `t-prov-lista.js`. Total: 3788 en 89 suites.

**Revisión independiente (29/09):** no encontró errores en las cuentas ni en lo que se muestra
(probó además 800 catálogos al azar, con y sin admin-variantes.js). Lo que encontró y se arregló:
"Lo que más deja" y la exportación partida por categoría (arriba). Anotado sin hacer, menores:
- un tamaño que se vendió y después se depuró sale suelto en lo vendido, porque los depurados no
  entran en los grupos (tampoco en Productos ni en Stock);
- la cabecera dice cuántos tamaños tiene el producto ("2 bolsas") aunque en el recuadro se vea uno
  solo: el otro es de otro proveedor, está oculto o ya se vendió (**se sacó el "2 bolsas" el 29/09**,
  §V);
- "El resto de lo vendido (N)" cuenta productos, y los otros números de la ficha cuentan tamaños;
- los recuadros se reconocen por un campo `grupo` (en Compras y acá). Ningún producto tiene un
  campo con ese nombre; si algún día se agregara, habría que cambiarlo.

### U) Una compra guardada: las bolsas de un producto van juntas · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño: al abrir una compra ya guardada, cada bolsa salía en su propio renglón. Ahora van
juntas en los tres lugares donde se ve una compra guardada (`admin-compras.js`, `admin-deudas.js` y
el CSS en `admin.html`):
- **Ver**, en las compras de la ficha del proveedor: las bolsas de un producto van en un recuadro,
  con el nombre del producto y lo que se pagó por todas ("Mani RC $3.400"). Abajo va cada bolsa con
  cuántas entraron ("Mani RC x 3 kg · 6 kg (2 bolsas) · $1.200/bolsa · $2.400").
- **Exportar**, en PDF y Excel: el producto va en su fila, sin monto, porque en la columna de
  subtotales se sumaría dos veces. Abajo va cada bolsa ("· Mani RC x 3 kg (2 bolsas)").
- **Deudas**, al desplegar una compra: una fila con el producto y el total, y abajo cada bolsa con
  una raya verde a la izquierda.
- La cabecera no dice "2 bolsas", que son los tamaños que tiene el producto: en una compra se
  leería como las bolsas que entraron.
- Una compra de antes de §R también se agrupa, según el catálogo de hoy. Sus bolsas se ven por
  kilo, como se cargaron.

Probado en el sandbox con clics de verdad: "Ver" de la compra #7, y una compra de prueba (#9) que
quedó como deuda, desplegada en Deudas. Pruebas: 9 nuevas en `pruebas/t-compras-bolsas.js` (72), y
se ajustó `t-exportar.js`. Total: 3797 en 89 suites.

### V) Los recuadros, sin "2 bolsas" · **SUBIDO A PRODUCCIÓN el 29/09/2026**

Pedido del dueño: la cabecera de los recuadros de Cargar compra y de la ficha del proveedor decía
"Mani RC · 2 bolsas" (o "· 2 presentaciones"), que son los tamaños que tiene el producto. Se leía
como las bolsas que entraron o que se vendieron, y a veces el recuadro mostraba una sola. Ahora
dice solo el nombre del producto, "Mani RC". Vale para la lista para agregar, "Lo que entró", lo
vendido y lo que no se vendió de la ficha, y su exportación (sin "(2 bolsas)"). Stock y Productos
siguen como estaban: ahí se ven siempre todos los tamaños.

Probado en el sandbox. Pruebas: `t-compras-bolsas.js` (73) y `t-prov-bolsas.js` (32), con una que
verifica que ninguna cabecera diga cuántas bolsas o presentaciones. Total: 3800 en 89 suites.

**R a V, subidos el 29/09/2026** (pedido por el dueño, con la clienta usando el sistema, después de
ver que era seguro: solo cambia el panel, que se carga entero al abrir la página y se sirve con
`no-store`; la pestaña abierta sigue con lo viejo hasta recargar; los datos nuevos de las compras,
`costoBolsa` y `gramosBolsa`, los lee bien el código viejo, y las reglas de `compras` no revisan
campos). Push a `main` hasta `f75f08d`, después de una revisión rápida del último cambio. Vercel
sirve los mismos archivos que el repo. La clienta lo ve al recargar (F5). Functions y reglas, sin
cambios.

### W) Cargar compra: un producto por peso sin otras bolsas también va por bolsa · **SUBIDO A PRODUCCIÓN el 01/10/2026** (30/09/2026)

**Ojo (01/10, ver §AA):** el tamaño de la bolsa del proveedor ya no se guarda en Gramaje /
Presentación, sino aparte (`bolsaGramos`), y Gramaje volvió a ser como siempre.

Pedido del dueño: en Cargar compra, un producto por peso sin otras bolsas (por ejemplo "Harina De
Almendra Tostado") pedía el costo por kilo, y los que tienen bolsas pedían el de la bolsa. Ahora
también va por bolsa si el producto dice de cuánto es la bolsa: en el nombre ("LENTEJA TURCA x 1
kg") o en el campo "Gramaje / presentación" de su ficha. La fila pide "Costo de la bolsa" y al lado
dice cómo queda el kilo, como los productos con bolsas. Con eso vienen las cuentas por bolsa, el
aviso de "menos de una bolsa", y la compra guardada y el aviso de costos por bolsa
(`_cpGramosBolsa` en `admin-compras.js`). El costo se sigue guardando por kilo.

En producción, de 588 productos por peso sin otras bolsas, 470 dicen de cuánto es la bolsa (467 en
el nombre y 3 en el tamaño) y 118 no lo dicen, por ejemplo "Avellana" o "Quinoa Inflada".

**Si el producto no dice de cuánto es la bolsa, la compra lo pregunta** (lo eligió el dueño; la
primera versión, con la aclaración "sin tamaño de bolsa" y el costo por kilo, no se entendía):
- la fila muestra "¿De cuánto es la bolsa?". Se escribe "5", "5 kg", "500 g" o "2,5": un número
  solo son kilos, y de 100 para arriba gramos ("500" es una bolsa de 500 g);
- al escribirlo, dice "Bolsa de 5 kg", se habilita "Costo de la bolsa" (arranca con el del kilo que
  tenía el producto) y al lado sale el kilo. Mientras falta, el costo está apagado, al lado dice
  "falta la bolsa" en amarillo y la fila cuenta $0;
- sin el tamaño no se guarda ("Falta de cuánto es la bolsa de: ..."). Si se compró suelto, "1 kg";
- al guardar, el tamaño queda anotado en "Gramaje / presentación" del producto (solo si sigue sin
  decirlo), y el resumen lo avisa: "(bolsa de 5 kg, queda anotada en el producto)". La próxima
  compra ya lo pide por bolsa. Ese campo, en un producto sin otras bolsas, no se ve en la tienda
  ni cambia precios (las escalas necesitan dos bolsas o más);
- solo para productos sin otras bolsas: con otras bolsas, el tamaño de cada una se pone en el
  producto, como siempre.

Probado en el sandbox con clics de verdad: a "Harina De Almendra Tostado" se le puso "5 kg" en la
ficha, y en Cargar compra de VERDEDIET dice "costo $51.000 la bolsa ($10.200 el kilo)"; dos bolsas
(10.000 g) a $55.000 dan "$11.000 el kilo" y $110.000. El "Mani RC" que creó el dueño (sin tamaño)
pregunta la bolsa: con "5" queda "Bolsa de 5 kg", $500 la bolsa y $100 el kilo, y a $600, $120 el
kilo (sin guardar, para no tocarle el producto). Con "Tostada Integral" (ANDNUTS, sin tamaño):
sin el tamaño avisa que falta y no guarda; con "1", se guardó la compra y el producto quedó con
"1 kg"; la compra siguiente ya la pide por bolsa. Pruebas: `pruebas/t-compras-bolsas.js` (105) y
se ajustó `t-lector-compra.js`. Total: 3832 en 89 suites.

### X) El tamaño de la bolsa, solo en Cargar compra · **SUBIDO A PRODUCCIÓN el 01/10/2026** (30/09/2026)

**Ojo (01/10, ver §AA):** el tamaño de la bolsa del proveedor ya no se guarda en Gramaje /
Presentación, sino aparte (`bolsaGramos`), y Gramaje volvió a ser como siempre.

Pedido del dueño, después de §W: guardó una compra de "Mani RC" diciendo que la bolsa era de 2 kg, y
al volver a Cargar compra no se veía en ningún lado de cuánto era la bolsa. Además preguntó si
"Gramaje / presentación" es lo que ve el cliente.

**Qué es "Gramaje / presentación"** (lo que se le respondió): un solo tamaño por producto, no una
lista. Las opciones para el cliente son las presentaciones: cada una es su propio producto (se arma
con "Agregar otra presentación", en la sección Presentaciones de la ficha), y su tamaño es el botón
que elige el cliente. En un producto sin presentaciones la tienda no lo muestra. En uno por peso es
la bolsa que se le compra al proveedor; el cliente compra por gramos (y si hay varias bolsas, con
las escalas de precio).

Lo que quedó:
- **Cargar compra dice qué bolsa es**, cuando el nombre no lo dice (`_cpDeBolsa`): en la lista,
  "costo $1.000 la bolsa de 2 kg ($500 el kilo)"; en la fila, "Costo de la bolsa de 2 kg"; al ver la
  compra, en Deudas y en la exportación, "3 kg (1,5 bolsas de 2 kg)"; en el resumen al guardar y en
  el aviso de costos, "la bolsa de 2 kg". "Mani RC x 3 kg" o "Lenteja x 5 kg" no lo repiten.
- **En la ficha, solo el nombre:** en un producto por peso, "Gramaje / Presentación" se llama
  "Tamaño de la bolsa (opcional — la que le comprás al proveedor: 1 kg, 5 kg, 25 kg)"
  (`_etqTamanoBolsa`, admin-escalas.js); por unidad sigue como siempre. Ahí se ve el tamaño que
  anotó la compra. La ayuda de "Nueva variante" lo nombra igual (`_pintarVariantes`).

**Lo que se deshizo** (Thiago, 30/09: "nos la estamos complicando demasiado"; eligió dejarlo solo en
Cargar compra). En `ad364f2` lo de la bolsa se había llevado también a la ventana de costos y los
avisos (`gramosDeBolsa` contaba como bolsa un granel sin otras bolsas que dice su tamaño) y a la
ayuda de la ficha ("Costo de la bolsa de 2 kg", ya cargada). Se volvió atrás: `gramosDeBolsa`, la
ventana de costos, los avisos y la ayuda "¿Tenés lo que costó la bolsa?" quedan como en producción,
por kilo, y Cargar compra vuelve a su propia regla (`_cpGramosBolsa`, la de §W). Lo que se resigna:
en la ventana de costos esos productos se siguen cargando por kilo. Si a la clienta le molesta, se
agrega después.

Probado en el sandbox con clics de verdad: en Cargar compra de ANDNUTS, el Mani RC dice "costo
$1.000 la bolsa de 2 kg ($500 el kilo)" y "Costo de la bolsa de 2 kg"; su ficha dice "Tamaño de la
bolsa: 2 kg" y la ayuda de siempre ("¿Tenés lo que costó la bolsa?"). Pruebas: `t-compras-bolsas.js`
(110), `t-escalas.js` (244: el nombre del campo, por peso y por unidad), `t-variantes.js` (240: la
ayuda de "Nueva variante") y `t-exportar.js` (58). Total: 3841 en 89 suites.

### Y) Cargar compra: kg o g al lado del tamaño; el aviso de costos y la calculadora de la ficha, más claros · **SUBIDO A PRODUCCIÓN el 01/10/2026** (30/09/2026)

Pedido del dueño, probando en el sandbox:
- **El tamaño de la bolsa con selector** (`_cpGramosEscritos`, en lugar de `_cpLeerBolsa`): en "¿De
  cuánto es la bolsa?" va el número y al lado un selector kg / g, de entrada kg. Ya no se adivina la
  unidad por el número (antes "500" eran 500 g y "50" eran 50 kg; ahora "500" con kg son 500 kg).
  El campo toma solo números ("2,5" o "2.5"); la unidad va en el selector. Entra en la fila con el
  mismo ancho que antes (96 px).
- **El aviso de costos, más claro** (`ofrecerActualizarCostos`): el título pregunta ("¿Actualizar el
  costo?" o "¿Actualizar los costos?"); cada producto va con dos renglones, "Tenía cargado: $750 la
  bolsa de 3 kg ($250 el kilo)" y "En esta compra: $900 la bolsa de 3 kg ($300 el kilo)", sin
  flechas; abajo, "Si tocás "Actualizar", el producto queda con el costo de esta compra. El precio de
  venta no cambia: lo que cambia es cuánto ganás en cada venta." Los botones: "Dejar como estaba" y
  "Actualizar". Antes: "$1.000 → $500 la bolsa de 2 kg ($500 → $250 el kilo)" y "Si los actualizó,
  el precio de venta NO cambia: cambia el margen que muestra Ganancia", con "Cancelar".
- **La calculadora de la bolsa en la ficha, con texto claro** (el dueño preguntó para qué servía; se
  le explicó y eligió dejarla con texto claro): "¿La factura dice el precio de la bolsa de 3 kg?
  Escribilo acá y se calcula solo el costo por kilo."; abajo, sin escribir nada, "Hoy: $250 el kilo
  = $750 la bolsa de 3 kg."; escribiendo, "= $300 el kilo. Ya quedó puesto arriba, en Costo por
  kilo." Solo cambió el texto (antes: "¿Tenés lo que costó la bolsa? Bolsa de 3 kg:" y "Con $250 el
  kilo, la bolsa de 3 kg sale $750.").

Probado en el sandbox con clics de verdad: en Cargar compra de FRUTICOR, la Almendra (sin tamaño)
pide el número con "kg" al lado; con 5 queda "Bolsa de 5 kg", $7.500 y $1.500 el kilo; con "g" y
500, "Bolsa de 500 g" y $750; la fila entra en un renglón (con 114 px la × bajaba al otro). El aviso
se abrió con un Mani RC de prueba y se cerró con "Dejar como estaba": el costo no cambió. En la
ficha del Mani RC la calculadora dice el texto nuevo; escribiendo $900, el costo por kilo pasa a
$300. Nada se guardó. Pruebas: `t-compras-bolsas.js` (114) y `t-escalas.js` (245). Total: 3846 en
89 suites.

### Z) El tamaño de la bolsa en kilos, y el camino a "Agregar otra bolsa" · **SUBIDO A PRODUCCIÓN el 01/10/2026** (30/09 y 01/10/2026)

**Ojo (01/10, ver §AA):** el tamaño de la bolsa del proveedor ya no se guarda en Gramaje /
Presentación, sino aparte (`bolsaGramos`), y Gramaje volvió a ser como siempre.

Pedido del dueño (probando en el sandbox había escrito "2 kg, 3 kg" en el tamaño de un solo producto):
- **Cargar compra:** el número del tamaño de la bolsa acepta hasta 5 caracteres (`maxlength`).
- **La ficha de un producto por peso:** "Tamaño de la bolsa" se escribe en kilos, en un campo
  angosto con "kilos" al lado: solo el número (sin espacios ni letras; con coma para medio kilo,
  "0,5"), hasta 5 caracteres (`_campoKilos`, admin-escalas.js). Es el campo de la tabla de bolsas
  (`_tamPartes`, `_tamTexto`, `limpiarNumeroTam`); Gramaje / Presentación queda escondido y sigue
  guardando "5 kg", que es lo que lee todo lo demás. Por unidad, el campo de siempre.
- Abajo, **"¿Querés disponer de más tamaños?"** (`irAMasTamanos`): baja hasta "Bolsas y precios por
  cantidad" y resalta un segundo la sección y el botón "Agregar otra bolsa", sin tocarlo. Aparece
  solo si abajo está ese botón (no en una bolsa que no es la principal ni en una variante nueva).
- Por el campo nuevo: en "Nueva variante" de un producto por peso, la ayuda dice "de cuántos kilos
  es: 1, 3, 5...", el cursor va al campo de kilos y, si falta, el aviso dice "Poné de cuántos kilos
  es la bolsa (ej. 3)." (`_campoTamVisible`, admin-variantes.js).

Probado en el sandbox con clics de verdad: en Cargar compra de FRUTICOR, "1234567" en el tamaño
queda "12345"; en la ficha de Semilla De Chia (por peso), "5 kg" queda "5" con "kilos" al lado y se
guarda "5 kg"; "2,5" guarda "2,5 kg"; el link baja a "Bolsas y precios por cantidad" y resalta el
botón sin agregar ninguna fila; un producto nuevo por unidad muestra el campo de siempre, y por
peso el de kilos; en "Nueva variante" de un producto por peso el cursor va al campo de kilos. Nada
se guardó. Pruebas: `t-compras-bolsas.js` (114), `t-escalas.js` (255) y `t-variantes.js` (242).
Total: 3858 en 89 suites.

### AA) El tamaño de la bolsa, aparte de Gramaje; y la lista de precios dice "el kilo" · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago dudaba de usar "Gramaje / Presentación" para la bolsa (la clienta lo usa: había visto "250cc"
en un producto). Se investigó para qué sirve, probándolo en el sandbox:
- **Lista de precios en PDF** ("Exportar PDF" y "PDF M"): va pegado al nombre, "Aceite De Almendras
  250 cc $29.600". Es lo más visible: esa lista se les pasa a los clientes.
- **Etiquetas impresas**: debajo del nombre.
- **Venta de mostrador**: etiqueta gris al lado del stock, y se puede buscar por eso ("250 cc").
- **Exportar Costos (Excel)**: columna GRAMAJE.
- **Tienda**: solo en un producto con presentaciones, como texto de cada botón; en uno suelto no se
  ve, ni en la tarjeta ni en el detalle.
- En producción lo tienen 8 de 1.317 productos: 5 por unidad ("250 cc" en un aceite de oliva y
  "850" en unos canelones, visibles; "360cc" x2 y "350g", ocultos) y 3 por peso (Harina de almendras
  x 1, 5 y 25 kg, ocultas). Ninguno en un grupo.

El problema: con §W y §Z, la bolsa del proveedor de un producto por peso se guardaba en Gramaje, y
salía en la lista de precios ("Semilla De Chia 2 kg $21.590", con el precio del kilo), en la etiqueta
que se pega en la bolsa fraccionada ("2 kg" en una de 250 g) y en el mostrador. No llegó a producción.

Lo que se hizo (Thiago eligió esto):
- **El tamaño de la bolsa va aparte**, en el producto como `bolsaGramos` (gramos). En la ficha de un
  producto por peso sin otras bolsas, abajo del costo por kilo: "Tamaño de la bolsa que le comprás al
  proveedor (opcional)", en kilos (solo el número, hasta 5 caracteres), con "Para cargar las compras
  por bolsa. No lo ve el cliente." y debajo "¿Querés disponer de más tamaños?" (`_campoBolsa`,
  `_ponerBolsaDelProducto`, `datosBolsaProveedor`, admin-escalas.js; se guarda con un enganche en
  saveProduct, como la caja cerrada: si se borra, se borra; uno que nunca lo tuvo no gana el campo).
  No va por unidad ni en una bolsa de un grupo: ahí el tamaño es su Gramaje, como siempre.
- **Gramaje / Presentación vuelve a ser como estaba** para todos los productos: mismo nombre, texto
  libre, a la vista. Se deshizo el nombre "Tamaño de la bolsa" (§X) y el campo en kilos que lo
  reemplazaba (§Z); admin-variantes.js quedó como en producción, salvo un comentario.
- **Cargar compra** saca la bolsa de `bolsaGramos` o del nombre ("x 5 kg"), ya no de Gramaje, y al
  guardar anota `bolsaGramos` (`_cpGramosBolsa`, `_cpAnotarBolsas`). La calculadora de la ficha
  también (`_gramosBolsaForm`).
- **La lista de precios en PDF** (minorista y mayorista: exportCatalogoPDF) dice "el kilo" al lado
  del precio de los productos por peso ("$21.590 el kilo"), como la tienda; el nombre se corta antes
  contando eso.

Probado en el sandbox con clics de verdad: en la Semilla De Chia se borró el "2 kg" de Gramaje y se
puso 2 kilos en la bolsa; se guardó `bolsaGramos: 2000` con Gramaje vacío, la calculadora dice "la
bolsa de 2 kg", Cargar compra la carga por bolsa de 2 kg y la lista de precios dice "Semilla De Chia
$21.590 el kilo". Una compra de Almendra (FRUTICOR, sin tamaño) con bolsa de 5 kg dejó
`bolsaGramos: 5000` sin tocar Gramaje. El Aceite De Almendras sigue con "250 cc" en la lista, la
etiqueta y el mostrador. Pruebas: `t-escalas.js` (263), `t-compras-bolsas.js` (116), `t-variantes.js`
(238, como en producción) y `t-lista-pdf.js` (11, nuevo: corre la lista de precios de verdad con un
PDF de mentira). Total: 3875 en 90 suites.

### AB) Las exportaciones con bolsas; los grupos juntos en la lista de precios; "o la bolsa" en Revisar costos · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago pidió revisar cómo salen en las exportaciones los productos con varias bolsas o
presentaciones. Probado en el sandbox con un grupo armado con "Agregar otra bolsa" ("Mani" de 1 kg y
"Mani x 5 kg") y uno por unidad, interceptando las descargas:
- **Exportar PDF y Exportar PDF M** (exportCatalogoPDF; la mayorista usa la misma): cada bolsa o
  presentación en su renglón, con su precio, y "el kilo" en las de peso. Los ocultos no van. Bien.
- **Exportar Costos** (Excel/CSV): una fila por producto con su costo, %, precio y gramaje; se
  vuelve a importar bien (cada uno tiene su nombre). No dice qué costos son por kilo y las filas de
  un grupo pueden quedar lejos (se ofreció una columna "SE VENDE" y ordenarlas; no se eligió).
- **Exportar de la ficha del proveedor y de las compras** (exportarDoc): ya agrupan (§T, §U).

Lo que se hizo (eligió dos de cuatro):
- **La lista de precios en PDF, con cada grupo junto** (minorista y mayorista): en la categoría de su
  principal, donde iría el principal por nombre, y de menor a mayor, unidad antes que peso, como los
  botones de la tienda (`_ppal`, `_tamDe`). Antes se ordenaba por nombre: "Mani Salado" quedaba entre
  "Mani" y "Mani x 5 kg", y "x 10 kg" antes que "x 3 kg".
- **"o la bolsa de 5 kg" en la ventana de costos** ("Revisar costos" del Centro de avisos, "Cambiar
  costos" y el aviso al vender): en un granel sin otras bolsas que sabe de cuánto es su bolsa
  (`bolsaGramos` o el nombre), un renglón opcional abajo de la fila: "O el costo de la bolsa de 5
  kg:" con una flecha que sale del nombre, el campo justo abajo del costo por kilo (mismo ancho,
  "de la factura" de ayuda) y "Sigue igual" en el medio de los dos; en el celular, el texto arriba
  y el campo abajo. Lo que dice la factura, y el costo por kilo sale solo en el campo de siempre
  (`_costoBolsaSuelto`, `costoBolsaEnEditor`, admin-costos.js). Escribir el kilo a mano lo vacía. Se guarda el kilo, como siempre. No va con
  bolsa de 1 kg (es lo mismo), por unidad ni en una bolsa de un grupo (ahí ya se carga por bolsa).
- No elegidos: "Mani desde 5 kg" en el PDF y la columna "SE VENDE" en el Excel.

Probado en el sandbox con clics de verdad: en la lista de precios, "Mani 1 kg" y "Mani x 5 kg"
salen juntos; en "Revisar estos 8 costos", la Semilla De Lino Tostado (con bolsa de 5 kg puesta en
su ficha) muestra "o la bolsa de 5 kg" y las demás no; $25.000 pone $5.000 el kilo, con su precio
al lado; escribir el kilo a mano vacía la bolsa; "Ahora no" no guardó nada. Pruebas:
`t-lista-pdf.js` (14) y `t-costos-viejos.js` (107). Total: 3885 en 90 suites.

### AC) "Por peso" o "Unitario" en el Centro de avisos; "Costo por bolsa:", "por kilo:" o "por unidad:" en la ventana de costos · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago pidió dos grupos de prueba en el sandbox con el costo de hace 3 meses ("Nuez Mariposa" con
bolsas de 1, 3 y 5 kg, y "Miel Pura" con presentaciones de 250 g, 500 g y 1 kg) para ver cómo se
muestran los costos, y después dos cambios visuales para evitar confusiones:
- **En la tarjeta de costos viejos del Centro de avisos**, al lado del nombre, un cuadradito verde
  que dice "Por peso" o "Unitario" (`ini-tipo`, admin-inicio.js). Solo en esa tarjeta: las demás
  (sin stock, por terminarse) siguen como estaban.
- **En la ventana de costos**, arriba de cada campo, qué costo va: "Costo por bolsa:" en las bolsas
  de un grupo, "Costo por kilo:" en los granel y "Costo por unidad:" en el resto (`costos-campo`,
  admin-costos.js; primero fue solo el de bolsa, y Thiago pidió los otros dos al verlo). Es la misma
  ventana de "Revisar costos", "Cambiar costos" y el aviso al vender. El precio y "Sigue igual"
  quedan a la altura del campo; en el celular "Sigue igual" va en su renglón, como en las demás
  filas.

Probado en el sandbox en compu y celular. Pruebas: `t-inicio.js` (92) y `t-costos-viejos.js` (110).
Total: 3891 en 90 suites.

### AD) Revisión antes de subir · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago pidió revisar todo lo que falta subir (13 commits, solo panel: sin cambios en la tienda,
las funciones ni las reglas). Se revisó a mano y con dos revisores aparte (Cargar compra; ficha y
lista de precios), y cada hallazgo se comprobó antes de arreglarlo:
- **Borrar lo de la bolsa dejaba el kilo mal** (ventana de costos y calculadora de la ficha):
  borrando de a un número quedaba la cuenta del último ("3" de una bolsa de 5 kg dejaba $1 el kilo,
  y se podía guardar así). Ahora vuelve a lo que tenía antes de escribir la bolsa. En la ficha ya
  pasaba en producción, pero solo con Gramaje; con la bolsa aparte aparece en muchos más productos.
- **Ficha: si se corregía el tamaño de la bolsa, el kilo no se volvía a sacar** (quedaba el de la
  bolsa anterior). Ahora se recalcula.
- **Ficha: "5," o ",5" en el tamaño no se leían**, y al guardar se borraba el que tenía.
- **La bolsa que dice el nombre:** "1/2 kg" se leía como 2 kg y "1.500 g" como 2 g. Esos no se
  toman y la compra pregunta (`bolsaDelNombre`, admin-variantes.js: Cargar compra, la ventana de
  costos y la calculadora). En producción no hay ninguno así hoy: de los 471 que la toman del nombre,
  todos se leen bien ("38/42 x 25 kg" y "x 22.680 kg" también).
- **Cargar compra, en gramos: "1.500" eran 2 g** (el punto como decimal); ahora es de miles. Y "5,"
  o ",5" se leen.
- **El aviso "Falta de cuánto es la bolsa de: ..." no escapaba los nombres** (el aviso es HTML). El
  de "Falta el costo de: ..." ya estaba así en producción y no se tocó.
- **Lista de precios en PDF: una bolsa cuyo principal no sale (oculto o sin precio)** iba a la
  categoría del principal; ahora va sola, en la suya, como en la tienda.
- Sin admin-variantes.js, un granel con su bolsa anotada rompía Cargar compra; vuelve a ir por kilo.

Revisado y bien: las reglas de la base aceptan `bolsaGramos`; guardar un producto usa `update`, así
que una pestaña vieja (sin F5) no lo borra; las cuentas kg/g y bolsa/kilo, el stock en gramos, y el
PDF (orden, "el kilo", mayorista). Visto de paso, viejo y aparte: los productos se pueden leer sin
iniciar sesión (la tienda los necesita), y eso incluye el costo y el porcentaje.

Probado en el sandbox con teclas de verdad (ventana de costos y ficha). Pruebas: 13 nuevas, y cada
una falla con el código de antes. Total: 3904 en 90 suites.

### AE) La fecha del costo, al instante · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago pidió una prueba completa en el sandbox: vender un producto por kilo, uno con tamaño de bolsa
y una bolsa de un grupo; cambiar los costos (compra por bolsa, ficha, "Revisar costos" y "Modificar
costos" en plena venta, con "O el costo de la bolsa") y volver a vender. Todos los números dieron
bien: totales, el costo guardado en cada venta, el stock y la compra.

Apareció un detalle viejo (ya estaba en producción): después de cambiar un costo desde una compra
("Actualizar"), la ficha o la tabla de bolsas, el panel seguía viendo la fecha vieja hasta apretar F5.
La anota después `registrarCambioDeCosto`, y la ficha relee el producto antes. Entonces el Centro de
avisos lo seguía mostrando como viejo y al venderlo saltaba "Costos desactualizados". Ahora, si el
costo cambia, la fecha va en la misma escritura (y en memoria), como en la ventana de costos
(admin-costos.js); la función ve que ya viene y no la toca. **Pendiente:** Importar Costos (Excel) y
el PDF semanal siguen igual (ahí se corrige con F5); no tienen pruebas armadas y no se tocaron antes
de subir.

Visto en la prueba, de diseño (en producción ya es así): "Actualizar" en una compra cambia solo el
costo, no el precio. Si el proveedor aumentó, el margen se achica sin que cambie el precio (en la
prueba, el mayorista del Lino quedó igual al costo). Para recalcular el precio: "Revisar costos" o la
ficha. Resuelto el mismo día, a pedido de Thiago: ver §AF.

Probado en el sandbox con clics de verdad en los tres caminos (Castaña por compra, Aceite De Girasol
por la ficha y Nuez x 5 kg por la tabla de bolsas): el panel ve la fecha de hoy al instante y salen
del Centro de avisos. Pruebas: 4 nuevas, y cada una falla con el código de antes. Total: 3908 en 90
suites.

**W a AE, subidos el 01/10/2026** (pedido por Thiago, con la clienta usando el sistema, después de
la revisión y de la prueba completa en el sandbox: solo cambia el panel, que se carga entero al abrir
la página; la pestaña abierta sigue con lo viejo hasta recargar; el campo nuevo `bolsaGramos` lo
aceptan las reglas, y guardar un producto usa `update`, así que una pestaña vieja no lo borra). Push
a `main` de `f75f08d` a `6206081` (15 commits). Vercel sirve los mismos archivos que el repo; la
tienda y la pantalla de ingreso del panel cargan sin errores (sin iniciar sesión). La clienta lo ve
al recargar (F5). Functions y reglas, sin cambios.

### AF) Cargar compra: "Actualizar" también recalcula el precio; al lado del costo, el kilo, el precio y el mayorista · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago, al saber que "Actualizar" en una compra cambiaba solo el costo: "¿eso no es un error
gravísimo?". Para el negocio, sí. Si el proveedor aumentaba, se seguía vendiendo al precio viejo sin
aviso (en la prueba, el mayorista del Lino quedó igual al costo), y al abrir después la ficha el
precio saltaba al guardar. Venía así desde que se creó Cargar compra (29/08). En producción todavía
no había hecho daño: de 1219 productos activos, ninguno tenía el precio atrasado respecto de su
costo y su porcentaje (lectura del 01/10).
- "Actualizar" guarda el costo, el precio y el mayorista recalculados con el mismo porcentaje
  (`preciosDesdeCosto`, la misma cuenta que la ventana de costos y la ficha), con la fecha del costo.
  El aviso dice "Precio nuevo: $X (antes $Y)" y "Mayorista nuevo: ...". "Dejar como estaba" no toca
  nada. Desde §AI, sin % de ganancia el precio no se toca, y si un precio baja, el aviso lo marca.
- Al lado del costo de la bolsa, en vez de solo "$X el kilo", van el kilo, el precio y el
  mayorista, como en la ventana de costos (`_cpVistaHtml` usa `_costoVistaHtml`): con el costo de
  siempre, los precios que tiene; con otro, los que va a tener. Los renglones por unidad no lo tenían
  (no se pidió); desde §AG, también.
- La fila quedó más ancha: el nombre se angosta antes (110 px) y, si igual no entra, el subtotal
  baja a la derecha.
- Datos de producción a tener en cuenta: 64 productos tienen un mayorista cargado a mano que no
  coincide con su porcentaje (p. ej. ANIS ESTRELLADO x 10 Kg). Al actualizarles el costo desde una
  compra (o al guardar su ficha), el mayorista se recalcula con su porcentaje, y el aviso lo muestra
  antes. "HARINA DE SESAMO x 25 Kg" tiene mayorista $746 con costo $2.828: dato viejo, para corregir.

Probado en el sandbox con clics de verdad:
- una compra con una bolsa que preguntó el tamaño (Lino) y un unitario (Azúcar), con "Actualizar";
- otra con "Dejar como estaba" (Castaña);
- una bolsa de grupo (Nuez x 3 kg);
- y una venta con los precios nuevos, sin aviso de costo viejo.

Todos los números bien (ventas, costos, stock y compras), y en el celular la fila se acomoda bien.
Pruebas: 7 nuevas, y las que miraban "$X el kilo", actualizadas; con el código de antes fallan 17.
Total: 3915 en 90 suites.

### AG) Aviso si una bolsa queda más cara por kilo que una más chica; precio y mayorista también en los renglones por unidad · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Pedido de Thiago: un aviso simple, que lo diga y pregunte si se quiere seguir igual. Desde el tamaño
de una bolsa se cobra el precio de esa bolsa: si se cambia el costo de una sola (en la prueba de §AF,
Nuez Mariposa quedó a $14.400 el kilo la de 1 kg y a $15.200 la de 3 kg), el que lleva más paga más
por kilo.
- `bolsasMasCarasPorKilo` (admin-escalas.js) compara cada bolsa con la de al lado, con los precios que
  se van a guardar, en mostrador (con su oferta) y en mayorista. Mira solo los saltos que tocan lo
  que se cambia, y solo bolsas que se venden juntas (las de `escalasDe`: sin ocultas, por unidad ni
  sin tamaño). `textoBolsasMasCaras` arma el texto, con el kilo de las dos bolsas.
- Cargar compra: después de "Actualizar", si pasa, "Ojo: la bolsa más grande quedaría más cara", con
  "Actualizar igual" / "No actualizar" (no toca costos ni precios; la compra ya quedó guardada;
  desde §AI, deja como estaban solo las bolsas de ese producto y el resto se actualiza).
- Ventana de costos: al guardar, el mismo aviso, con "Guardar igual" / "Volver" (no guarda nada y la
  ventana sigue abierta). Con el aviso encima, el Escape cerraba también la ventana: ya no.
- No lo tienen (no se pidió): la ficha, la tabla de bolsas, Importar Costos y el PDF semanal.
- Cargar compra: en los renglones por unidad, al lado del costo c/u, el precio y el mayorista con los
  que queda (antes, solo en las bolsas).

Probado en el sandbox con clics de verdad, con Nuez Mariposa (bolsas de 1, 3 y 5 kg), Aceite De Oliva
(por unidad) y Maní (suelto, sin otras bolsas; la compra preguntó de cuánto es la bolsa):
- ventana de costos: el aviso, el Escape, "Volver", y un costo que no da vuelta los precios (guarda
  sin preguntar);
- una compra con "No actualizar" (costos, precios y fechas igual; compra, proveedor y stock bien) y
  otra con "Actualizar igual" (los tres con su costo, precio, mayorista y fecha nuevos);
- una venta de mostrador ($83.885, costo $48.650) y una mayorista ($68.150) con esos precios, y el
  stock de cada bolsa bien. En el celular el renglón por unidad se acomoda bien.
Pruebas: 25 nuevas; con el código de antes fallan. Total: 3940 en 90 suites.

### AH) Productos con el % mayorista en 0: el mayorista quedaba igual al costo · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Encontrado al revisar §AG. Con el % mayorista en 0, la ficha, la ventana de costos (desde el 27/09) y
"Actualizar" en Cargar compra (§AF) ponían de mayorista el costo redondeado a $50: en una venta
mayorista ese producto se vendía sin ganar nada, y salía en la lista PDF mayorista a precio de costo.
El PDF semanal y la importación, en cambio, le ponían 0 (la venta mayorista cobra el de mostrador).
En producción (lectura del 01/10, sin credenciales): de 355 productos visibles, 6 tienen un mayorista
con ganancia, 222 lo tienen igual al costo (p. ej. Almendras: costo $21.500, mayorista $21.500,
mostrador $35.475) y 127 en 0; de los 228 de la lista PDF mayorista, 222 estaban al costo. No hay
cajas cerradas. El precio mayorista solo se usa en Ventas > Mayoristas, en la lista PDF mayorista y en
las cajas cerradas (mostrador y tienda); el mostrador y la tienda cobran siempre el de mostrador.
Thiago aprobó los tres puntos:
1. Aviso al registrar una venta mayorista (`avisoMayoristaSinGanancia`, admin-costos.js): si algún renglón
   se cobra igual o menos que el costo redondeado a $50 (con su descuento; desde §AI, menos del 5% sobre
   el costo, y cuenta también el descuento de toda la venta), "Se vende sin ganancia",
   con el precio y el costo de cada uno, y "Registrar igual" / "Volver". Al crear y al editar, junto al
   de "Falta el precio mayorista", que sigue igual. Cubre los 222 sin tocar datos.
2. Con el % mayorista en 0, sin precio mayorista (0): en la ficha (y su tabla de bolsas), la ventana de
   costos, la compra y la carga masiva de % mayorista (que hoy ningún botón abre). Donde se muestra,
   dice "Sin mayorista: se cobra el de mostrador" (antes "$0" en la tabla de bolsas, o el de mostrador
   como si fuera el mayorista en la ventana de costos y la compra); el aviso de "Actualizar" dice
   "Mayorista nuevo: ninguno, se cobra el de mostrador (antes $X)". Los textos de la caja cerrada que
   decían "con 0 se vendería al costo" ya no lo dicen. Los 222 se arreglan solos al cambiarles el costo
   o guardar su ficha; arreglarlos todos juntos es una escritura en producción: solo con OK, después de
   hablar con la clienta (quizás quiere ponerles un %).
3. Lista PDF mayorista: los que tienen el mayorista igual al costo (o casi) quedan afuera, con un aviso
   que dice cuáles y cuántos quedan ("Exportar sin esos" / "Cancelar"); si no queda ninguno, lo dice y
   no exporta.
- El aviso de la bolsa más cara (§AG) no compara precios mayoristas si ninguna de las dos bolsas tiene
  (desde §AI, si alguna de las dos no tiene el % mayorista).
- Ojo, para hablar: en un grupo de bolsas, si una queda sin % mayorista y las otras con, en la venta
  mayorista esa bolsa se cobra al de mostrador y puede quedar más cara por kilo que una más chica (en
  la prueba, la de 5 kg a $12.800 el kilo contra $11.050 la de 3 kg). Antes se vendía al costo. Conviene
  que todas las bolsas de un grupo tengan el % mayorista (o ninguna).

Probado en el sandbox con clics de verdad (Nuez Orgánico y Aceite De Coco con el mayorista al costo,
Castaña de Cajú sin mayorista, Aceite De Oliva con 30%, Maní, y las bolsas de Nuez Mariposa):
- venta mayorista con "Volver" (no guarda nada) y con "Registrar igual" ($47.730, costo $36.930,
  stock bien); otra con productos sin mayorista ($84.045 al de mostrador, solo el aviso de siempre);
- lista PDF mayorista: aviso con los 2 al costo, "Cancelar", y "Exportar sin esos" con 93 productos
  (sin descargar el archivo);
- ventana de costos al vender (Aceite De Coco a $16.000: precio $30.400, mayorista 0; la venta tomó
  el precio nuevo, $1.520), compra con "Actualizar" (Nuez Orgánico a $7.000: precio $13.300,
  mayorista 0, stock +3), ficha del Maní (mayorista 0) y tabla de bolsas (5 kg con 0%: mayorista 0).
Pruebas: 32 nuevas; con el código de antes fallan. Total: 3972 en 90 suites.

### AI) Revisión antes de subir AF a AH · **SUBIDO A PRODUCCIÓN el 01/10/2026** (01/10/2026)

Thiago pidió revisar todo antes de subir y avisarle si había algo. Se revisó a mano y con dos
revisores aparte (cuentas y plata; textos y pruebas), y cada hallazgo se comprobó antes de
arreglarlo. Thiago aprobó los arreglos; los menores quedan anotados abajo, sin hacer (pedido suyo).
- **El aviso de la bolsa más cara (§AG) salía de más.** Con el % mayorista en 0 y el mayorista viejo
  igual al costo, comparaba el de mostrador como si fuera un mayorista (Nuez de 1 y 3 kg: "mayorista
  1 kg $10.000, 3 kg $14.880"). Ahora el mayorista se compara solo si las dos bolsas tienen su %.
  Tampoco avisa si el salto ya estaba y el cambio lo achica; sí si es nuevo (también si la chica no
  tenía precio) o si lo agranda.
- **Compra, "No actualizar" en ese aviso:** no actualizaba nada de la compra, tampoco otros productos
  (un aumento del proveedor podía quedar sin aplicar). Ahora deja como estaban solo las bolsas de ese
  producto y el resto se actualiza; el aviso lo dice.
- **"Se vende sin ganancia" (§AH):**
  - decía "lo mismo que costó (o casi)" aunque se perdiera plata (en producción, HARINA DE SESAMO x
    25 Kg: mayorista $746, costo $2.828). Ahora: "se cobra $X y costó $Y: perdés $Z" (el renglón);
  - si es por un descuento, lo dice con el texto que pidió Thiago, sin "perdés": "Aceite De Oliva
    tiene un descuento del 25%: se va a vender a $15.300 por el descuento aplicado (costó $15.654)", y
    al final "Si no querés venderlo así, cambiá el descuento";
  - cuenta también el descuento de toda la venta (con 25%, el Aceite De Oliva quedaba debajo del
    costo sin aviso);
  - sin ganancia es cobrar menos del 5% por encima del costo (`_mayoristaSinGanancia`; también la lista
    PDF mayorista). Antes era el costo redondeado a $50: uno de $101 con mayorista $150, un 48%, salía
    marcado y quedaba afuera de la lista. En producción da lo mismo: los mismos 222 marcados y los 6
    con ganancia (del 20% al 100%) en la lista (lectura del 01/10).
- **Compra, al lado de un costo con centavos:** mostraba otro mayorista que el que se guardaba
  ($1.154,40: mostraba $1.500 y guardaba $1.550). Ahora usa la misma cuenta que el aviso.
- **"Actualizar" en la compra podía bajar el precio:** a un producto sin % de ganancia le dejaba el
  precio igual al costo, y a uno redondeado a mano le sacaba el redondeo (en producción, solo
  ocultos: 69 sin % y 85 redondeados). Ahora, sin %, el precio no se toca y el aviso lo dice ("queda
  en $X (no tiene % de ganancia cargado)"); si un precio nuevo queda más bajo que el que tiene, lo
  marca ("ojo, baja aunque el costo subió").
- **Un doble Enter aceptaba los avisos sin leerlos:** "Se vende sin ganancia" y los de la bolsa más
  cara (compra y ventana de costos) arrancan en "Volver" o "No actualizar" (`focoEnNo` en
  `pedirConfirmacion`), y un Enter que no está sobre un botón dice que no.
- Lista PDF mayorista: el aviso dice "no deja ganancia, y no va en la lista".

Menores, anotados sin hacer (Thiago: "son cosas que no van a molestar"):
- El aviso de la lista PDF mayorista con un solo producto: "cargales" y "Exportar sin esos" quedan en
  plural.
- El Historial anota "mayorista $0" cuando no tiene mayorista.
- En la ficha, el mayorista se ve "0" y la explicación sale solo al pasar el mouse (en el celular no
  se ve).
- Pruebas que solo miran el texto del código: la del Escape de la ventana de costos pasa aunque se
  borre la línea; `calcPrecioModal`, `aplicarMayoristaPct`, `_valoresPpal` y `ed.guardando` no tienen pruebas que
  corran la función.

Vienen de antes, para más adelante:
- Importar Costos (Excel) y los "reaparecidos" del PDF semanal cambian el costo y el precio, pero no
  el mayorista: si el costo sube, el mayorista viejo puede quedar debajo del costo nuevo (lo atajan
  el aviso de la venta mayorista y la lista PDF).
- La vista previa de productos nuevos del PDF semanal, con May% 0, muestra "→ $costo" de mayorista,
  pero guarda 0 (es solo lo que se ve).
- La ventana de costos y la ficha, a un producto sin % de ganancia, le siguen poniendo el precio igual
  al costo (la compra ya no).
- Envasado propio (`padreId`): "Actualizar" en la compra y la ventana de costos no pasan el costo
  nuevo del padre a los hijos; el PDF semanal sí. No se sabe si se espera eso.
- Para hablar con la clienta (lectura del 01/10): 6 productos visibles se venden en mostrador a lo
  mismo que costaron (precio igual al costo, sin % de ganancia): Tortilla de espinaca mediana
  ($22.000), Chalitas integrales DeliRe ($12.000; su mayorista, con 65%, es $19.800: ¿los % al
  revés?), Tarta brocoli o 3 cebollas ($20.000), Crepes de Pollo ($17.000), Canelones ($15.000) y
  Pastel de quinoa y mani ($15.000). Cinco vienen del 27/09; la Tortilla de espinaca mediana la creó
  la clienta el 01/10 a las 19:21, sin % de ganancia (en la ficha, con el % en 0, el precio sale igual
  al costo; así fue siempre).

Probado en el sandbox con clics de verdad (todos los números bien: compras, costos, precios, ventas
y stock):
- compra de la bolsa de 3 kg de Nuez, con el mayorista viejo al costo: sin aviso de más (costo
  $8.900, precio $14.240, mayorista 0, stock +3 kg);
- compra con un salto de verdad en esas bolsas y Nuez Orgánico: el aviso arrancó en "No actualizar";
  la bolsa quedó como estaba ($8.900, $14.240, mayorista $11.600; stock +3 kg) y Nuez Orgánico se
  actualizó ($7.050, $13.395, mayorista 0; stock +2), con "Precio nuevo: $13.395 (antes $13.500: ojo,
  baja aunque el costo subió)". Compra $42.600;
- compra con Castaña de Cajú (sin %: "queda en $12.920", y se guardó así) y Aceite De Oliva a
  $15.654,40 (lo de al lado, $29.743 y $20.400, igual a lo que se guardó). Compra $52.309;
- venta mayorista con 25% en un renglón y después en toda la venta: los textos del descuento y
  "perdés $550" / "perdés $613"; arranca en "Volver" y el Enter no guarda. Con "Registrar igual":
  $20.800 menos 25%, $15.600, y el stock bien. Uno de costo $101 con mayorista $150 no salió marcado;
- ventana de costos: el aviso de la bolsa arranca en "Volver" y el Enter no guarda;
- lista PDF mayorista: el aviso nuevo, "Cancelar" (no exporta) y "Exportar sin esos" (91 productos,
  sin el de mayorista al costo y con el de $150; sin descargar el archivo).
Pruebas: 23 más y algunas cambiadas; con el código de antes fallan. Total: 3995 en 90 suites.

**AF a AI, subidos el 01/10/2026** (Thiago: revisar todo y, si no quedaba nada, subir; lo que
apareció se arregló con su OK y se volvió a probar en el sandbox). Solo cambia el panel: la tienda,
las functions y las reglas, sin cambios. Push a `main` de `6206081` a `d969232` (5 commits). Vercel sirve los
mismos archivos que el repo; la tienda y la pantalla de ingreso del panel cargan sin errores (sin
iniciar sesión), ya con el código nuevo. La clienta lo ve al recargar (F5). Los 222 con el
mayorista al costo siguen así hasta que se toquen (todos juntos, solo con OK).

### AJ) Cargar compra: con el mismo costo, al lado van los precios que tiene · **SUBIDO A PRODUCCIÓN el 02/10/2026** (02/10/2026)

Thiago preguntó si se había revisado todo antes de subir §AF a §AI. Repasando apareció un detalle del
arreglo de los centavos (§AI): cuando el costo de la compra da igual al que tiene, redondeado,
"Actualizar" no se ofrece y no cambia nada, pero al lado del costo podían salir precios que no se
aplicaban:
- con % de ganancia y un costo con centavos (solo en los productos por unidad: en las bolsas el kilo ya
  se redondea al escribir): $16.000,40 contra $16.000 mostraba $30.401 y $20.850, y el producto seguía
  en $30.400 y $20.800;
- sin % de ganancia y con un mayorista cargado: decía "Sin mayorista" aunque lo tuviera.
No se guardaba ni se cobraba nada mal: era solo lo que se veía. Ahora (`_cpVistaHtml`), si "Actualizar"
no se va a ofrecer (la misma cuenta que `ofrecerActualizarCostos`), se ven los precios que tiene; si se va a
ofrecer, lo que se guardaría, como en §AI. Thiago pidió revisarlo una vez (sin revisores aparte).

Probado en el sandbox con clics de verdad, en EL KIOSQUITO:
- una compra con Nuez Mariposa x 1 kg (2 bolsas a $9.000,40), Castaña De Caju Tostado (sin %, con un
  mayorista de prueba de $7.000, 3 a $7.000) y Aceite De Oliva (2 a $16.000): al lado, $14.400 y
  $11.700, $12.920 y $7.000, y $30.400 y $20.800. "Actualizar" ofreció solo el Aceite, con los mismos
  números; quedó en $16.000, $30.400 y $20.800. La Nuez y la Castaña, sin cambios. Stock +2 kg, +3 y +2;
  compra #11 por $71.001;
- otra con el Aceite a $16.000,40: al lado $30.400 y $20.800 (con el código de antes, $30.401 y
  $20.850), sin "Actualizar", el producto igual y el stock +1. Compra #12 por $16.000.
Pruebas: 4 más (2 fallan con el código de antes; las otras 2 cuidan que siga bien). Total: 3999 en 90
suites.

Visto en la prueba, viejo y aparte (desde que existe Cargar compra): una compra con la fecha de hoy se
guarda a las 12:00, y en el panel del proveedor la lista de compras, "Le compraste", "Gastado en 90
días" y "Compras cargadas" cuentan solo hasta la hora actual (`cargarCompras`, admin-compras.js). Antes del
mediodía, la compra de hoy no aparece ahí hasta las 12:00. "Le debés" sí la cuenta al instante (sale de
las compras sin saldar), y la compra, el stock y los costos quedan bien. Arreglo posible: contar hasta
el final del día. Thiago: "es algo muy leve, no va a molestar"; queda así.

Lectura de producción (sin credenciales) del 02/10 a las 00:40: desde la subida de las 23:56 nadie
cambió productos, así que el código nuevo todavía no escribió nada. El 01/10, de 19:00 a 20:06, la
clienta cambió 12 con la versión de esa tarde, y los números cuadran con esa versión (10 con el
mayorista igual al costo, del grupo de los 222). Entre ellos creó la Tortilla de espinaca mediana:
ver §AI, "Para hablar con la clienta".

**AJ, subido el 02/10/2026** (Thiago: "hacelo, probalo y lo subis"). Push a `main` de `d969232` a `f024102`
(el arreglo y los dos commits de docs de la subida anterior). Solo cambia admin-compras.js del panel.
Vercel sirve los mismos archivos que el repo; la tienda y la pantalla de ingreso del panel cargan sin
errores (sin iniciar sesión), ya con el código nuevo.

### AK) "Se vende sin ganancia" al guardar y al vender en mostrador · **SUBIDO A PRODUCCIÓN el 02/10/2026** (02/10/2026)

Pedido de Thiago, al ver que la Tortilla de espinaca mediana se creó el 01/10 sin % de ganancia y se vende
a lo mismo que costó: un aviso al guardar y otro al vender, con la opción de cargar el % ahí mismo.
- La ficha (y su tabla de bolsas) y la ventana de costos calculan el precio con el costo y el %: con el %
  en 0 sale igual al costo, y sin costo, en $0. La ficha ya lo muestra así al abrirla, y al guardar se
  escribía sin avisar: en un producto sin % con el precio puesto a mano, guardar la ficha por cualquier
  cosa bajaba el precio al costo. En producción hoy no hay ninguno así: los 6 visibles sin % ya están al
  costo, y los 69 ocultos sin % no tienen costo (guardar su ficha los dejaría en $0).
- Al guardar (`avisoGuardarSinGanancia`, admin-costos.js): en la ficha, con las bolsas de la tabla que cambian
  de precio (`filasVarConPrecio`, admin-variantes.js), y en la ventana de costos. Si un precio queda igual o
  menor que el costo (menos del 5% arriba, la misma regla que la venta mayorista) o en $0: "Se vende sin
  ganancia", con el precio que queda, el de antes y el costo, y "Guardar igual" / "Volver" (arranca en
  "Volver"; en la ficha, el foco vuelve al % de ganancia).
- Al vender en mostrador (`avisoVentaSinGanancia`): si un producto tiene el precio igual al costo (o casi), con
  el texto que pidió Thiago: "Estás vendiendo un producto que cargaste sin % de ganancia: el precio de
  venta es igual al costo", el precio y el costo, y "¿Querés cargarle el % de ganancia antes de vender?".
  "Cargar el % de ganancia" (de entrada) abre una ventanita encima de la venta (`abrirEditorGanancia`): se
  pone el %, se ve el precio que queda, y al guardar van el %, el precio y el mayorista (con su propio
  %); la venta toma el precio nuevo, como con "Modificar costos". "Vender igual" sigue. Solo al crear la
  venta, no al editarla, y no en una que viene de un pedido web (ese precio ya lo aceptó el cliente). La
  venta mayorista ya tenía el suyo (§AH).
- No avisan al guardar (si hace falta, más adelante): Importar Costos (Excel) y "Costo %" (cambia el % de
  muchos juntos). Si dejan alguno sin ganancia, lo ataja el aviso al vender.

Probado en el sandbox con clics de verdad (todos los números comprobados en la base):
- ficha de la Castaña De Caju Tostado (sin %, $12.920 puesto a mano, costo $7.000): al guardar, "se va a
  vender a $7.000 (antes $12.920)"; "Volver" no guardó nada; "Guardar igual" la dejó en $7.000;
- ficha de la Nuez Mariposa con la bolsa de 3 kg en 0%: el aviso listó solo esa bolsa ("$8.900 el kilo
  (antes $14.240)"); con "Guardar igual" cambió solo esa bolsa;
- ventana de costos de esa bolsa a $26.400: primero el aviso de la bolsa más cara (la de 5 kg), después
  "Se vende sin ganancia" ($8.800 el kilo, antes $8.900); el Enter dijo que no y no se guardó nada;
- venta de 1 Castaña a $7.000: el aviso; "Cargar el % de ganancia" con 50%: el producto quedó en $10.500
  (sin mayorista; el costo y el stock, igual) y la venta tomó $10.500; al registrarla no avisó más: venta
  #42, $10.500, costo $7.000, stock 60 a 59;
- venta de 3 kg de Nuez Mariposa (la bolsa de 3 kg al costo): el aviso, con "el kilo"; "Vender igual":
  venta #43, $26.700, costo $8.900 el kilo, stock de la bolsa 21 kg a 18 kg.
Pruebas: 41 nuevas; con el código de antes fallan, y 7 cambios a propósito del código quedan atrapados.
Total: 4040 en 90 suites.

**AK, subido el 02/10/2026** (Thiago: "subilo"). Push a `main` de `f024102` a `0033c18` (con los dos commits de docs
anteriores). Solo cambia el panel. Vercel sirve los mismos archivos que el repo; la tienda y la pantalla de
ingreso del panel cargan sin errores (sin iniciar sesión), ya con el código nuevo. La clienta lo ve al
recargar (F5); al vender alguno de los 6 que están al costo le va a salir el aviso. Sandbox cerrado.

### AL) Borrar una compra vuelve los costos que cambió · **SUBIDO A PRODUCCIÓN el 02/10/2026** (02/10/2026)

Pedido de Thiago: al borrar una compra el stock volvía, pero si con "Actualizar" se habían cambiado
costos, quedaban los nuevos. Ahora:
- Con "Actualizar", la compra anota cómo estaba cada producto antes (costo, precio, mayorista y fecha del
  costo) y cómo quedó (`costosCambiados`, en el mismo lote que los costos). Las compras nuevas llevan
  `anotaCostos: true`.
- Al borrarla (`borrarCompra`), en la misma transacción que devuelve el stock, cada producto vuelve a como
  estaba, pero solo si sigue como lo dejó la compra: si después le cambiaron el costo o el precio (otra
  compra, la ficha, la ventana de costos), lo de ahora es lo que vale y no se toca. Cuenta lo que dice
  la base, no lo que tiene el panel. La fecha del costo vuelve a la de antes (si no tenía, se saca): la
  función de la nube ve que la escritura la trae y no la pisa.
- El aviso de borrar dice cuáles vuelven, de cuánto a cuánto, y cuáles no. Al terminar: "Los costos
  volvieron a como estaban", y aparte cuáles no se tocaron. Queda en el Historial.
- Las compras de antes del 02/10 no anotaban nada: el aviso dice que esos costos no vuelven atrás.
- No vuelve el tamaño de la bolsa que se anotó al cargar la compra (`bolsaGramos`): es un dato del producto,
  no de la compra.
- Si una compra más nueva le cambió el costo a ese producto, no vuelve, y el aviso dice cuál (pedido de
  Thiago): "después de esta compra le cambió el costo la compra #0012 del 02/10/26 (comprobante B
  0002-00000777). Se queda con el costo que tiene ahora: $17.500", con el proveedor si es otro. Si no
  fue una compra: "desde la ficha, la ventana de costos o al importar costos". Las compras más nuevas se
  leen de la base (`_cpComprasPosteriores`); si no se puede, las de la lista del panel.
- Y la compra que siguió se queda con el "antes" de la borrada (`_cpSucesor`, en la misma transacción,
  solo si en la base todavía arranca de lo que dejó la borrada): así, si después se borra también,
  vuelve al costo de antes de las dos, y no al de una compra que ya no existe.
- Al terminar: "Los costos volvieron a como estaban", o si alguno no, cuántos sí, y aparte cuál no y
  qué compra lo cambió.

Probado en el sandbox con clics de verdad, en EL KIOSQUITO: un producto por unidad (Aceite De Oliva), uno
por peso sin otras bolsas (Maní; la compra preguntó la bolsa), una bolsa de un grupo (Nuez Mariposa x 3
kg) y la Castaña:
- compra #8 por $80.700 con "Actualizar": los cuatro con su costo, precio y mayorista nuevos, y la compra
  anotó cómo estaban, con su fecha;
- después, la Castaña cambió de costo en su ficha ($7.200);
- al borrar la compra, el aviso listó los tres que vuelven, con sus números, y la Castaña "no se toca".
  Quedaron: Aceite $15.600, $29.640 y $20.280; Maní $7.100, $13.490 y $9.230 el kilo; la bolsa de 3 kg
  $8.500, $13.600 y $11.050 el kilo, cada uno con su fecha de antes; la Castaña, en $7.200. El stock de
  los cuatro bajó lo que había sumado la compra; el panel quedó al día sin recargar, y el Historial lo
  anotó;
- una compra vieja (#4): el aviso dice que esos costos no vuelven; se canceló;
- dos compras con el Aceite: #9 (de $15.600 a $16.000, con la Castaña de $7.200 a $7.300) y #10 (a
  $16.500, comprobante A 0001-00000123). Al borrar la #9, la Castaña volvió a $7.200 y el Aceite no: el
  aviso nombró la #10 con su fecha y su comprobante, y el Historial también;
- otras dos: #11 (de $16.500 a $17.000) y #12 (a $17.500, comprobante B 0002-00000777). Al borrar la
  #11, el aviso nombró la #12 y la #12 se quedó con el "antes" de la #11 ($16.500); al borrar la #12, el
  Aceite volvió a $16.500, $31.350 y $21.450, con su fecha, y el stock quedó como al principio.
Pruebas: 41 más (36 en una suite nueva, `t-borrar-compra-costos.js`); con el código de antes fallan, y 14
cambios a propósito del código quedan atrapados (uno más es un control repetido, que no cambia nada).
Total: 4081 en 91 suites.

Revisión antes de subir (Thiago: "revisalo y fijate que todo esté OK antes de pushear"):
- Doble clic en "Eliminar": antes del aviso ahora se leen las compras más nuevas, y en ese rato el botón
  seguía andando: un doble clic abría dos avisos y, aceptando los dos, el stock bajaba dos veces.
  Arreglado como en "Registrar venta": mientras se está borrando una compra, otro clic no hace nada.
- La compra se borra en la misma transacción que el stock y los costos. Antes se borraba después: si eso
  fallaba, el stock y los costos ya habían vuelto con la compra todavía ahí, y al reintentar el stock
  bajaba otra vez. Si la compra ya no está (la borró otra pantalla), no se toca nada y avisa "Esta compra
  ya se había eliminado.". Los costos vuelven a lo que dice la compra en la base, no la lista del panel.
- Un producto que se borró después de la compra: el aviso dice "ya no está entre los productos" (decía
  que le habían cambiado el costo desde la ficha).
Probado en el sandbox: doble clic en "Eliminar" de la #10, con la lectura demorada 1,5 s a propósito (como
con internet lento): un solo aviso; al aceptar, la compra se borró, el Aceite volvió a $16.000, $30.400 y
$20.800 con su fecha, el stock bajó una sola vez (de 36 a 35) y el Historial tiene una sola línea. Y con el
aviso de la #4 abierto, la compra se borró por fuera: al aceptar salió "Esta compra ya se había
eliminado." y el stock quedó igual.
Pruebas: 8 más; 7 cambios a propósito del código quedan atrapados. Total: 4089 en 91 suites.

**AL, subido el 02/10/2026** (Thiago: "revisalo y fijate que todo esté OK antes de pushear"; lo que encontró
la revisión se arregló y se probó antes de subir). Push a `main` de `0033c18` a `3230d04` (con el commit de
docs de AK). Solo cambia el panel. Vercel sirve los mismos archivos que el repo; la tienda y la pantalla de
ingreso del panel cargan sin errores (sin iniciar sesión), ya con el código nuevo. La clienta lo ve al
recargar (F5). Las compras cargadas antes no anotaban los costos: al borrarlas solo vuelve el stock (el
aviso lo dice).

### AM) Cargar compra: el total del renglón se puede escribir, y el costo sale solo · **SUBIDO A PRODUCCIÓN el 02/10/2026** (02/10/2026)

Pedido de Thiago: hay proveedores que no pasan lo que costó cada bolsa, sino el total ("4 bolsas de 2,5 kg,
$40.000"), y había que sacar la calculadora para dividir. Ahora el total de cada renglón (el número de la
derecha) es un campo "Total" que se puede escribir, en todos los renglones (Thiago eligió "en todos"):
- Se escribe el total y el costo sale solo: en una bolsa, el total por las bolsas que entraron (los gramos
  por el tamaño de la bolsa: 10.000 g en bolsas de 2,5 kg son 4), y el kilo de ahí, como si se hubiera
  escrito lo que costó la bolsa; por unidad, por las unidades; por kilo suelto, por los kilos. En pesos
  (los campos son solo números, ver abajo): $40.000 en 3 bolsas son $13.333 cada una.
- El total escrito queda exacto: es el subtotal que se guarda y lo que se le debe al proveedor
  (`_cpSubtotal` lo devuelve tal cual; si no, $40.000 en 300 unidades a $133 daban $39.900). Sin
  centavos, como todos los subtotales.
- Arriba dice cuántas bolsas son: "Total (4 bolsas)".
- Si se escribe el costo, manda el costo y el total sale de ahí, como siempre. Con el total escrito, si
  cambia la cantidad (o se dice de cuánto es la bolsa), el costo se vuelve a sacar. Vacío, vuelve a
  mandar el costo. Mientras se escribe, el total no se pisa; al salir del campo muestra lo que vale.
- Se guarda lo mismo de siempre (lo que costó la bolsa, el kilo, la unidad y el subtotal): "Actualizar",
  el precio, borrar la compra y las deudas siguen igual. `_cpDesdeTotal`, `compraCampo` (`'total'`),
  `_cpRefrescarFila`, `compraSalir`.
- El campo mide lo mismo que el número de antes (88 px), sin las flechitas, y entra hasta 8 cifras: con
  el ancho de los otros campos, en el renglón que pregunta la bolsa la × bajaba de renglón. (Un renglón
  con descuento ya bajaba el total a otra línea, por lo largo de lo de al lado del costo; sigue igual.)

Probado en el sandbox con clics y escribiendo de verdad, en EL KIOSQUITO (compra #13):
- Aceite De Coco Tostado (pregunta la bolsa): bolsa de 2,5 kg, 10.000 g y total $40.000: "Total (4
  bolsas)", $10.000 la bolsa y $4.000 el kilo (precio $7.600 y mayorista $5.200 el kilo);
- Nuez Mariposa x 3 kg: 12.000 g y total $120.000: $30.000 la bolsa, $10.000 el kilo;
- Aceite De Oliva: 6 u y total $99.000: $16.500 c/u (precio $31.350, mayorista $21.450);
- Castaña De Caju Tostado: 7 u y total $50.000: $7.142,86 c/u (todavía a centavos; ahora sale $7.143), y el
  renglón queda en $50.000 exacto.
Total $309.000. El aviso de guardar y el de "Actualizar" dijeron esos costos; la compra se guardó con esos
subtotales y costos, los productos quedaron con su costo, precio y mayorista nuevos, el stock subió, el
tamaño de la bolsa del Aceite De Coco quedó anotado y la compra anotó los costos de antes (para
borrarla). En FRUTICOR, la Almendra (pregunta la bolsa) con un total de 7 cifras: entra en el campo y la ×
queda en su renglón.
Pruebas: 22 más (las 5 que miraban el total como texto ahora miran el campo); 12 cambios a propósito del
código quedan atrapados. Total: 4111 en 91 suites.

Después, a pedido de Thiago (02/10), mirándolo en el panel:
- Solo números: en la cantidad, los costos y el total no entran letras, ni puntos ni comas ("40.000"
  queda 40000; antes un punto se leía como decimal y "40.000" era 40). Primero pidió leer el punto de
  miles y después, "más simple", que no se puedan escribir. Por eso los costos que salen del total van
  en pesos, sin centavos. En "¿De cuánto es la bolsa?" tampoco entran letras (con letras el total dejaba
  de andar); en kg queda la coma, para las bolsas de 2,5 kg (el punto se vuelve coma), y en g, solo
  números. Un costo con centavos todavía puede venir del remito o del producto: sigue andando.
- Sin la cantidad, sale del total: de las tres cosas (cantidad, costo, total) sale la que no se escribió.
  Con el costo y el total, la cantidad: el total por lo que cuesta cada una (la bolsa, la unidad o el
  kilo). Bolsas y unidades van enteras: si no da justo, la cantidad queda vacía y abajo del renglón, en
  amarillo: "Las cuentas no dan: $90.000 ÷ $10.500 (lo que cuesta cada una) = 8,57 unidades, y no se
  compran unidades partidas. Revisá el total o el costo, o escribí las unidades." Con otro costo, sale
  otra vez; si se escribe la cantidad, manda la cantidad y sale el costo (`_cpCantidadDesdeTotal`).
- Arriba de la cantidad dice "Gramos entrantes" o "Unidades entrantes", y debajo de los gramos, en kilos:
  5300 g, "Equivale a 5,3 kg". Los renglones por peso quedaron un poco más altos para que entre.
Probado en el sandbox escribiendo de verdad, en FRUTICOR (compra #14): la Almendra con "2kg" en la bolsa
(quedó 2 kg), "10.000" g (quedó 10000, "Equivale a 10 kg", "Total (5 bolsas)") y "102.000" de total
($20.400 la bolsa, $10.200 el kilo); la Galleta De Arroz con "10.500" de costo y "90.000" de total sin
unidades: el aviso amarillo con 8,57 unidades; con $84.000, 8 unidades y el aviso se fue. Se guardó por
$186.000, con las 8 unidades que salieron del total, y el stock subió 10.000 g y 8.
Pruebas: 29 más (y las 3 viejas que escribían centavos los ponen como si vinieran del remito); 22 cambios a
propósito del código quedan atrapados. Total: 4140 en 91 suites.

Y para que los números den bien (Thiago, 02/10): arriba de los renglones dice "Para que los números den
bien: escribí primero la cantidad que entró, y después el costo o el total (el otro sale solo)". Y cuando
la cantidad sale del total, abajo del renglón dice de dónde salió: "Salió del total: $50.000 ÷ $10.000 c/u
= 5 unidades. Si el costo cambió, escribí las unidades y el costo se corrige solo." Con el costo viejo la
cuenta puede dar entera y equivocada (una factura de 4 a $50.000 da 5). Al escribir la cantidad, el aviso
se va (`_cpSalioTxt`, `_cpAvisoFilaHtml`). Probado en el sandbox con la Galleta De Arroz: con $50.000 y sin
unidades salieron 5 y el aviso; con 4, el costo quedó en $12.500 y el aviso se fue. Pruebas: 2 más y 7
ajustadas; 4 cambios a propósito quedan atrapados. Total: 4142 en 91 suites.

Revisión antes de subir (Thiago: "que den números correctos, que no haya inconsistencias"):
- El total de la compra en pantalla contaba un renglón con el total escrito y sin cantidad ("las cuentas no
  dan"), que al guardar se descarta. Ahora cuenta solo los renglones con cantidad, como al guardar.
- En un producto sin costo cargado, el total escrito sin la cantidad se perdía al escribir el costo; ahora
  sale la cantidad. Y una cantidad que salió del total se borra si se borra el costo o la bolsa con que salió.
- Una prueba de 600 ediciones al azar (cantidad, costo, total, bolsa, con puntos y letras) mira después de
  cada una que todo cierre: los subtotales, el total de la compra, lo que sale del total, lo que se ve y, al
  guardar, lo guardado. Aparte se corrió con 30 semillas (18.000 ediciones): sin fallas, y también el stock
  que sube y el costo que pone "Actualizar" son los de la compra guardada.
Probado en el sandbox: la Galleta De Arroz con $85.000 y sin unidades (8,5, no da): el renglón dice $85.000
y el total de la compra $0; con 8 unidades, $10.625 c/u y el total de la compra $85.000. Pruebas: 6 más.
Total: 4156 en 91 suites.

### AN) Ventas: el renglón dice qué presentación se vendió · **SUBIDO A PRODUCCIÓN el 02/10/2026** (02/10/2026)

Pedido de Thiago: vendiendo el Mani RC de 80 g, en Ventas el renglón decía "Mani RC  2 u × $1.530" y no
cuál de las presentaciones era. Al vender se guarda el nombre del producto (`addVentaItem`: `p.nombre`), y en el
principal de un grupo el tamaño no está en el nombre sino en "Gramaje / Presentación".
- Ahora la lista de Ventas muestra el nombre que quedó en la venta con el tamaño del producto: "Mani RC x
  80 g" (`nombreVendido`, admin-variantes.js, con las mismas reglas que `_nombreConPresentacion`: si el nombre
  ya lo dice, queda igual). Se arma al mostrar: anda también con las ventas viejas y no cambia nada de lo
  guardado. Un granel cobrado por bolsas (escala) queda con su nombre, porque el renglón junta varias
  bolsas; sin presentaciones, o si el producto ya no está, como se guardó.
- No se tocó lo que se guarda: las Estadísticas agrupan por el nombre guardado, y cambiarlo partía un
  producto en dos ("Mani RC" las viejas y "Mani RC x 80 g" las nuevas). El ticket, la factura y la Caja
  siguen con el nombre guardado (para hablar con Thiago si los quiere igual).
Probado en el sandbox: la venta #42 se ve "Mani RC x 80 g  2 u × $1.530 = $3.060", la #41 "Yerba Mate
Tostado x 500 Gr" y la #1 (Almendra, sin presentaciones) igual que antes. Pruebas: 8 más; 4 cambios a
propósito quedan atrapados. Total: 4150 en 91 suites.

**AM y AN, subidos el 02/10/2026** (Thiago: "antes de pushear todo, hacé una revisión… que den números
correctos"; lo que encontró la revisión se arregló y se probó antes, ver §AM). Push a `main` de `3230d04` a
`fddc4bd` (con el commit de docs de AL). Solo cambia el panel. Vercel sirve los mismos archivos que el repo; la
tienda y la pantalla de ingreso del panel cargan sin errores (sin iniciar sesión), ya con el código nuevo.
La clienta lo ve al recargar (F5). Para decirle: en Cargar compra, escribir primero la cantidad, y los
números sin puntos (40000, no 40.000).

### AO) Stock con otra cara, como Ventas · **SUBIDO A PRODUCCIÓN el 08/10/2026** (07/10/2026)

Pedido de Thiago: "que le des un estilo mucho más cómodo y moderno (como el de ventas), que tire más
detalles… no agregues nuevas funcionalidades". Solo cambia cómo se ve: se hace lo mismo que antes.
- Arriba, como en Ventas: el título "Stock", el límite de stock bajo ("menos de 10 unidades o 500 g", el de
  Productos) y cuatro recuadros con todo lo que está en uso (sin los depurados, sin mirar la búsqueda):
  Productos (cuántos por unidad y por peso), Stock bajo, Sin stock (los en 0 y en negativo, y cuántos en
  negativo) y Valor del stock a costo (stock × costo, el granel por kilo; lo negativo no resta; avisa
  cuántos con stock no tienen costo). `resumenStockHtml` / `pintarResumenStock` (admin-stock.js), se pinta
  en `renderStockList`.
- Cada producto es una tarjeta. El stock va en color: verde, ámbar si queda poco (`esStockBajo`), rojo si
  está en 0 o en negativo. Abajo del nombre, etiquetas: "En negativo" / "Sin stock" / "Stock bajo",
  "Oculto en la tienda", "Caja cerrada", el código y el precio ("el kilo" en los granel) —
  `detalleStockHtml`.
- Un producto con bolsas o presentaciones es una tarjeta con sus filas adentro, y arriba "Entre todas: 233 g"
  (si son todas por peso o todas por unidad) — `totalGrupoStockHtml`.
- En el celular: las etiquetas van abajo del nombre y antes de los botones.
Probado en el sandbox con los 99 productos en uso: los recuadros (13 bajos, 10 sin stock con 5 en negativo,
$34.023.109) coinciden con una cuenta aparte en la página; los bloques y el celular (sin correrse de costado).
Pruebas: 9 más (t-stock-agrupado). Total: 4165.
Ideas que NO se agregaron (para hablar con Thiago): filtrar por estado (solo bajos / sin stock), ordenar por
valor, que el recuadro "Stock bajo" o "Sin stock" filtre la lista al tocarlo, y ver las últimas compras del
producto desde su fila. (El filtro por estado se hizo después, a pedido: §AP.)

### AP) Stock: aviso al seleccionar TODOS, y filtro por estado · **SUBIDO A PRODUCCIÓN el 08/10/2026** (07/10/2026)

Pedido de Thiago, después de ver §AO: (1) "al seleccionar el checkbox de seleccionar todos los productos…
que aparezca un cartel de advertencia… y si aceptás, al lado del checkbox aparece un cartel tipo ATENCIÓN:
todos los productos están seleccionados"; (2) el filtro por estado (la idea 2 de §AO).
- **Seleccionar todos** (`stockCasillaTodos`, admin-stock.js; la casilla de arriba lo llama): si con ese
  click quedarían elegidos TODOS los productos en uso, antes pregunta: "Vas a seleccionar TODOS los
  productos (1.320) para cambiarles el stock de una vez", en amarillo "Incluye las N bolsas y presentaciones
  de M productos: lo que cargues se suma o se resta en cada una por separado" (los bloques de
  `agruparParaStock`; si no hay, no sale), "Hacelo con cuidado…" y "¿Querés seleccionarlos igual?".
  El foco arranca en "Cancelar": Enter, Escape o tocar afuera no eligen nada. Con "Sí, seleccionar todos",
  como antes (`stockSeleccionarTodos`). Destildar no pregunta.
- **El aviso al lado de la casilla** ("ATENCIÓN: todos los productos están seleccionados",
  `pintarAvisoTodosStock`, lo llama `pintarSeleccionStock`): está mientras la selección tenga a todos los
  productos en uso. Sigue con una búsqueda puesta (la tanda iría a todos, no solo a los que se ven), y se va
  al sacar uno, con "Limpiar" o después de cargar la tanda.
- Con una búsqueda o un filtro puesto, la casilla elige solo los que se ven, sin preguntar y sin el aviso
  (como antes): ahí no son todos. Salvo que los demás ya estuvieran elegidos y con esos se completen:
  entonces sí son todos, y pregunta.
- **Filtro por estado** (`stockFilterEstado`, al lado de "Todas"): "Todo el stock", "Stock bajo", "Sin
  stock" (en 0 y en negativo, como el recuadro) y "En negativo". `coincideEstadoStock` (admin-stock.js), con
  las mismas cuentas que los recuadros; se suma a la búsqueda y a la categoría, y vuelve a la página 1. En
  un bloque sale el bloque entero, marcado el tamaño que coincide, y "Seleccionar los visibles" alcanza solo
  a esos (como con la búsqueda). Al cargar stock a uno, si deja de coincidir, sale de la lista. Si no queda
  ninguno, dice cuál: "No hay productos con stock bajo" / "sin stock" / "en negativo".
Probado en el sandbox (99 en uso): el aviso, cancelar con Enter, Escape, "Cancelar" y tocando afuera (nada
elegido), aceptar (99 elegidos y el aviso), sacar uno y volverlo, la búsqueda con todos elegidos (el aviso
sigue). La tanda con todos elegidos: +1 unidad llegó a los 65 por unidad y a ninguno de los 34 por peso
(comparado en la base, uno por uno), el valor del stock subió $645.400 (igual a la cuenta aparte), el
historial lo anotó; con -1 todo volvió a como estaba. Los filtros: 13 bajos, 10 sin stock, 5 en negativo, lo
mismo que los recuadros. Celular sin correrse de costado. Con los productos de producción (leídos, sin
tocar nada): el aviso diría 1.320 productos y "las 3 bolsas y presentaciones de 1 producto"; el filtro, 136
bajos, 418 sin stock y 35 en negativo (con 10 u / 500 g), como los recuadros.
Pruebas: 30 más (t-stock-agrupado). Total: 4195.
**Revisión antes de subir** (Thiago: "revisalo bien antes de pushear"; yo + dos revisores aparte, uno para
la selección y otro para el filtro): en lo nuevo no hubo errores ni números que no cierren. Se arregló: el
verde del tamaño que coincide dentro de un bloque no se veía desde §AO (la tarjeta nueva le tapaba el fondo:
`#sec-stock .stock-grupo .stock-row.stock-row-tam.coincide`), el "No hay productos" que dice cuál filtro, y
dos comentarios. Vistos y NO tocados, porque ya estaban antes (para hablar con Thiago):
- La selección guarda productos que después se depuran o se borran: con todos elegidos, depurar uno en
  Depuración y volver deja el contador en uno más que los productos en uso, y la tanda le carga también a
  ese. Arreglo propuesto: al dibujar Stock, sacar de la selección lo que ya no está en uso.
- La confirmación de la tanda dice "Sumar 1 unidad a 65 productos a 99 productos" y arranca en "Cargar".
  (Hecho el 08/10, a pedido: §AQ.)
  Se puede decir mejor ("a los 65 por unidad de los 99 elegidos") y, con todos elegidos, arrancar en
  "Cancelar".
- El pie de las páginas cuenta un bloque como uno: "1 - 20 de 25" con 26 productos (dos son tamaños de uno).
- La campanita usa otra regla para "poco stock" (5 u o menos / 500 g o menos, sin los ocultos) que los
  recuadros y el filtro (menos de 10 u / 500 g, configurables en Productos, con los ocultos): los números
  pueden no coincidir. Decidir cuál vale.
- El filtro (como la búsqueda y la categoría) queda puesto al salir y volver a Stock.

**AO y AP, subidos el 08/10/2026** (Thiago: "Termina eso y revisalo bien antes de pushear"; la revisión de
arriba se hizo y lo que encontró en lo nuevo se arregló y se probó antes). Push a `main` de `fddc4bd` a
`91275ed` (con los commits de docs). Solo cambia el panel. Verificado a las 00:10: Vercel sirve los mismos
`admin.html`, `admin-stock.js` y `admin-pagination.js` que el repo; la tienda y la pantalla de ingreso del
panel cargan sin errores (sin iniciar sesión), ya con el código nuevo. La clienta lo ve al recargar (F5).

### AQ) Stock: la confirmación de la carga en tanda se lee bien · **SUBIDO A PRODUCCIÓN el 08/10/2026** (08/10/2026)

Pedido de Thiago ("mejorá lo del punto 2, que se lee mal"): la confirmación de "Agregar al stock" en tanda
decía "Sumar 1 unidad a 65 productos a 99 productos:" (el "a 99" sobraba, y con las dos cantidades quedaba
pegado a la segunda línea) y arrancaba en "Cargar" también con todos elegidos. Ahora (`agregarStockMasivo`,
admin.html):
- Una línea por clase, con "a cada uno" (no se reparte: cada producto recibe la cantidad entera):
  "Por unidad (65 productos): se suma 1 unidad a cada uno." / "Por peso (14 productos): se suman 1.500
  gramos (1,5 kg) a cada uno." Al descontar, "se descuenta(n) … de cada uno". Con uno solo, sin "a cada uno".
- La clase elegida cuyo campo quedó vacío lo dice: "Por peso (34 productos): no cambian, porque no
  escribiste gramos."
- Abajo, como antes, los nombres (los 6 primeros y "y N más"), y "¿Confirmás?".
- Con TODOS los productos elegidos (`stockSonTodos`): arriba, en amarillo, "Están seleccionados TODOS los
  productos.", y el foco arranca en "Cancelar": un segundo Enter en el campo de la cantidad no carga.
  Sin ser todos, arranca en "Cargar" como antes.
No cambia lo que se carga ni el aviso de después ni el historial.
Probado en el sandbox: con los 99 elegidos y 1 unidad, el texto de arriba, y el segundo Enter canceló (nada
cambió en la base; la selección y la cantidad quedan). Con "tostado" (41: 27 por unidad y 14 por peso), 1
unidad y 1.500 g: llegó +1 a los 27 y +1.500 g a los 14, y son justo los 41 elegidos (comparado en la base,
uno por uno); con -1 y -1.500 ("se descuenta 1 unidad de cada uno", "se descuentan 1.500 gramos (1,5 kg) de
cada uno") todo volvió a como estaba, recuadros incluidos. Pruebas: 9 más (t-stock-agrupado). Total: 4204.

**AQ, subido el 08/10/2026** (Thiago: "si ya revisaste que todo está OK, subilo"; antes se repasó el cambio
entero, el build y las pruebas). Push a `main` de `91275ed` a `bfad2cd` (con los commits de docs). Solo cambia el
panel. Verificado a las 00:29: Vercel sirve el mismo `admin.html` que el repo; la tienda y la pantalla de
ingreso del panel cargan sin errores (sin iniciar sesión). La clienta lo ve al recargar (F5).

### AR) Venta: el cliente elegido se ve elegido, y Clientes del local con botones de texto · **SUBIDO A PRODUCCIÓN el 08/10/2026** (08/10/2026)

Pedido de Thiago: (1) "al buscar y seleccionar un cliente cuando vas a vender… se escribe en la barra de
búsqueda pero no queda claro si se seleccionó… que diga 'Cliente seleccionado:'"; (2) "en clientes del local,
los 3 botones de acción están por ícono, cambialos por texto… el reloj… 'Ver cobros'". Y: "no subas nada a
producción ya que la clienta está usando el sistema", "no abras el sandbox ahora".
- **Venta minorista y mayorista** (`pintarClienteElegido` / `cambiarClienteElegido`, admin-clientes.js): al
  tocar un cliente de la lista, en el lugar del buscador queda un recuadro verde "Cliente seleccionado:" con
  el nombre (y su número si es de la web), si es del local o de la web, su teléfono o mail, y "Cambiar".
  "Cambiar" vuelve el buscador con el nombre marcado: si se sale sin elegir ni escribir, sigue el mismo
  cliente; escribir lo suelta, como antes. Sin un cliente de la lista (Consumidor Final en la minorista, un
  nombre escrito a mano en la mayorista) se ve el buscador como siempre. Se pinta al elegir, al abrir (venta
  nueva, la que se edita, el pedido que pasa a venta, la mayorista) y al salir del buscador. No cambia lo que
  se guarda: sale de los mismos campos (el nombre, el id oculto y "elegido"). El del pedido del panel no se tocó.
- **Clientes del local** (`filterClientes`): los tres botones con texto: "Ver cobros" (era el reloj; abre la
  ficha: lo que debe, sus compras y los cobros), "Editar" y "Eliminar" (en rojo). En el celular van en su
  renglón, debajo del cliente, repartidos a lo ancho.
Probado sin el sandbox (a pedido) en una página de prueba local, `_test-clientes.html` (ignorada por git: no
se sube), que toma el CSS, las ventanas y las funciones del admin.html real con clientes de mentira y sin
Firebase: elegir; "Cambiar" y salir sin elegir (vuelve el mismo); cambiar por otro; escribir y salir
(Consumidor Final en la minorista, el nombre escrito en la mayorista); uno de la web con su número; en compu y
en celular. Pruebas: 19 más (t-clientes-local). Total: 4223.
- **La mayorista cierra la lista al salir del campo** (Thiago dijo que sí, 08/10): con un nombre escrito a mano
  la lista quedaba abierta encima de "Medio de pago", y un clic ahí elegía un cliente sin querer. Ahora
  `onBlurClienteVentaMay` (admin.html) la cierra, como la minorista; no completa nada (la mayorista acepta un
  nombre escrito) y, si había un cliente elegido, vuelve el recuadro.
**Probado en el sandbox (08/10)**, con clientes creados desde el panel (el sandbox no trae): "Agregar cliente
nuevo: Pepe Prueba" desde la venta → al guardar la ficha queda elegido con el recuadro → venta #41 ($25.330) con
`cliente` y `clienteId`; editarla (tarjeta fija de siempre) y guardar con Transferencia → el cliente sigue;
editar la #1 (Consumidor Final, $600) y elegirle a Pepe con el buscador → queda con su id; un cliente de la web
(creado en el emulador) → "#7 Bruno Web · Web · mail" → venta #42 con `clienteAuthUid`; el pedido #1 con Pepe
→ "Convertir a venta" ya trae el recuadro → venta #43 ($1.200) con su id y el pedido "confirmado"; mayorista con
Pepe → venta #1 ($19.370) con su id; la lista de la mayorista se cierra al tocar afuera y con Tab; sin tocar el
cliente → #44 "Consumidor Final" sin id. La ficha de Pepe: 4 compras y $46.500 (= 25.330 + 600 + 1.200 + 19.370).
"Ver cobros" abre esa ficha, "Editar" su ficha de edición y "Eliminar" la pregunta de siempre (cancelada).
Vistos y NO tocados (ya estaban, para hablar con Thiago):
- En Clientes del local, la tarjeta ("3 ventas | $27.130") y los números de arriba cuentan solo las ventas
  minoristas (`loadClientes` lee `ventas`), y la ficha suma también las mayoristas ("4 compras, $46.500"):
  con compras mayoristas no coinciden.
- Al editar una venta con un cliente del local, la tarjeta fija muestra su código interno ("#T42NI30…"),
  que no le dice nada a la clienta.

### AS) Crear un cliente con teléfono se cortaba (en producción desde el 26/09) · **SUBIDO A PRODUCCIÓN el 08/10/2026** (08/10/2026)

Encontrado probando §AR en el sandbox: "Nuevo cliente" (desde Clientes, la venta, la mayorista o el pedido) con
un teléfono de 6 dígitos o más, y sin otro cliente con ese teléfono o DNI, NO se guardaba: salía "Error: Cannot
read properties of null (reading 'telefono')". El aviso de "Cliente repetido" (revisión del 26/09, commit
`b393a7a`, en producción desde ese día) leía `_rep.telefono` también cuando no había repetido (`_rep` null). Sin
teléfono, o con menos de 6 dígitos, sí se guardaba.
- Arreglo (`saveCliente`, admin.html): `const _porTel=!!_rep&&…`. El aviso de repetido sigue igual.
- La prueba de entonces miraba solo que la línea estuviera escrita; ahora `saveCliente` se corre de verdad: con
  teléfono se guarda y queda elegido en la venta; con el teléfono de otro pregunta y, si dicen que no, no se
  guarda; sin teléfono, como siempre. Con la línea vieja, la prueba falla con el mismo mensaje.
- Probado en el sandbox: "Pepe Prueba" (desde la venta) y "María Prueba" (desde Clientes), los dos con teléfono.
Se puede averiguar, leyendo sin tocar nada, cuántos clientes se crearon desde el 26/09.

**AR y AS, subidos el 08/10/2026** (Thiago: "sería clave subirlo ahora… ¿es seguro subir esto a producción?",
con la clienta usando el sistema). Antes: repaso del cambio entero, el build y las pruebas (4229). Seguro con
la clienta adentro: solo cambian pantallas del panel; no hay cambios de datos, reglas ni funciones; su
pestaña abierta sigue con lo de antes hasta que recargue, y las llamadas nuevas van con `typeof`, así que si
el navegador mezcla un archivo viejo con uno nuevo no se rompe nada. Push a `main` de `bfad2cd` a `88eb353`.
Verificado a las 10:47: Vercel sirve los mismos `admin.html` y `admin-clientes.js` que el repo; la tienda y la
pantalla de ingreso del panel cargan sin errores (sin iniciar sesión). La clienta lo ve al recargar (F5),
mejor entre una venta y otra.

### AT) Proveedores: listas de pedidos para mandar por WhatsApp · **SUBIDO A PRODUCCIÓN el 12/10/2026** (08/10/2026)

Pedido de Thiago: en Proveedores, un botón "Lista de pedidos" para ir agregando productos y cuánto de cada uno
("teniendo en cuenta todo tipo de situación: bolsas, presentaciones, productos con una sola bolsa, productos
sin bolsa"), ponerle nombre a la lista y guardarla; abajo de cada lista "Copiar mensaje" y "Mandar mensaje":
mandar pide primero "el número de WhatsApp de la persona y el nombre", después dice "El mensaje se enviará a:
…" y abre WhatsApp, "ya sea web o el de escritorio, ¿podés poner ambas opciones?".
- **El botón** "Lista de pedidos" está en la ficha de cada proveedor (al lado de "Exportar"), no arriba de todo:
  abre "Lista de pedidos para el proveedor FRUTICOR", con las listas de ese proveedor y "Nueva lista"
  (`admin-listas-pedido.js`; las tres ventanas vacías están al final de admin.html). Cada lista guarda de qué
  proveedor es (`proveedorId`).
- **Armar o editar** ("Nueva lista para el proveedor FRUTICOR"): el nombre; los productos de ese proveedor, en
  uso (sin escribir nada están todos y el buscador los filtra; las bolsas de un producto juntas, como en Cargar
  compra), cada uno con su stock y cómo se pide; la lista, con la cantidad y su unidad; "Guardar lista". La
  cantidad arranca vacía (ni 0 ni 1) y puede quedar vacía: al guardar avisa cuál o cuáles no tienen ("Galleta
  De Arroz no tiene cantidad (se pide en unidades). Si guardás así, en el mensaje va a ir sin cantidad: el
  proveedor va a ver solo el nombre. ¿Guardar igual?", con "Completar cantidades", que vuelve al primero vacío,
  o "Guardar igual"); una cantidad mal escrita no deja guardar. Si se sale con cambios sin guardar, pregunta.
- **Cómo se pide cada producto** (las reglas de Cargar compra, `_cpGramosBolsa`): la bolsa de un producto con
  varias bolsas, en bolsas; uno por peso con una sola bolsa conocida (anotada aparte, `bolsaGramos`, o en el
  nombre), en bolsas ("2 bolsas de 5 kg" si el nombre no lo dice); por peso sin bolsa, en kilos con coma
  ("2,5 kg"); por unidad, con presentaciones o no, en unidades.
- **Cada lista**: sus renglones, "Editar", "Eliminar" (pregunta), "Copiar mensaje" y "Mandar mensaje". Sin nadie
  guardado, mandar pide nombre y WhatsApp ("Primero tenés que guardar el número de WhatsApp de la persona y el
  nombre."). El número se escribe solo con números (no entran letras ni espacios) y se acomoda solo mientras se
  escribe: "351 999 9999" (en Buenos Aires, "11 2345 6789"). Son 10 números, sin el 0 ni el 15 (pegado con +54 9,
  con el 0 o con el 15, se sacan; uno de otro país ya no se puede poner). Se guarda en el formato de WhatsApp
  (549 y los 10 números): "El mensaje se enviará a: Juan (351 999 9999) · Cambiar". Al mandar: "WhatsApp Web" (pestaña nueva, `web.whatsapp.com/send`) o "App de
  escritorio" (`whatsapp://send`), con el mensaje ya escrito.
- **El mensaje**: "Hola! Te paso el pedido:" y un renglón por producto ("- Mani x 1 kg: 3 bolsas",
  "- Almendra: 2 bolsas de 5 kg") y "Gracias!". Uno sin cantidad va solo con el nombre ("- Galleta De Arroz").
  El saludo va sin el nombre de la persona guardada (Thiago, 08/10: "capaz guardan con algo raro para
  identificarlo y va a quedar raro en el mensaje"); el nombre solo sirve para saber a quién se le manda.
- **Dónde**: la colección nueva `listasPedido` (solo admins, regla nueva en `firestore.rules`). Queda en el
  historial al crear, editar y eliminar.
- **Para subirlo hay que publicar las reglas** (`firebase deploy --only firestore:rules --project
  brotesdietetica-2f78e`): sin la regla nueva, en producción las listas no se pueden leer ni guardar. Es un paso
  aparte del push y necesita el OK de Thiago.
Probado en el sandbox, con productos armados en el emulador para cada caso (Mani de 1 kg y de 3 kg, Semilla De
Chia con la bolsa de 5 kg anotada, Semilla De Zapallo x 10 kg), Harina De Garbanzo por kilo, una presentación de
Yerba Mate y Nuez por unidad: cada uno con su unidad y así guardado en la base; "Copiar mensaje" avisa;
"Mandar mensaje" sin nadie pide el contacto, que se guarda con el número de WhatsApp (0351 15 555-1234 ->
5493515551234) y queda "El mensaje se enviará a"; WhatsApp Web arma el enlace con el mensaje entero (la app no se
abrió, para no abrir WhatsApp de verdad con un número inventado); editar pregunta al salir sin guardar y guarda
sin tocar el contacto; el historial; en el celular, sin correrse de costado. Pruebas: 58 (t-listas-pedido).
Total: 4288.
Ideas que NO se agregaron (para hablar con Thiago): agregar a la lista escaneando con la pistola; armar la lista
sola con lo que está sin stock o bajo de un proveedor; anotar cuándo se mandó cada lista.
Después de verlo, Thiago pidió (08/10): el botón solo dentro de un proveedor y con solo sus productos, el título
con el proveedor, el número solo con números y acomodado, y las cantidades vacías con aviso (commit 6b82841).
Probado en el sandbox: arriba de Proveedores ya no está; en FRUTICOR y en EXQUISITECES, solo sus 5 productos y
sus listas; las cantidades arrancan vacías; el aviso con uno y con varios sin cantidad; guardado con la cantidad
vacía (null) y en el mensaje solo el nombre; el número con el teclado: las letras y el espacio no entran,
"35144" queda "351 44", corregir uno del medio no corre el cursor y el número 11 no entra; pegado "+54 9 351
555-1234" queda "351 555 1234"; con menos de 10 no se guarda; WhatsApp Web con el mensaje entero
(5493519998877; la app no se abrió); en el celular, sin correrse. Pruebas: 75 (t-listas-pedido). Total: 4305.
Después, el saludo sin el nombre: probado en el sandbox con la lista de FRUTICOR (guardada a nombre de
"Fruticor"): "Copiar mensaje" y WhatsApp Web arrancan con "Hola! Te paso el pedido:" y siguen yendo al número
guardado. Sandbox cerrado el 08/10 (puertos verificados).

### AU) Caja viandas aparte · ETAPAS 1, 2 y 3 HECHAS (investigación, implementación y revisión con pruebas) · **SUBIDO A PRODUCCIÓN el 12/10/2026** (10/10/2026)

Pedido de Thiago (10/10, con lo que dijo la clienta): "quiere literalmente una caja aparte, para ver el dinero
aparte que generó solo las viandas (platos de cocina)… una copia exacta de la caja actual, pero solo para viandas,
y que el dinero de ambas cajas esté separado, no se juntan… que se tenga que arquear la caja también y todo". En
Ventas, además de Minoristas y Mayoristas, "Viandas"; abajo de "Caja", "Caja viandas". Los resúmenes separados
("Ventas caja normal y ventas caja viandas, y el total"), por ejemplo en el Centro de avisos. "En la caja viandas
solo deberían aparecer las viandas… y en la caja normal solo productos normales que NO sean viandas." Pidió
trabajarlo en etapas: 1 investigación, 2 implementación, 3 revisión profunda con pruebas. Reemplaza la idea vieja
de un apartado dentro de la misma caja (08/10).

**Qué es vianda (leído en producción, solo lectura, 10/10).** El proveedor `P1aeb1vKVlCUsj13NaFj` tiene 25
productos, todos platos de cocina y nada más (uno, "Tortilla de espinaca mediana", sin categoría). Pero otras 12
viandas de cocina están en `ZrIt3Woh5qLkOIa6qsWo`, un proveedor "general" con 237 productos de todo (bazar, velas,
especias…): Lasagna bolonesa, Bombas de papa CHICAS, Guiso de alubias, Guiso de lentejas, Tartas de pollo o espinaca
(integral o manteca), Tarta brocoli o 3 cebollas Int o Manteca, Humita, Crepes de Pollo, Croquetas de trigo,
Croquetas de puerro, Pastel de quinoa y mani, Pollitos (varias parecen repetidas de las de la cocina). Sojitas,
Manjar, Hesai y Arrolladito están en "Viandas y comidas listas" pero son de marcas compradas. Los nombres de los
proveedores no se pueden leer sin entrar al panel. Propuesta: por proveedor, con una marca en el proveedor
("cocina", como `pdfSemanal`: `listas/{id}` es solo para admins, sin regla nueva), y las 12 pasarlas a la cocina.

**Diseño propuesto.**
- **Cajas de viandas en una colección aparte** `cajasViandas` (+ `movimientos`), con su puntero
  `config/cajaViandasEstado` y su contador `config/cajasViandasCount` ("Caja viandas #0001"). Así ninguna
  consulta de la caja de siempre cambia de sentido (con un campo `tipo` en `cajas`, el respaldo
  `where estado==abierta limit 1` (admin-caja.js:228) agarraría la de viandas, el freno "Ya hay una caja abierta"
  (:915) no dejaría abrir la segunda, el fondo sugerido (:898) y el historial (:486) se mezclarían, y Estadísticas
  tomaría "la peor caja del día"). Necesita DOS bloques nuevos en firestore.rules (la colección y su subcolección:
  las reglas no bajan) y publicarlas (paso aparte, con OK). Sin índices compuestos nuevos si las consultas se arman
  bien (fondo sugerido con `orderBy(abiertoEn)` + filtro en memoria).
- **admin-caja.js parametrizado** (una instancia por caja; las cuentas en una sola función): la caja de siempre
  conserva sus nombres y variables globales (`cajaActual`, `loadCaja`, `getCajaAbiertaIdLive`…), que leen
  admin-alertas.js:58-62, admin-inicio.js:353-355, admin-atajos.js y las pruebas. Copiar el módulo (~1845 líneas,
  ~80 nombres) se descartó: un nombre sin cambiar pisa la caja de siempre, y los arreglos de plata se separarían.
  Copias del HTML para lo que actúa sobre la caja abierta (sección, abrir, movimiento, corte parcial, cierre) con
  ids nuevos; detalle, exportar y "Ver ventas" compartidos, sabiendo de qué caja son.
- **Las ventas de viandas en `ventas`** con `cajaTipo:'viandas'` (escrito al crearla, aunque no haya caja
  abierta) y el `cajaId` de la caja de viandas. Así siguen andando sin tocar: editar, borrar, ticket, factura,
  stock, el fiado del cliente, unir clientes, Depuración y Proveedores. Una colección aparte (`ventasViandas`)
  se descartó: unos 12 lugares la ignorarían en silencio (deudas del cliente que no se ven ni se pueden cobrar,
  productos de la cocina propuestos para depurar, uniones de clientes rotas). Numeración: la misma serie que las
  minoristas (`config/ventasCount`; números únicos, con saltos en cada lista).
- **La venta de viandas**: el mismo modal de la minorista en "modo viandas" (bandera que se pone al abrir y se
  borra en `openVentaModal`, porque Escape no pasa por `closeVentaModal`). Tres frenos para que nada se mezcle:
  el buscador muestra solo lo que corresponde; `_agregarItemVenta` (admin.html:3866) frena; y un control final
  en `saveVenta`/`saveVentaMay` (por `sugerirPresentacion`, las bolsas de granel, editar y los pedidos, que
  cargan productos sin pasar por `_agregarItemVenta`). Al editar, solo se controlan los renglones nuevos (las
  ventas viejas tienen platos de cocina vendidos como minoristas).
- **Ventas → Viandas**: lista igual a Minoristas (Ventas, Facturado, Ticket promedio, Fiado sin cobrar, filtro por
  mes, buscar, Editar/Factura/Ticket/Eliminar); Minoristas deja afuera las de viandas. El arreglo `ventasData`
  puede seguir con las dos (cada lista filtra) para que las búsquedas por id de editar/factura/ticket/pedido anden.
- **Pedidos web**: la tienda vende viandas y un pedido puede mezclar. Propuesta: al pasarlo a venta, si mezcla, dos
  ventas (la normal con el envío y el cupón, y la de viandas), las dos con el stock ya descontado por el pedido; el
  pedido guarda las dos (hoy tiene un solo `ventaId`, usado al borrar, al volverlo a pendiente, en Estadísticas,
  el ticket del pedido y la reseña). Solo viandas → venta de viandas.
- **Fiado**: el cobro (`confirmarCobroCC`, admin.html:5645) hoy pone UN ingreso en la caja de siempre. Debe ir a la
  caja de cada venta (dos ingresos si paga de las dos), con el aviso por caja si alguna está cerrada.
- **"Ventas fuera de caja" / Adjuntar** (admin-caja.js:255-276, 1441-1455): cada caja solo las suyas (si no, la
  plata de una venta de viandas hecha con la caja cerrada entra al arqueo de la otra).
- **Resúmenes**: Centro de avisos, tarjeta "Ayer" (admin-inicio.js:256-304, 392-421): caja normal, caja viandas y
  total. Aviso "La caja de viandas quedó abierta del…" en la campanita (admin-alertas.js:57-67), el Centro y la
  caja. Estadísticas (admin-stats.js:105-541): viandas aparte en los totales, el día (las dos cajas), "Contra
  <mes>" y "Ver ventas" (tercera columna); el color del día por la caja de siempre. Clientes: el total del cliente
  sigue sumando todo; en la ficha, la deuda separada por caja y una marca "VIANDAS". Proveedores y Depuración
  siguen contando las viandas (son por producto).
- **Mayorista**: sin viandas (propuesta). Atajos i/e/x: la caja que está en pantalla. El lector: en Ventas →
  Viandas vende viandas; una vianda en una venta normal, aviso. Historial, arqueo impreso/PDF/CSV y nombres de
  archivo con "viandas".
- **Lo vendido antes de subirlo** queda como caja normal (no se toca el pasado).

**Riesgos de plata y cómo se cubren**: venta a la caja equivocada (los tres frenos + `cajaTipo` al crear + el
puntero de viandas sin respaldo a la caja de siempre); la caja de siempre agarrando la de viandas (colección
aparte); "Adjuntar" con ventas de la otra caja (filtro por `cajaTipo`); fiado a la caja equivocada (un ingreso por
caja); cerrar la caja equivocada desde un atajo o un modal compartido (modales propios + atajos según la pantalla);
una regla faltante en la subcolección (falla en silencio: se prueba en el sandbox, que aplica las reglas).

**Cosas que ya estaban así (encontradas al investigar, NO incluidas sin el OK de Thiago)**: el cobro de un fiado
no pregunta cómo pagó y siempre suma al efectivo esperado (si pagó por transferencia, el arqueo da faltante); borrar
una venta de una caja cerrada no la marca (editarla sí; la mayorista tampoco al editar); "Fiado sin cobrar" (neto)
y "Debe" de la ficha (con envío) difieren por el envío; si falla una lectura al cerrar, la caja podría cerrarse con
las ventas en cero (hoy vuelve a abrir el cierre si cambian los números).

**Decidido por Thiago (10/10)**: las 12 viandas del proveedor general van a la cocina, pero NO moverlas hasta que
Thiago avise (lo habla con la clienta); pedidos web mixtos: dos ventas solas (la normal con envío y cupón, y la de
viandas); viandas por mayor: no, solo en Ventas → Viandas; el cobro del fiado: que pregunte cómo pagó (el efectivo
suma al cajón; transferencia y tarjeta quedan anotadas sin sumar al efectivo esperado). Lo demás, con la propuesta.
Etapa 2 (implementación) arrancada el 10/10.

**Hecho (etapa 2, 10/10; commits 4fa6842 y 6c4365b).** El diseño de arriba, con las decisiones de Thiago:
- Menú: "Caja viandas" abajo de Caja y "Viandas" en Ventas. La caja de viandas es la misma pantalla que la del
  local (abrir con su fondo, movimientos, corte parcial, cierre y arqueo, historial, imprimir/PDF/CSV con
  "viandas" en el título y en el nombre del archivo), con su colección `cajasViandas`, su puntero y su numeración.
  admin-caja.js tiene una instancia por caja (`CAJAS.principal` y `CAJAS.viandas`); la del local conserva sus nombres.
- Qué es vianda: lo de un proveedor tildado "Es la cocina" (casilla nueva en la ficha del proveedor, campo
  `cocina` en `listas/{id}`). **Sin ningún proveedor tildado no hay viandas y todo sigue como antes.**
- Ventas → Viandas: la lista y "Nueva venta de viandas" (el modal de la minorista en modo viandas,
  admin-viandas.js). Tres frenos: el buscador, agregar y el control al guardar (la mayorista también: las viandas
  no se venden por mayor).
- Pedidos web: solo viandas → una venta de viandas; mixtos → dos ventas solas (primero la del local con el envío
  y el cupón, con una nota fija que avisa; al guardarla se abre la de las viandas). Si la de viandas no se hace,
  el tablero muestra "Faltan las viandas" y el pedido el botón "Pasar las viandas a venta"; no se lo deja pasar a
  confirmado o entregado sin cobrarlas. El cupón que no entra en la del local pasa a la de viandas. El ticket del
  pedido junta las dos. Borrar la del local se frena mientras exista la de viandas.
- Fiado: el cobro pregunta cómo pagó (efectivo suma al cajón; transferencia y tarjeta quedan anotadas sin sumar
  al efectivo esperado) y va a la caja de cada venta.
- Resúmenes: Centro de avisos ("Ventas caja normal · Ventas caja viandas · Total"), aviso de la caja de viandas
  abierta de otro día, Estadísticas (totales por caja, el día con las dos cajas, "Contra <mes>", "Ver ventas" con
  las de viandas aparte y botón a Viandas). Atajos i/e/x y V según la pantalla; el lector manda una vianda a la
  venta de viandas.

**Revisión y pruebas (etapa 3, 10/10; commits bfca023, 2075407 y dc343b3).** Dos revisiones de código encontraron 17 cosas
(el cupón del pedido partido, el ticket del pedido, el stock al borrar o volver a pendiente un pedido a medio pasar,
las viandas del pedido anotadas al pasar la primera venta, la segunda venta releída, el freno al pasar a entregado,
la marca de la cocina releída antes de vender, la carrera entre las dos listas, textos): todas arregladas. Pruebas:
`t-caja-viandas.js` (121) y la suite entera (4428, 0 fallas); 10 de 10 roturas a propósito detectadas. En el
sandbox, con los números comprobados contra la base en cada paso: ventas de las dos cajas y sus frenos; pedido mixto
(las dos ventas, el stock sin descontarse dos veces, cancelar la de viandas, borrar en orden, volver a pendiente y
facturar de nuevo); pedido con cupón de $20.000 ($18.620 en la del local, $1.380 en la de viandas, total $16.620);
pedido solo de viandas; fiado por transferencia; las dos cajas cerradas (una exacta y otra con $120 de faltante y
su motivo); el arqueo impreso y el CSV; abrir las dos de nuevo (cada una sugiere su fondo); Estadísticas, Centro de
avisos y campanita; editar una venta de viandas de una caja cerrada (marca SU caja); atajos, lector y celular.

**Decisiones que tomé, CONFIRMADAS por Thiago el 10/10** (las tres como estaban): el cupón de un pedido mixto se usa primero en la venta del local y lo
que sobra en la de viandas; las ventas de viandas siguen la misma numeración que las minoristas (números únicos,
con saltos en cada lista); la primera caja de viandas sugiere $0 de fondo (después, lo que quedó en la anterior).

**Subido el 12/10/2026** (Thiago: "Genial, subí los cambios a prod", después de una revisión rápida: 4449 pruebas, reglas 61/61): las reglas publicadas primero (antes se comparó que las de producción eran las del repo; después se leyeron publicadas, con `cajasViandas`, sus `movimientos` y `listasPedido`) y el push `88eb353..ebbb1d6` (22 commits: §AT a §AW). Verificado: Vercel sirve los mismos archivos que el repo (16 revisados); la tienda y la pantalla de ingreso del panel cargan sin errores, sin iniciar sesión. Falta: tildar "Es la cocina", que la clienta recargue (F5) y avisarle; las 12 viandas cuando Thiago avise; los contadores de cupones de §AV si se corrigen.

**Cómo se subió (referencia)**: 1) publicar las reglas (`firebase deploy --only firestore:rules`:
`cajasViandas` y sus `movimientos`; van también las de `listasPedido` de §AT) ANTES del push, porque sin ellas la caja
de viandas no abre; 2) el push. Después: tildar "Es la cocina" en el proveedor de la cocina
(`P1aeb1vKVlCUsj13NaFj`) y pasar las 12 viandas del proveedor general cuando Thiago avise. Lo vendido antes queda como
caja normal. Avisarle a la clienta (texto simple) y que recargue (F5).

**Cosas viejas encontradas al probar**: (ARREGLADO el 10/10, ver §AV) al pasar a venta un pedido web con cupón, el panel anotaba otro
uso del cupón (`cuponCajaRegistrarUso` en `saveVenta`, desde el 07/09; la tienda ya lo había anotado): cada pedido web
con cupón contaba dos usos y uno con tope de usos se apagaba antes. Editar una venta le cambia la hora a la de la
edición. El corte parcial y el cierre dicen "Fiado (no cobrado)" aunque después se haya cobrado.

### AV) El cupón de un pedido web se contaba dos veces · ARREGLADO, **SUBIDO A PRODUCCIÓN el 12/10/2026** (10/10/2026)

Encontrado probando la caja viandas; Thiago: "Arreglá primero eso del cupón web que se cuenta dos veces". La tienda
anota el uso del cupón al confirmar el pedido (app.js, en `cuponesUsos` con el uid del cliente; comprar exige sesión).
Al pasar ese pedido a venta, el panel lo volvía a anotar (`cuponCajaRegistrarUso` en `saveVenta`, canal "mostrador",
desde el 07/09, commit 64b5248) y la Cloud Function `procesarUsoCupon` suma 1 por cada registro: cada pedido web con
cupón contaba 2 usos. Efecto: una promo con tope de usos se apagaba a la mitad (con tope 100, a los 50 pedidos); una
sin tope mostraba el doble de usos; los de un solo uso (los de reseña) no cambiaban (ya se apagaban con el primero).

**Arreglo** (750581e): el panel anota solo los cupones que aplicó la cajera (`deCaja`, que pone `cuponCajaAplicar`),
igual que ya hacía `cuponCajaRevalidar`. El cupón de un pedido siempre viene de la tienda (el panel no tiene cómo
ponérselo a un pedido) y la tienda ya lo anotó. Pruebas: `t-cupones-ticket.js` (+5, con la función ejecutada; sin el
arreglo fallan); suite 4433, 0 fallas. Sandbox: cupón WEB1000 con tope 2 y el pedido #10 con el uso anotado como lo
anota la tienda → pasado a venta (#56): sigue en 1 uso y ACTIVO (antes quedaba en 2 y apagado). Cupón impreso TYPT4K3
canjeado en el mostrador (#58: $12.800 − $2.000 = $10.800): 1 registro "mostrador", 1 uso, apagado (era de un solo uso).

**En producción**: los usos de los cupones usados en pedidos web desde el 07/09 están contados de más, y alguna promo
con tope pudo haberse apagado antes de tiempo. No se puede ver sin entrar al panel (`cuponesUsos` es solo para admins):
se ve en Cupones ("X/Y usos" e INACTIVO). Corregir los contadores es una escritura en producción, solo con OK de Thiago
(se puede armar un script que recuente sin los duplicados: los registros "mostrador" cuya venta viene de un pedido web).

**Otro detalle viejo visto al probar (ARREGLADO el 10/10, ver §AW)**: "Imprimir un cupón de descuento en el ticket" decía "No hay promos
activas" si en esa sesión no se entró antes a Cupones: las promos se cargan solo en esa sección (`cuponTicketPromosPintar`
usa `cuponesData`, que llena `loadCupones`).

### AW) Centro de avisos con un recuadro por caja, tecla C y promos sin entrar a Cupones · **SUBIDO A PRODUCCIÓN el 12/10/2026** (10/10/2026)

Pedido de Thiago (10/10): "Arreglá lo de no hay promos activas, y acá en centro de avisos separá esto que quede más
claro cuáles ventas son de caja normal y cuál de viandas. Y agregá de atajo la letra C del teclado para abrir ventas
viandas".
- **Centro de avisos, tarjeta de Ayer**: en vez de la línea "Ventas caja normal: … · Ventas caja viandas: … · Total: …",
  tres recuadros: "Caja normal" (verde, el ícono de Caja), "Caja viandas" (ámbar, el ícono de Caja viandas) y "Total de
  las dos", cada uno con la plata y la cantidad de ventas. En el celular quedan uno abajo del otro. Sin cocina marcada y
  sin ventas de viandas, la tarjeta queda como antes. Solo visual (`_iniHtmlAyer` en admin-inicio.js y su CSS `.ini-caja`).
- **Tecla C** (de cocina): "Nueva venta de viandas" en el grupo Acciones, abre la venta de viandas desde cualquier
  pantalla (como V la venta y M la mayorista). Sale en la ayuda ("?") y se puede cambiar en Configuración. En producción
  no hay atajos personalizados (`config/atajos` no existe, leído el 10/10), así que la C está libre.
- **"No hay promos activas"** (visto en §AV): al tildar "Imprimir un cupón de descuento en el ticket", si las promos no
  se leyeron todavía, se leen en ese momento (`loadCupones`, la misma de la sección Cupones; dice "Buscando promos..."
  mientras tanto) y una sola vez.

Pruebas: t-inicio.js (+6, los recuadros con sus números), t-cupones-ticket.js (+4, las promos al tildar),
t-caja-viandas.js (+6, la C pasando por el teclado de verdad, sin teclas repetidas); suite 4449, 0 fallas. Sandbox:
la tarjeta de Ayer ($12.800 caja normal, $18.000 caja viandas, $30.800 las dos) en la computadora y en el celular; recién
recargado y sin entrar a Cupones, al tildar el cupón aparecen las 4 promos; la C en el Centro de avisos abre "Nueva venta
de viandas"; la ayuda la muestra. Commit d3596b7.

### AX) Pagar una venta con varios medios · investigación del 13/10 · YA HECHO el 19/10 en otra sesión (ver "Hecho el 19/10" en §0)

**Quedó hecho el 19/10 en otra sesión** (commits e78cae4, 8473de2 y 2a9b955, subidos; detalle en "Hecho el 19/10"). Thiago, el
21/10: "olvidamos esto, ya está hecho". Lo de abajo queda solo como referencia. Revisado el 21/10 en el código nuevo:
las dos cosas viejas siguen (se puede fiar a "Consumidor Final" y editar una venta fiada ya cobrada), y la ficha y el
cobro del fiado cuentan la venta mixta entera (§AY).

Pedido de Thiago (13/10): una venta pagada con más de un medio ("mitad efectivo y mitad transferencia, o $2.000 de
efectivo y $6.000 de transferencia"). Respuestas: en todas las ventas (minorista, mayorista, viandas y pedidos web);
con todos los medios del sistema (Efectivo, Tarjeta, Transferencia y Cuenta Corriente: hasta 4 partes); el fiado en
una parte, "creo que sí, pero puede ser delicado: depende de la investigación". Pidió investigar sin tocar código.

**Hoy**: una venta guarda UN medio (`medioPago` y `medioPagoKey`, `keyDeMedio`/`medioKeyDeVenta` en admin.html) y el
total entero cuenta en ese medio en todos lados. No hay nada de pago dividido (el "Paga con / Vuelto" del ticket existe
en admin-ticket.js pero ninguna pantalla carga `pagoCon`).

**Dónde pega** (unas 35 funciones en 6 archivos; mapa hecho con un script de lectura):
- Plata que tiene que dar exacta: `calcularTotalesCaja` (las dos cajas: el efectivo esperado sale de acá y el cierre
  congela `ventasPorMedio`); Estadísticas por día y por mes (`tocar`, `totalesMes` en admin-stats.js); el fiado
  (`_esFiadoImpago`, "Debe" y la deuda por caja en la ficha, la lista y el total del cobro, el ingreso que el cobro
  carga en la caja, "Fiado sin cobrar" de Minoristas y Viandas); y guardar la venta (las partes tienen que sumar el total,
  también después de que `cuponCajaRevalidar` corrige el cupón al guardar, o de un cambio de envío).
- Lo que se muestra: los chips y la búsqueda de las tres listas, el renglón de cada venta en la caja (detalle, arqueo
  impreso, CSV y PDF, "Ver ventas"), el ticket, el ticket del pedido (`_tpVentasJuntas`), la factura A4 y el historial.
- Los formularios: el de la venta minorista (lo usan también la de viandas y la conversión de pedidos; la segunda venta
  de un pedido mixto hereda el medio de la primera) y el de la mayorista, cada uno con su forma de dividir y de cargar
  las partes al editar.
- NO cambian: las reglas de Firestore (ventas es solo de admins y no valida campos), las Cloud Functions (ninguna lee el
  medio), la tienda (el pedido web no trae medio: se elige al pasarlo a venta) ni las ventas viejas.

**Diseño propuesto**: las ventas con un solo medio quedan exactamente como hoy. La dividida guarda además `pagos` (cada
parte con su medio y su monto), `medioPago` con el texto "Efectivo + Transferencia" y `medioPagoKey` en "mixto". Una sola
función devuelve las partes de cualquier venta (la vieja, una sola parte con el total) y todos los lugares de arriba
suman por parte. Así las 12 pruebas que hoy miran el medio siguen valiendo y se agregan las de la venta dividida.

**El fiado en una parte**: encaja con la regla de hoy ("se saldan ventas ENTERAS": la parte fiada se cobra entera, con
`ccPagado` en la venta), pero la deuda pasa a ser esa parte y no el total en unos 8 lugares; si alguno queda con el total,
al cliente se le cobraría de más. Con dos frenos queda acotado: (1) con una parte fiada hay que elegir un cliente, y (2)
una venta con el fiado ya cobrado no deja cambiar sus pagos. Es alrededor de un tercio del trabajo y la mayor parte de
las pruebas.

**Cosas viejas encontradas (NO tocadas)**: hoy se puede vender "Cuenta Corriente" a "Consumidor Final": esa deuda suma en
"Fiado sin cobrar" pero no tiene ficha donde cobrarla, así que no se puede saldar nunca. Y editar una venta fiada que ya
se cobró no está trabado: si se le cambia el medio o el total, la caja puede contar dos veces la misma plata. Los dos
frenos de arriba los arreglarían también para el fiado entero (cambia cómo funciona hoy: a decidir).

**Al subirlo**: F5 en todas las computadoras enseguida. Una pestaña vieja abierta leería una venta dividida como "otro"
medio y su arqueo daría mal hasta recargar.

**Tamaño estimado**: mediano, entre un tercio y la mitad de la caja de viandas (unas 25 a 30 partes del código, casi todas
chicas, más el editor de pagos en los dos formularios y una prueba nueva con los números de cada relación). Por etapas como
la caja de viandas: implementación y después revisión con pruebas y el sandbox.

### AY) Pago mixto: la ficha del cliente y el cobro del fiado cuentan la venta entera · ARREGLADO el 21/10 (subido el mismo día)

Visto el 21/10 al actualizar §AX, leyendo el código del pago mixto (subido el 19/10). Una venta mixta puede dejar una
PARTE fiada, y `_esFiadoImpago()` ya la reconoce y `_montoFiadoImpago()` devuelve solo esa parte ("Fiado sin cobrar" la usa).
Pero la ficha del cliente y el cobro siguen sumando `Number(v.total||0)`, la venta ENTERA: "Debe" en el resumen y en el
recuadro de la deuda (y su reparto local/viandas), el renglón de cada venta en "Registrar cobro", "Total a cobrar", los
montos por caja del aviso, el total del historial y `g.total`, que es el ingreso que el cobro carga en la caja
(`renderFichaResumen`, `renderFichaCC`, `openCobroCC`, `_pintarTotalCobroCC`, `confirmarCobroCC`).

**Con números**: venta mixta de $8.000 ($2.000 en efectivo y $6.000 fiados). La ficha dice "Debe $8.000" en vez de $6.000;
al cobrarla, "Total a cobrar" dice $8.000 y entran $8.000 a la caja. Si el cliente paga los $6.000 que debe en efectivo,
la caja espera $2.000 más de lo que hay (un faltante inventado, porque esos $2.000 ya se contaron el día de la venta); si
paga lo que dice la pantalla, se le cobran $2.000 de más. Las ventas de un solo medio no cambian (para ellas la parte
fiada es el total).

**Arreglado el 21/10** (Thiago: "sí, arreglalo, lo revisás en el sandbox y si está todo OK pusheá"). Dos funciones nuevas al
lado de `_montoFiadoImpago`: `_tieneFiado(v)` (si la venta tiene una parte fiada, cobrada o no) y `_deudaFiado(v)` (lo que
el cliente DEBE de esa venta: la parte fiada tal como se cobró, con el envío, que también lo debe; con un solo medio es el
total, como siempre). Ojo: `_montoFiadoImpago` va sin el envío (para las listas), por eso no servía para la ficha. Las usan
"Debe", el recuadro de la deuda y su reparto por caja, el renglón y el total de "Registrar cobro", el aviso por caja, el
ingreso que entra a cada caja y las tres marcas (lista de ventas, COBRADO de la ficha, "todo el fiado está cobrado"). En una
mixta, el chip dice cuánto: "DEBE $6.000", "Fiado sin cobrar $10.000", y el cobro aclara "fiado de una venta de $8.000".
Pruebas: `t-pago-mixto.js` +19, con las funciones de verdad de la ficha y el cobro (sin el arreglo fallan); suite 4584, 0
fallas. **Sandbox** (puerto 5180): caja del local con $5.000 y de viandas con $3.000; Marta compra #41 $12.800 ($2.800 en
efectivo + $10.000 fiados), #42 $9.310 fiado entero, y #43 de viandas $18.000 ($3.000 transferidos + $15.000 fiados). La ficha
dijo "Debe $34.310" (antes habría dicho $40.110), del local $19.310 y de viandas $15.000; cobradas la #41 y la #43 en efectivo:
"Total a cobrar $25.000" (antes $30.800), entraron $10.000 a la caja del local y $15.000 a la de viandas; quedó "Debe $9.310".
Las dos cajas cerraron exactas ($17.800 y $18.000, diferencia $0). **Subido el 21/10** (push 2a9b955..a376d63, verificado:
Vercel sirve los mismos archivos que el repo; tienda y pantalla de ingreso del panel sin errores, sin iniciar sesión).

**Lo que proponía**: en esos lugares usar la parte fiada (`_montoFiadoImpago(v)`) en vez del total,
con pruebas y probado en el sandbox antes de subir (regla del 21/10). De paso, tres marcas que miran solo
`medioKeyDeVenta(v)==="cuenta_corriente"` y no ven la parte fiada de una mixta: el chip "Debe/Fiado cobrado" de la lista de
ventas, el chip "COBRADO" de la ficha y el texto "todo el fiado está cobrado". Para saber si ya pasó en producción: buscar
en Ventas, desde el 19/10, ventas "Mixto" con una parte en Cuenta Corriente.

### AZ) Carga de la lista de GR (PDF "Lista GR - 19-10-26 - Oportunidades") · CARGADO EN PRODUCCIÓN el 22/10/2026

**Lo pedido** (Thiago, 22/10): cargar los productos del PDF de GR que pasó la clienta, con 65% de ganancia minorista en todos,
sin mayorista, stock 0 en el producto y en cada bolsa, en un proveedor nuevo; la categoría que trae el PDF y la subcategoría
que más corresponda; los que tienen costo x 1, 2, 5 y/o 10 kg, con una bolsa por tamaño a su costo; la columna "X Bulto" no se
usa. Primero leerlo y confirmar, después cargar. **Respuestas de Thiago a las dudas**: los 13 "Sin Stock" y los 7 que solo
tienen precio por bulto NO se cargan; los 3 de precio raro se cargan igual, con los precios del PDF ("cargalos nomás"); el
proveedor es el que la clienta había creado ese mismo día a las 17:19, "GR - DISTRIBUIDORA (FR. SC)" (`tABfNzUzc2Bn0N3WVm8q`),
con el nombre que le puso ella; visibles; la Yerba Tamanduá y la Harina de almendra con piel certificada (dos renglones cada
una, x 1 kg y x 10 kg) van como un solo producto con su bolsa de 10 kg; los que solo vienen de 5 o 10 kg arrancan en esa bolsa.

**Lo que entró**: 114 productos, 306 fichas (96 con bolsas, que suman 192 bolsas, y 18 simples). Todo `tipoVenta: 'peso'`,
con el costo POR KILO (el PDF dice "PRECIOS X KG"), `porcentaje` 65 y `precio = Math.round(costo * 1,65)` (la cuenta del
formulario), `porcentajeMayorista` 0 y `precioMayorista` 0 (la venta mayorista cobra el de mostrador), `stock` 0, sin
`oculto` (visibles), sin foto ni descripción. Los campos son exactamente los del formulario: `saveProduct` para el principal
(`gramaje` "1 kg" si tiene bolsas, `null` si es simple) y `guardarVariantesForm` para cada bolsa ("Almendra Carmel x 2 kg",
`gramaje` "2 kg", `gramajePadreId`). Códigos 202041 a 202346, con la cuenta de `sugerirCodigoProducto` (la serie del panel
ya iba por 202040). Categorías: 11 de las 30 que ya había (no se creó ninguna). Subcategorías por tipo (Almendras, Castañas,
Nueces, Maní, Mix de frutos secos, Pasas de uva, Granolas, Snacks salados, etc.), agregadas en `_categorias` como lo hace
"Agregar subcategoría" (arrayUnion). Hasta ahora ningún producto tenía subcategoría: en la tienda, esas 11 categorías muestran
ahora la fila de subcategorías, con solo los de GR adentro. Nombres como los escribe la clienta, con tres errores del PDF
corregidos (Non Pareil, D'Agen, Pará). La tabla completa está en `migracion/gr-revisar.txt` y los ids creados en
`migracion/gr-cargados-prod.json` (los dos fuera de git).

**Los 3 de precio raro**, cargados tal cual: Castaña Cajú W3S Brasil (1 kg $16.350, 2 kg $16.020, 5 kg $16.180, 10 kg $16.510: la
de 10 kg sale más cara por kilo que la de 1 kg), Grana de Maní (5 kg $2.600 y 10 kg $2.730) y Maní Repelado Tostado sin Sal
Virginia (5 kg $3.120, contra $3.280 del "con sal"; parece un número cambiado con el bulto). Al tocar sus costos, el panel va a
avisar que una bolsa más grande sale más cara por kilo (§1-bis AG): es lo esperado.

**No se cargaron**: 13 "Sin Stock" (Almendra Non Pareil Grande, Almendra Partida Fina, Pasa Rubia Importada, Ananá Cubo
Amarillo, Rojo y Verde, Jengibre en Cubo, Granola sin Azúcar, Maíz Frito Mostaza y Miel, Maíz Frito Queso, Mermelada de
Membrillo, Chía Económica y Zapallo Pelado Natural Premium) y 7 con solo precio por bulto (Maní con Cáscara, Maní Repelado
Tostado con y sin Sal Económico, Papaya Nacional Multicolor, Cacao Amargo Alcalino Socau Brasil, Coco Rallado Medium Fat y
Fruta Glaseada).

**Cómo se hizo**: el PDF se leyó con pypdf (modo layout) y cada precio se asignó a su columna por la posición (comparado con la
captura de Thiago). Un script arma el plan y otro crea cada producto con sus bolsas en UNA escritura (todo o nada, con "que no
exista" en cada ficha), siempre primero en seco. **Ensayo entero en el sandbox** (puerto 5180, con las 30 categorías de
producción y el proveedor con el mismo id): verificación ficha por ficha (todo igual al plan, la fecha del costo la pone
`registrarCambioDeCosto`, los otros 100 productos sin cambios); Productos muestra "4 bolsas" con "$53.060 la bolsa / $26.530 el
kilo"; en una venta de mostrador, Almendra Carmel 300 g a $44.204 el kilo ($13.261), que al pasar a 2,5 kg cambia sola al precio
de la bolsa de 2 kg ($109.438), Nuez Amber 300 g al de la bolsa de 5 kg ($5.252) y Granola Crocante 500 g ($5.544): total
$120.234, "Stock insuficiente" → "Vender igual", y el stock sale de la bolsa cobrada (x 2 kg a -2,5 kg). En la tienda la tarjeta
dice "$44.204 el kilo · 2 kg o más: $43.775 · 5 kg o más: $43.329 · 10 kg o más: $42.900 · Sin stock". **Producción** (Thiago:
"Carga todo a producción"): foto de los otros 1326 productos, un producto primero (Almendra Carmel con sus 3 bolsas), verificado
y mirado en la tienda, y después los otros 113. Verificado: 114 de 114 productos y 306 de 306 fichas iguales al plan, todas con
la fecha del costo, ningún código repetido en el catálogo, las subcategorías en sus 11 categorías, los otros 1326 productos sin
cambios (misma fecha de modificación), los logs de `registrarCambioDeCosto` sin errores y la tienda con 695 productos visibles
(389 + 306), sin errores de consola.

**Lo que ve la clienta**: los 114 en Productos y en la tienda, como "Sin stock" y sin foto hasta que les cargue stock (la tienda
tarda hasta 3 minutos en mostrarlos, por su caché). En el Centro de avisos, la línea "Además hay N productos publicados sin
stock" sube en unos 300. Unos 25 se parecen a productos visibles de otros proveedores (por ejemplo Coco en Escamas de MARTIN
F.S.): en la tienda están los dos, cada uno con su precio. Si tenía el panel abierto durante la carga, F5.

**Para deshacer**: borrar los ids de `migracion/gr-cargados-prod.json` (o los productos del proveedor `tABfNzUzc2Bn0N3WVm8q`,
si la clienta no le agregó otros) y sacar las subcategorías nuevas de sus categorías.

### BA) Exportar Costos: un reporte para comparar costos por producto y por familia · SUBIDO A PRODUCCIÓN el 29/10/2026

**Lo pedido** (la clienta, por el grupo, 28/10): "Necesitaría filtrar y exportar reporte de costos por productos y familias de
productos para cotejar precios antes de realizar los pedidos a proveedores y comparar sus costos". Lo que había: "Exportar
Costos" bajaba TODO el catálogo en Excel o CSV (sin filtros, sin categoría, la columna "CODIGO" es el código de barras); en
Productos se puede filtrar y ver el costo, pero no exportarlo; los PDF de precios y el reporte del proveedor no traen costos.
Thiago: en vez de un botón nuevo, que sea el mismo "Exportar Costos".

**Lo hecho** (`admin-reporte-costos.js`, nuevo): "Exportar Costos" abre una ventana que pregunta qué bajar.
- **Reporte para comparar costos**: categoría, subcategoría (solo con una categoría elegida), proveedor, nombre, "Solo visibles /
  Visibles y ocultos / Solo ocultos" y "Ordenar por: Nombre / Costo, de menor a mayor". Arranca con los filtros que tiene puestos
  la tabla de Productos y dice cuántos van a salir ("Van a salir 22 productos (cada bolsa cuenta como uno)."); con cero no deja
  bajar. El buscador no distingue tildes ni mayúsculas y pide cada palabra por separado: "castana caju" trae "Castaña Cajú W4" y
  "Castanas De Caju", que es comparar el mismo producto de dos proveedores. **PDF** apaisado, una tabla por familia (categoría ·
  subcategoría), con Producto, Proveedor, Costo ($26.530 /kg o $1.200 c/u), Costo de la bolsa ($53.060 (2 kg)), Último cambio y
  Precio. **Excel**: una sola tabla con Categoría y Subcategoría como columnas y los montos como números (para ordenar y filtrar
  ahí). La bolsa es la misma de Cargar compra (`_cpGramosBolsa`). Por nombre, cada producto con sus bolsas de la más chica a la
  más grande; por costo, del más barato al más caro, primero los por kilo y después los por unidad.
- **Planilla para actualizar costos**: la de siempre (`exportCostosWithFormat`), **sin tocar**. Es la que vuelve a entrar por
  "Importar Costos", y `processExcel` decide que un archivo es "de costos" porque NO tiene STOCK ni CATEGORIA: agregándole la
  categoría, reimportarla se tomaba como un alta masiva y duplicaba el catálogo. Por eso el reporte es otro archivo.
- `exportarDoc` acepta `horizontal: true` (hoja apaisada); los demás exportes siguen verticales.

**Pruebas**: `pruebas/t-reporte-costos.js` (52, con admin-variantes, admin-compras y admin-costos de verdad); suite 4637, 0 fallas.
De paso, `t-costos-viejos.js` tenía una prueba que fallaba sola desde el 22/10 (fecha fija contra el reloj de verdad): ahora la
fecha sale de hoy (commit aparte, solo la prueba). **Sandbox** (5180, con los 114 de GR cargados con el script de §AZ): Productos
filtrado por Frutos secos + "almendra" → la ventana arrancó con esos filtros, "22 productos", el PDF salió apaisado en 1 página
con los números de cada bolsa (Almendra Carmel x 5 kg $26.260 /kg, $131.300 la bolsa, $43.329 /kg); "castana caju" con visibles
y ocultos por costo, en Excel: 23 renglones de tres proveedores, del más barato al más caro, montos como números; la planilla de
siempre: mismas columnas, 405 renglones, hoja "Costos"; subcategoría Almendras (23), cero resultados (no deja bajar), Volver y
Escape; el reporte de todo GR: 306 renglones en 36 familias. Los archivos se miraron en memoria, sin descargar.

**Segunda vuelta** (Thiago, 29/10, después de verlo en el sandbox; `e50a9e6`):
- La ventana muestra **lo que va a salir**: una tabla simple (Producto, Proveedor, Costo) con los primeros 100, en el orden
  elegido (el mismo del Excel), y abajo, resaltado, cuántos más hay y el total ("+200 productos" en ámbar, "TOTAL: 300" en
  verde; con 100 o menos, solo el total). Se rehace con cada filtro (`reporteCostosVista`, sin calcular la bolsa, que recorre el
  catálogo por producto). Reemplaza al "Van a salir N productos".
- La planilla ya no dice "La de siempre:".
- **La raya de los títulos en el PDF** cortaba la primera fila: estaba a 2,5 mm debajo de los títulos y la letra sube unos 2,3 mm.
  Ahora va a 1,6 mm de los títulos y la primera fila 5,5 mm más abajo. Es del motor (`_expPDF`), así que se arregla también en
  los PDF del proveedor y de las compras.
- La ventana con otra cara: el ícono del título en un recuadro verde, las dos opciones como tarjetas con ícono y flecha (se
  levantan al pasar el mouse), los filtros en un recuadro de 3 columnas con un ícono en cada etiqueta, la tabla con los títulos
  fijos y renglones alternados, y una raya arriba de los botones. Con pantallas bajas la tabla se achica (entre 150 y 320 px) para
  que los botones de bajar se vean sin bajar la ventana (en 768 px de alto quedaba 72 px más alta).
- Pruebas: `t-reporte-costos.js` 64 (con 300 productos: 100 en la tabla, "+200 productos", "TOTAL: 300"; 101 dice "+1 producto"; y
  la posición de la raya contra un jsPDF de mentira, que con la cuenta vieja falla); suite 4649, 0 fallas. **Sandbox**: GR → 100
  renglones, "+206 productos · TOTAL: 306"; sin filtros "+299 productos · TOTAL: 399"; la ventana entra entera en 1024 x 768; el PDF
  de 16 páginas con la raya entre los títulos y la primera fila.

**Tercera vuelta** (Thiago, 29/10; `abd86cb`): "+299 productos" y "TOTAL: 399" sueltos no se entendían.
- Ahora abajo se lee como una cuenta: "100 en la lista + 299 más en el archivo = TOTAL: 399 productos" (en ámbar los que no se
  ven); al final de la tabla, un renglón "Y 299 productos más, que no se muestran acá pero salen en el PDF y en el Excel". Con 100
  o menos: "Se ven todos en la lista" y el total.
- Los 6 campos del filtro con la receta de los buscadores y del formulario del producto (fondo más claro, borde verde, anillo al
  escribir); la subcategoría apagada queda punteada.
- **El límite de 100 no es por la base**: ni la vista ni el archivo leen Firestore, usan los productos que el panel ya tiene
  (`allProducts`, leídos una vez al entrar). Es por la pantalla: medido en el sandbox con 1.624 productos simulados, redibujar
  con 100 tarda ~13 ms por letra y con todos ~130 ms. Para llegar a 13 ms, un solo `Intl.Collator` para ordenar (con
  `localeCompare` y opciones se armaba uno por comparación: 84 ms).
- La tabla se achica un poco más con pantallas bajas (los bordes de 2 px la pasaban 3 px en 768 de alto). Pruebas: 65; suite 4650,
  0 fallas. Probado en el sandbox.

**Para tener en cuenta**: hoy solo los 114 de GR tienen subcategoría; para comparar "todas las almendras" de todos los
proveedores sirve el buscador por nombre (o ponerles subcategoría a los parecidos que ya estaban, desde su ficha). **Al subir**:
avisarle a la clienta cómo se usa (+F5).

### BB) Las lecturas de la base: A (el sandbox) y B (cada venta guardada) · B SUBIDO A PRODUCCIÓN el 29/10/2026

**Lo pedido** (Thiago, 29/10): "no puede ser que con solo 1.6k de productos hayamos pasado dos veces las lecturas de 50k
diarias", buscar el o los problemas (N+1 o lo que sea) y proponer soluciones. Después de ver el análisis: "arranca con A y B
[...] no nos podemos permitir un error catastrófico".

**Lo encontrado** (código, cantidad de documentos y métricas minuto a minuto; todo de solo lectura): no hay un N+1 clásico (el
único lugar que lee producto por producto es el carrito al confirmar, y está bien). El problema es **releer todo cada vez**. En la
base: 1.636 productos (937 ocultos), 685 ventas (407 del último mes), 3.168 de historial.
- Abrir el panel o F5: ~2.150 (los productos, 30 días de ventas del Centro de avisos y lo chico).
- Una visita a la tienda: ~1.640 (el catálogo entero, ocultos incluidos).
- **Cada venta guardada releía todas las ventas del mes**: ~400 por venta a fin de octubre (el 28/10 se vieron 372, 414 y 315 justo
  después de vender). Es lo único que **empeora con el crecimiento**: con n ventas en el mes se leen unas n²/2.
- Entrar a Clientes del local: 685 (todas las ventas de 12 meses). Entrar a Proveedores: 685 (90 días) más las compras.
- **Levantar el sandbox: ~1.650 de producción**. La vista previa abre la raíz del puerto, y la raíz era la tienda conectada a la
  base real (solo `/admin` avisaba). En 35 días se levantó unas 25 veces y se abrió la tienda real unas 20 para verificar subidas:
  unas 75.000 lecturas del desarrollo. Los picos de más de 50.000 caen en días de subidas; los días sin desarrollo son livianos.

**A) El sandbox ya no abre la tienda real** (`dev-server.js`, que no se publica): con el sandbox andando, `/` y `/index.html`
llevan a `/sandbox`; la tienda contra el emulador sigue en `/sandbox/index`, y `npm run dev` no cambia. Pruebas:
`pruebas/t-sandbox-raiz.js` (7, levanta `dev-server.js` de verdad en un puerto libre). **Comprobado en las métricas**: al levantar
el sandbox a las 19:52, 0 lecturas en producción.

**B) Guardar una venta lee solo esa venta** (`refrescarVentaEnLista` en admin.html): 1 lectura en vez del mes entero. La pone en
`ventasData` en su lugar y queda **igual que si se releyera el mes**: el documento de la base, la fecha como Date (como lo arman
`loadVentas` y `loadVentasViandas`), solo si cae en el mes elegido (con "Todos los meses", las 500 más recientes) y en el orden de
la consulta (fecha de la más nueva a la más vieja y, con la misma fecha, el id de mayor a menor, comprobado en el emulador).
`saveVenta` solo cambia cómo refresca la lista: escribe lo mismo que antes (las mismas 13 escrituras).
- **Relee como antes cuando no lo puede asegurar**: si la lectura falla; si la última carga de la lista todavía no llegó o falló
  (al llegar pisaría la venta con el mes sin ella; las dos cargas marcan `window._ventasCargaOk` con su ficha cuando llegan
  enteras); o si con "Todos los meses" y la lista llena (500) la venta sale de la lista o queda última (la que sigue en la base no
  está en memoria). Si mientras tanto empezó otra carga (se cambió de mes o de lista), no hace nada: esa empezó después de guardar
  y ya la trae.
- **Lo que apareció probando, antes de commitear**: la primera versión perdía la venta de la lista si se guardaba mientras la
  lista todavía venía en camino (con conexión lenta, hasta volver a entrar); con "Todos los meses" y más de 500 ventas, pasar una
  venta a una fecha vieja dejaba la lista con una de más (en el sandbox habría dado $11.776 de más en Facturado); y si se cambiaba
  de lista en el medio, la relectura cortaba la carga nueva (Viandas quedaba en "Cargando..."). Las tres arregladas; las pruebas
  nuevas fallan contra la primera versión (16) y pasan con la final.
- **A la vista no cambia nada.** Lo que carga otra computadora aparece al volver a entrar a Ventas o con "Volver a cargar" (antes
  aparecía también al guardar una venta).
- Pruebas: `pruebas/t-venta-en-lista.js` (46): venta nueva, editar, cambiar la fecha y el mes, empates, la que ya no está, Viandas,
  "Todos los meses" con 520 (cuándo relee y cuándo no), 400 operaciones al azar contra releer (con menos y con más de 500), y con
  `loadVentas` y `loadVentasViandas` de verdad: la marca, la venta hecha con la carga en camino (en los dos órdenes de llegada), la
  carga fallada, el cambio de mes y el pase a Viandas en el medio. Suite 4703, 0 fallas; `npm run check` bien.
- **Sandbox** (5180, con la cuenta de Thiago): venta nueva (#41, $6.400) arriba de todo; editarla a x2 (Facturado $636.254 →
  $642.654); pasarla a septiembre (sale de octubre: 15 ventas, $629.854; aparece en septiembre el 15/09); editarla en septiembre
  (x3, $677.966); una venta nueva con septiembre a la vista (no aparece); "Todos los meses" (#43, $20.570: 43 ventas, $1.812.950).
  Con el código final: venta nueva #44; la carga en camino (relee); con 480 ventas viejas de relleno (524 en total), "Todos los
  meses" muestra 500: editar la #44 no relee ($2.396.890), pasarla a enero relee, sale la #44, entra la #1024 y Facturado da
  $2.385.114; y Viandas (tildado "Es la cocina" en GALLETAS VEGANAS, venta #45 de $19.000). **En cada paso la lista, las tarjetas y
  el paginado quedaron idénticos a releer el mes.** En las métricas de ese mismo día, a las 20:24, hubo 372 lecturas pegadas a
  escrituras: el patrón de una venta guardada en el panel real (releer octubre). Con B sería 1.
- **Antes de dar el OK para subir** (Thiago: "¿es seguro pushear todo?"), los pedidos de la tienda, que también guardan con
  `saveVenta`: el #00001 pasado a venta (#41, $1.200, enlazada en el pedido) y un pedido mixto armado en el emulador (#00006:
  Almendra y Harina Integral, con VERDEDIET tildado "Es la cocina"), que hizo las dos ventas solas (#42 del local, $1.200, y #43
  de viandas, $17.850; el pedido quedó con las dos y sin viandas pendientes). Cada venta con 1 lectura y la lista idéntica a
  releer; Minoristas 17 ventas y $632.254, Viandas 1 venta y $17.850. Suite 4703, 0 fallas; producción no tenía nada nuevo.
- **Subido el 29/10/2026** (Thiago: "Dale, subilo a producción"): push `a376d63..e821b07` (16 commits: el reporte de costos de
  §BA y B de §BB, con sus docs). Solo el panel: sin reglas, funciones, tienda ni datos. Verificado: Vercel sirve los mismos
  archivos que el repo (14 revisados, entre ellos `admin.html`, `admin-reporte-costos.js`, `admin-exportar.js` y
  `admin-viandas.js`); la tienda y la pantalla de ingreso del panel cargan sin errores, sin iniciar sesión, con el código
  nuevo adentro. Falta avisarle a la clienta lo del reporte de costos (+F5); lo de las ventas no se nota.

**Lo que queda**, esperando a Thiago:
- **C) La tienda baja solo los visibles**: ~940 lecturas menos por visita (−57%), y carga más rápido en el celular. Antes hay que
  anotar `oculto: false` en 359 productos de producción (53 viejos y las 306 fichas de GR), **con su OK**; el panel tiene que
  ponerlo al crear (4 caminos: `saveProduct`, `guardarVariantesForm`, Importar Nuevos y el otro import de Excel); después la tienda
  pide `where('oculto','==',false)`, y al subir se revisa que no quede ninguno sin el campo.
- **D) El Centro de avisos guarda las ventas en el navegador** y al abrir el panel trae solo las nuevas: ~400 por apertura. Mediano.
- **E) Clientes lee solo las ventas con cliente y Proveedores reusa lo ya leído**: 685 o más por clic, y deja de crecer. Chico o
  mediano.
- La venta **mayorista** tiene el mismo patrón de releer al guardar (hoy no hay ventas mayoristas; no se tocó).
- A largo plazo, si la tienda tiene muchas visitas: un catálogo público armado por una Cloud Function (un documento por visita en
  vez de 700). Resolvería además que hoy los costos se pueden leer sin iniciar sesión.

**Al subir**: nada que avisarle a la clienta.

**Los US$ 0,08 de octubre, cuenta por cuenta** (Thiago, 29/10: "cada 100k de lecturas cobra 0.03, y ni llegamos a las 100k
[...] nos cobró como si hubiéramos tenido aprox 250k"). Medido con las métricas de producción y los precios del catálogo de
Google (todo de solo lectura; el día cortado como lo corta Google):
- **El gratis de Firestore es por día, no por mes**: 50.000 lecturas, 20.000 escrituras y 20.000 borrados por día y por proyecto,
  y el día se reinicia a la medianoche del Pacífico (en octubre, las 04:00 de Argentina). En octubre, hasta el 29, hubo **524.946
  lecturas** (no menos de 100.000), 4.824 escrituras y 19 borrados, pero casi todo entró en el gratis de cada día. Solo dos días
  pasaron las 50.000 lecturas: el **01/10** (59.460: 9.460 de más) y el **07/10** (54.032: 4.032 de más). En total, **13.492
  lecturas cobrables**. Contado por día de Argentina el que pasaba era el 22/10; con el corte del Pacífico quedó en 48.046.
- **En São Paulo, donde está la base, la lectura cuesta US$ 0,045 cada 100.000** ("Cloud Firestore Read Ops Sao Paulo"); los
  US$ 0,03 son el precio de Iowa (us-central1). Las 13.492 de más: **US$ 0,006**. Las escrituras nunca pasaron las 20.000 por día.
- **El resto es de las funciones.** Corren en Cloud Run en São Paulo con 1 CPU y 256 MB cada una (recalcularUsoStorage, 512 MB).
  En octubre: registrarCambioDeCosto 583 s y 2.364 llamadas, registrarReposicion 672 s y 2.076 (las dos corren con cada cambio de
  un producto: ventas, compras, la carga de GR), recalcularUsoStorage 242 s y 318, restarUsoStorage 6 s y 1. A US$ 0,0000336 el
  segundo de CPU y US$ 0,0000035 el GiB por segundo: **unos US$ 0,054**. Eso lo cubre el gratis mensual de Cloud Run (180.000
  segundos de CPU, 360.000 GB-segundos y 2 millones de llamadas por mes, por cuenta de facturación), del que se usó menos del 1%.
  Google lo muestra así: en el informe aparece como costo de uso y se descuenta en "Otros ahorros". Por eso "nos los regalaron".
- **Suma: unos US$ 0,06 hasta el 29/10.** US$ 0,054 de funciones, cubiertos por el gratis, más US$ 0,006 de lecturas de más, que
  es lo único que se paga de verdad. Los ~US$ 0,02 que faltan para los 0,08 de la consola no se ven desde acá. Pueden ser otro
  proyecto pagado por la misma cuenta "Pago de Firebase" (la API no deja ver qué proyectos paga), la función de 1ª generación
  `aplicarClaimAlIngresar`, tráfico de red o redondeos. Se cierran en Facturación → Informes, agrupando por SKU.
- **No cobran**: las fotos (el bucket está en us-east1, que tiene gratis: 19 MB guardados y 0,28 GB descargados en octubre), las
  imágenes de las funciones (Artifact Registry vacío), y Secret Manager y Cloud Scheduler (sin usar).
- Los dos días que pasaron fueron de desarrollo y subidas: el 01/10 se levantó el sandbox 6 veces y se abrió la tienda real 4; el
  07/10 del Pacífico incluye la noche de las dos subidas de Stock (00:10 y 00:29 del 08/10 en Argentina). Es lo que corta A. Para medirlo de nuevo: `firestore.googleapis.com/document/read_count` por hora en Cloud Monitoring, sumado por día del
  Pacífico; los precios con la API del catálogo de facturación (Cloud Firestore es el servicio `EE2C-7FAC-5E08`); las funciones con
  `run.googleapis.com/container/billable_instance_time` y `request_count`.

### BC) "Missing or insufficient permissions" al vender: la sesión cerrada con el panel abierto · SUBIDO A PRODUCCIÓN el 05/11/2026

**Lo que pasó** (la clienta mandó la foto del error; Thiago: "solucionar esto urgente y además chequeá firebase"). Todo medido
de solo lectura en producción:
- Hasta las 11:31 se vendió normal (venta #796). Desde las **12:03** la base rechazó todo lo que escribía su panel: 2 a 6
  guardados por minuto rechazados (los intentos de la venta) y unos 250 rechazos de reglas por minuto, hasta las 12:21.
- **Firebase, sin cambios**: las reglas publicadas son las del repo (del 12/10); el registro de auditoría no tiene ningún
  cambio desde el 04/11; su cuenta (nat…) habilitada, en /admins y sin sesiones revocadas; la clave de la web y App Check igual.
  Tampoco fue la subida del 29/10: hasta las 11:31 se vendió normal.
- **La causa: se cerró su sesión a las 12:03.** Su sesión no venció (se había renovado a las 11:32 y vencía a las 12:32), y
  nadie más entró ese día. En el código la sesión solo se cierra a mano: "Salir" en el panel o "Cerrar sesión" en la tienda,
  que comparten la sesión (son el mismo sitio); o el navegador borra los datos del sitio. El panel volvía a la pantalla de
  ingreso, pero **la ventana de la venta está fuera del panel y quedaba encima**: siguió intentando registrar y la base
  rechazaba cada guardado, con el error en inglés. A las 12:21 volvió a entrar y desde ahí todo anduvo.
- **No se guardó nada a medias**: desde las 11:25 solo cambiaron los 3 productos de la #796 y el contador de ventas; la caja,
  clientes, pedidos y cupones sin cambios. Lo que se intentó vender entre las 12:03 y las 12:21 no quedó: hay que cargarlo de
  nuevo (se le avisó).

**El arreglo** (`admin.html`, `3fae4a7`; Thiago: "Dale, hacé el arreglo y probalo en el sandbox"):
- **La pantalla de ingreso tapa todo**: fija, arriba de las ventanas (200) y de los avisos de `admin-dialogo.js` (400 en
  adelante). Lo que estaba abierto sigue ahí: al volver a entrar, la venta a medio cargar se puede registrar.
- Si se cierra la sesión estando adentro y no fue con "Salir" en esa pestaña, dice **"Se cerró la sesión. Volvé a entrar con
  tu cuenta de Google: lo que estabas cargando sigue abierto."** Con "Salir" a propósito, sin cartel.
- Si con el panel abierto **entra otra cuenta que no es admin** (en la tienda), el panel se tapa con "Tu cuenta no tiene
  permisos" (antes quedaba abierto y nada se guardaba). Con la misma cuenta y un corte al comprobarla, no se tapa.
- **El error de permisos en castellano**: sin sesión, "No se pudo completar: se cerró tu sesión. Volvé a entrar con tu cuenta
  de Google."; con sesión, "…la base no lo permitió con esta sesión. Apretá F5 y volvé a entrar…". Reconoce el texto de
  producción y el del emulador ("PERMISSION_DENIED: …").
- Pruebas: `pruebas/t-sesion-cerrada.js` (24; 11 fallan con el panel de antes); suite 4727, 0 fallas.
- **Sandbox** (con la tienda en otra pestaña, como pasó): venta a medio cargar, "Cerrar sesión" en la tienda → el panel tapado
  con el cartel y la venta debajo sin poder tocarse; al volver a entrar, la venta seguía y se registró (#41, Pistacho x1,
  $6.400, stock 16 → 15; con el código final, #42, Pistacho Organico, $20.570: 5 ventas, $211.980, stock 98 → 97). "Salir"
  sin cartel; el error real con sesión y sin sesión, en castellano; un cliente que entra en la tienda tapa el panel, y "Salir
  de esta cuenta" deja la pantalla limpia (antes quedaba el cartel viejo).
- **Visto de paso, solo del sandbox**: al cerrar sesión en la tienda, la tienda vuelve a la raíz y en el sandbox la raíz lleva
  al panel (por A del 29/10). En producción la raíz es la tienda. Sin tocar.

**Subido el 05/11/2026** (Thiago: "Dale, subilo a producción y comprobá que esté todo OK"): push `e821b07..d8dd97f` (el arreglo y
sus docs). Solo el panel: sin reglas, funciones, tienda ni datos. Verificado: Vercel sirve los mismos archivos que el repo (10
revisados); la tienda y la pantalla de ingreso del panel cargan sin errores, sin iniciar sesión, con la pantalla de ingreso fija
en la capa 1000 y el código nuevo adentro. En las métricas, cero rechazos desde las 12:21, y la clienta ya había vendido la #797
(12:33) y la #798 (12:43), sin saltos en la numeración.

**Falta**: avisarle a la clienta que, si se le cierra la sesión, ahora el panel se lo dice y lo que estaba cargando no se pierde
(vuelve a entrar con su cuenta y lo termina), y que apriete F5 si tenía el panel abierto.

### BD) El tamaño de la letra del panel, en Configuración · SUBIDO A PRODUCCIÓN el 10/11/2026

**Lo pedido** (Thiago, 10/11): "el cliente está pidiendo cambiarle el tamaño a la fuente, que sea más grande". Un apartado en
Configuración, "cambiar tamaño de fuente del sistema", con 100% (como ahora), 125%, 150%, 200% y 250%; al cambiar, que se
reinicie la página por completo, por las dudas. Y ver qué se podía agregar para que quede bien.

**Lo hecho** (`admin-letra.js`, nuevo; el apartado va arriba de todo en Configuración):
- Las cinco opciones como botones. Cada una tiene un "Aa" del tamaño que va a tener, aunque la página ya esté agrandada, y la que
  está en uso queda marcada ("En uso"; la de 100 dice "Normal").
- Al tocar otra opción sale: "La letra de todo el panel va a quedar al 150%. Para cambiarla, el panel se vuelve a cargar, como
  cuando se aprieta F5.", con Cancelar / Cambiar. "Cambiar" guarda y recarga el panel, y la sesión sigue abierta.
- **Se guarda en esta computadora** (localStorage `brotesTamanioLetra`), no en la base:
  - depende de la pantalla de cada computadora;
  - no lee ni escribe Firestore (la única lectura es la recarga del panel, unas 2.150, una vez por cambio);
  - se aplica antes de dibujar, también en la pantalla de ingreso. Por eso `admin-letra.js` es el único módulo que va en el `<head>`.
- Si el navegador no deja guardar, avisa en rojo y no recarga. Si se borran los datos del sitio, vuelve a 100%.
- **Cómo agranda**: cambia el tamaño de letra de la página (el font-size de `<html>`). Casi todo el panel mide letras y márgenes en
  rem (1.035 tamaños de letra en rem contra 53 en px, y esos son de tickets e impresiones), así que crece sin tocar cada pantalla.
- **No se usa zoom.** Medido en el sandbox, en 1366 × 768, con zoom:
  - lo medido contra el alto de la pantalla (vh) también se multiplica, y la ventana de la venta quedaba más alta que la pantalla,
    cortada arriba, ya al 125% (48 px; al 150%, 134 px);
  - el menú de la izquierda quedaba más largo que la pantalla;
  - la campanita y el menú de Cajas anteriores se ubican con getBoundingClientRect y quedaban corridos.
- **Lo medido en px no crece solo con la letra, y se cortaban números**:
  - el "500" de stock bajo en Productos, ya al 125%;
  - al 150%, el monto de "Dividir el pago" ($42.193) y, en Cargar compra, el costo de la bolsa ($250.000) y los totales;
  - al 200%, los gramos de la venta ("1250" se veía "125").
- Con la letra agrandada (`html[data-letra]` en `<html>`) crecen igual, en rem:
  - el menú (13,75rem son los 220 px de siempre);
  - las ventanas y los avisos (max-width);
  - los 20 casilleros con ancho fijo en el CSS;
  - los casilleros y ventanas que tienen el ancho escrito en línea: 11 anchos de casillero y 21 max-width de ventanas y tarjetas, con
    `[style^="width:NNpx"]` o `[style*="max-width:NNNpx"]` y !important para ganarle al style.

  En rem dan la misma medida que antes al 100%; la prueba compara las 66 medidas. **Con 100% no hay `data-letra`, así que el panel
  queda exactamente como antes**: comprobado en el sandbox con el menú de 220 px a 57 px y la ventana de venta de 1120 × 691.
- **El menú se pega donde termina la barra de arriba**, que crece con la letra: 69 px al 100%, 100 al 150% y 132 al 200%. Antes
  quedaba pegado a 57 px y, al bajar la página, la barra le tapaba las primeras opciones. Se mide:
  - al aparecer el panel (MutationObserver sobre `#dashboard`, porque el ResizeObserver avisa recién cuando el navegador dibuja);
  - si la barra cambia de tamaño (ResizeObserver);
  - si cambia la ventana.
- **Lo que en pantallas chicas pasa a una columna** (Proveedores, la venta, las tarjetas del Centro de avisos, Ventas) se agranda
  solo en pantallas grandes, así que el menú del celular queda igual.
- **La venta pasa a una columna antes, en proporción a la letra**: igual que hoy con menos de 900 px de pantalla, pero con 900 × 1,25,
  × 1,5, × 2 y × 2,5 (1125, 1350, 1800 y 2250 px). Al 200% en una notebook de 1366, en dos columnas al nombre del producto le
  quedaban 68 px ("Yer…"); en una columna se lee entero, con el cliente y el pago arriba y los productos abajo.

**Pruebas**: `pruebas/t-letra.js` (64).
- `admin-letra.js`:
  - el tamaño al cargar, también con valores raros guardados o con el navegador que no deja leer;
  - las opciones y el "Aa";
  - Cancelar, Cambiar y volver a 100;
  - el navegador que no deja guardar, el doble clic y sin los diálogos del panel cargados;
  - el menú debajo de la barra.
- `admin.html`:
  - que `admin-letra.js` se carga en el `<head>`, antes que todo;
  - que al 100% no aplica nada (todas las reglas van bajo `html[data-letra]`);
  - que cada casillero o ventana con ancho fijo tiene su regla, con la misma medida al 100% (avisa si aparece uno nuevo sin regla);
  - que lo del celular queda igual.
- Se comprobó que la prueba falla con 8 roturas hechas a propósito.
- Suite 4792, 0 fallas; `npm run check` bien.

**Sandbox** (5180, 1366 × 768, con la cuenta de Thiago y los envíos apagados):
- De 100% a 150% con clics: Cancelar no cambia nada, y Cambiar recarga con la sesión abierta. El tamaño quedó guardado aunque se
  reinició el sandbox: abrió al 200%, también la pantalla de ingreso.
- En 125, 150, 200 y 250 se revisaron:
  - la venta (por unidad, por peso con 1250 g y con el pago dividido) y la mayorista;
  - Cargar compra (bolsa de 25 kg a $250.000, totales de 7 cifras) y la ficha con presentaciones;
  - la ventana de costos, Agregar stock, Abrir caja y 10 pantallas.

  **Ningún número cortado ni nada que se salga de costado, en ningún tamaño.** Lo único: al 250%, en Configuración, la palabra
  "Continuo" del tipo de rollo se corta un poco.
- **Venta real al 150%**, con estos números:
  - caja abierta con $5.000;
  - Harina De Almendra x1 ($23.040) + Maní 500 g ($6.745) = $29.785, pagado con Efectivo $20.000 + Transferencia $9.785;
  - la venta #41 aparece en la lista con esos montos;
  - la caja muestra en efectivo $20.000, tarjeta/transferencia $9.785 y "debería haber" $25.000;
  - el stock bajó de 22 a 21 (Harina) y de 2.270 a 1.770 g (Maní);
  - al volver a 100%, los mismos números.
- Tablet (768) al 150%: el menú del celular queda igual (250 px, escondido a la izquierda, pegado debajo de la barra) y la venta en
  una columna.
- En un monitor de 1920 × 1080, al 250%, la venta entra.
- Por la prueba quedaron, solo en el emulador, unos costos de prueba guardados: mi ayudante de cierre tocaba "Guardar costos". Se
  corrigió el ayudante y se reinició el sandbox con datos limpios.

**Segunda vuelta** (Thiago, 10/11, después de verlo en el sandbox): "sacá el de 250, es demasiado", un aviso al elegir el 200%
y el cartel de seguridad de "¿mantener esta configuración?" con cuenta regresiva.
- **Sin el 250%**: quedan 100, 125, 150 y 200. Si había 250 guardado, abre en 100. Se sacó también su regla de la venta en una columna.
- **El 200% avisa antes**, en amarillo y con el foco en "Cancelar", para que un Enter de paso no lo acepte. Reemplaza a la confirmación
  de siempre, así sale un solo aviso. Debajo de la opción dice "Muy grande".
  - Título: "El 200% es un tamaño muy grande".
  - Texto: "Con la letra al 200%, en una pantalla común (por ejemplo, la de una notebook) algunas partes del panel pueden no entrar y
    verse cortadas. Se recomienda usarlo solo con un monitor grande, de alta resolución. Si seguís, el panel se vuelve a cargar."
  - Botones: "Entiendo y continuar" y "Cancelar".
- **"¿Mantener el nuevo tamaño de letra?"** con cuenta regresiva: aparece después de recargar, recién cuando se ve el panel (si
  aparece antes, la pantalla de ingreso lo taparía y la cuenta correría sin que nadie la vea).
  - Texto: "Se cambió el tamaño de la letra al 150%. Apretá ACEPTAR para mantenerlo. Si no, en 15 segundos vuelve solo al tamaño
    anterior (100%)." El número va bajando cada segundo; en el último dice "1 segundo".
  - Botones: "Aceptar" (con el foco, así Enter lo deja) y "Volver al anterior".
  - "Aceptar": "Listo: la letra queda al 150%."
  - "Volver al anterior", Escape, un clic afuera o la cuenta en cero: vuelve al tamaño de antes, recarga y avisa "La letra volvió
    al tamaño anterior (100%)."
  - Volver a 100% también pregunta ("…al tamaño normal (100%)…").
- **Cómo se guarda**: al cambiar se guarda el tamaño nuevo y, aparte, el de antes (`brotesTamanioLetraPrueba`). Si eso no se puede
  guardar, no se cambia nada: sin el de antes no podría volver solo.
  - Si se cierra el navegador sin contestar, la próxima vez vuelve a preguntar.
  - Si en otra pestaña del panel ya se contestó, esta no revierte.
  - La cuenta se toma del reloj, así que no se atrasa aunque la pestaña quede atrás.
- Pruebas: `pruebas/t-letra.js`, 106. Cubren el aviso del 200% (textos, botones, foco, Cancelar), lo guardado aparte, la pregunta
  solo con el panel a la vista y una sola vez, la cuenta (15 → 14 → "1 segundo" → vuelve), Aceptar, Volver al anterior, la
  otra pestaña, sin encontrar el aviso, sin los avisos del panel y el aviso de que volvió. Se comprobó que fallan con 10 roturas
  hechas a propósito. Suite 4834, 0 fallas; `npm run check` bien.
- **Sandbox** (1366 × 768, con la cuenta de Thiago y los envíos apagados):
  - Cuatro opciones, con "Muy grande" debajo del 200%.
  - 100 → 150 → Cambiar: recargó y salió la pregunta con la cuenta.
  - La primera vez no contesté a tiempo: a los 15 segundos volvió solo a 100%, recargó y avisó "La letra volvió al tamaño
    anterior (100%).".
  - La segunda, Enter en "Aceptar" (con la cuenta en 11): quedó al 150% con "Listo: la letra queda al 150%.", y 17 segundos
    después seguía igual, sin recargar.
  - 200%: el aviso amarillo con el foco en Cancelar; "Cancelar" no cambió nada. "Entiendo y continuar" recargó al 200% y salió la
    pregunta; "Volver al anterior" lo dejó otra vez al 150%.
  - Vuelta a 100% con Aceptar: el panel quedó como antes (menú de 220 px a 57 px) y sin nada guardado.
  - Sin errores en la consola. Sandbox cerrado con los puertos verificados.

**Para tener en cuenta**: al 150% en una notebook se acortan con "…" algunos nombres largos, como el del cliente en la lista de
Ventas ("Consumidor …"). Los números siempre se ven completos. Para la clienta, lo más probable es 125% o 150%.

**Subido el 10/11/2026** (Thiago: "subilo a producción, comprobá que esté todo ok después de subirlo"), con el sandbox cerrado y
los puertos verificados antes.
- Push `d8dd97f..57e0c1b`, 6 commits: esto y su documentación, más los dos de documentación que esperaban.
- Solo el panel: sin reglas, funciones, tienda ni datos.
- Antes de subir: origin sin cambios nuevos, `npm run check` bien y suite 4834, 0 fallas.
- **Verificado**:
  - Vercel sirve exactamente lo mismo que el repo (10 archivos comparados por su huella, entre ellos `admin.html`, el nuevo
    `admin-letra.js` e `index.html`; `/admin` es `admin.html`).
  - La tienda carga con productos y sin errores.
  - La pantalla de ingreso del panel carga sin errores y sin iniciar sesión: `admin-letra.js` en el `<head>`, las 4 opciones
    armadas, letra al 100% (16 px) y los demás módulos cargados (todos los archivos con 200).
- Lo que la clienta tiene abierto sigue con el código anterior hasta que apriete F5. Con 100% el panel queda igual que antes.

**Falta**: avisarle a la clienta dónde está (Configuración, arriba de todo), que se elige en cada computadora, que después de
elegir un tamaño tiene 15 segundos para apretar Aceptar (si no, vuelve solo al de antes), y que apriete F5.

**Al subir** (solo el panel: sin reglas, funciones, tienda ni datos): avisarle a la clienta dónde está (Configuración, arriba de
todo), que se elige en cada computadora y que apriete F5.

### BE) La tienda: el logo de Brotes en los productos sin foto · HECHO el 16/11/2026, SIN SUBIR (`7f1c7bc`)

**Lo pedido** (la clienta, por Thiago): "poner en fondo de fotos de producto en la página el logo de Brotes", con el logo de
`img/logo-brotes.png`. Había dos dibujos: el rectángulo beige "Sin imagen" (sin foto cargada) y el brote gris de
`img/default-product.svg` (lo tienen guardado como foto muchos productos de producción, y era lo que se ponía si la foto no abría).

**Lo hecho**: `img/sin-foto-tienda.svg` (el fondo claro de siempre con el logo en el medio, embebido: un `<img>` con SVG no carga
archivos de afuera; 33 KB). `fotoTienda(url)` en `app.js` lo usa sin foto, con `default-product.svg` o si la foto no abre, en la
tarjeta, la ventana del producto y el carrito (el carrito no tenía nada si la foto no abría: quedaba rota). **El panel sigue con
`default-product.svg`.** Pruebas: `t-foto-tienda.js` (17); `t-escalas-tienda.js` suma `fotoTienda` a su tienda de mentira.
**Sandbox**: cuatro productos con foto de prueba (sin foto, el brote gris, una que no abre y una de verdad): los tres primeros con
el logo, el último con su foto, en las tres pantallas.

### BF) Colores del sistema: Normal, Alto contraste y Personalizar · HECHO el 16/11/2026, SIN SUBIR (`32542cb`, `fecc1cc`)

**Lo pedido** (la clienta): "opciones de contraste de colores, porque la escala de grises confunde". El panel es oscuro y casi
todo son grises parecidos (fondo, tarjetas y casilleros de #0f1117 a #252836; el texto secundario #8b8d97 da 5,5 a 1; los bordes
#2e3140 dan 1,3 a 1). Después Thiago: "algo un poco más personalizado".

**Lo hecho** (`admin-colores.js`, en el `<head>` después de `admin-letra.js`): en Configuración, debajo de la letra, "Colores del
sistema":
- Dos opciones rápidas: Normal y Alto contraste (con una muestra de cada una).
- Personalizar: Fondo (como siempre / más oscuro / negro), Bordes (finos / marcados / muy marcados, 2 px), Letra gris (como
  siempre / más clara / blanca), Color de lo elegido (verde / verde fuerte / azul / amarillo / naranja) y Renglón bajo el mouse
  (suave / bien marcado). Al lado, una muestra que usa las clases del panel; "Volver a como estaba" deja todo como al abrir el panel.
- Alto contraste = negro + marcados + blanca + verde fuerte + bien marcado.
- Cada ajuste que no está "como siempre" pone `data-col-<ajuste>` en `<html>` y `admin.html` cambia las variables de color
  (`--bg`, `--border`, `--text-dim`, `--accent`...). **Con todo como siempre no hay ninguno: el panel queda exactamente igual.**
- Se guarda en esta computadora (localStorage `brotesColores`, JSON); se cambia en el momento, sin recargar ni preguntar; otra
  pestaña se pone igual. Lo guardado por la primera versión (`"alto"`) se toma como Alto contraste.
- El verde de los botones es más oscuro en los colores fuertes para que la letra blanca se lea (más de 4 a 1); el de las letras,
  más claro (más de 7 a 1). El amarillo y el naranja se parecen a los avisos de "cuidado": si confunden, se sacan.

**Pruebas**: `t-colores.js` (50, con el contraste calculado de cada color); `check-admin.js` revisa también `admin-colores.js`.
**Sandbox**: cada opción con clics, midiendo los colores (con las transiciones apagadas: con el panel del navegador oculto no
avanzan); guardado al recargar; "Volver a como estaba"; Normal da exactamente los colores de siempre.

**Queda**: colores escritos a mano en algunas pantallas (etiquetas de colores, gráficos) no cambian. Un modo claro (fondo blanco)
no se hizo: hay cientos de colores pensados para fondo oscuro. **Al subir**: avisarle a la clienta dónde está y F5.

### BG) La tienda: el mínimo de compra es solo para el envío · HECHO el 16/11/2026, SIN SUBIR (`e6c1833`)

**Lo pedido** (la clienta): "habilitar la página con envío con un límite a 30 mil, pero retiro sin mínimo de compra". El costo del
envío y el envío gratis los configura ella (Configuración de pedidos del panel).

**Lo que había**: el mínimo (`minimoPedido`, $30.000) valía para todo: el botón Confirmar del carrito no dejaba seguir, ni para
retirar. El servidor no lo controla.

**Lo hecho** (`app.js`, `index.html`, `styles.css`; `npm run build`):
- `faltaParaEnvio(subtotal)`: cuánto falta para pedir con envío; 0 sin envíos o con mínimo 0. Sobre el subtotal antes del cupón,
  como medía el carrito.
- El carrito deja confirmar con cualquier monto; la barrita dice "Envío a domicilio desde $30.000: faltan $X. Retirando en el
  local no hay mínimo." y, al llegar, "Ya podés pedir con envío a domicilio". Sin envíos no aparece.
- Al confirmar el pedido, sin el mínimo "Envío a domicilio" queda apagado, se elige retiro y abajo dice "El envío a domicilio es
  para compras desde $30.000 (te faltan $X). Retirando en el local no hay mínimo." `confirmCheckout` frena un envío sin el mínimo.
- En el panel, el campo dice "Monto mínimo para envío" y explica que retirando no hay mínimo (solo el texto).
- **Al subir, aunque los envíos sigan apagados, el retiro queda sin mínimo** (hoy pide $30.000): es lo que pidió la clienta.

**Pruebas**: `t-envio-minimo.js` (27, con los números); `t-sin-envios.js` ahora usa un mínimo que su carrito alcanza. Suite 4929.
**Sandbox** (cliente de prueba en la tienda, la apertura de WhatsApp interceptada):
- Envíos apagados (como producción): Poroto Negro + Tostada Integral = $6.310, el carrito deja confirmar, pedido #00006 de retiro
  por $6.310; stock 43 → 42 y 74 → 73.
- Envíos prendidos ($2.000, mínimo $30.000, sin gratis): Pistacho + Lenteja = $25.400: la barrita "faltan $4.600", envío apagado
  (ni con clic ni forzado), forzar el envío al confirmar no guarda nada y avisa; pedido #00007 de retiro por $25.400. Harina de
  Almendra + Pistacho = $29.440 ("faltan $560") + Poroto Negro = $32.330 ("Ya podés…"): envío $32.330 + $2.000 = $34.330, retiro
  $32.330; pedido #00008 con envío, $2.000, total $34.330, con la dirección (el WhatsApp dice lo mismo). Stock bien.
- Panel: los tres pedidos con sus totales y tipo; #00008 a venta #41 (envío $2.000, total $34.330, stock sin descontar de nuevo);
  con la caja abierta en $5.000, #00007 a venta #42: caja con $25.400 en efectivo y "Debería haber" $30.400.

**Para prenderlo en producción**: `haceEnvios: true` en `config/pedidos` (la clienta desde Configuración de pedidos, o yo con OK),
y que ella revise el costo del envío ($2.000 cargado) y el envío gratis (apagado; desde $100.000). Recién después del push.

### BH) Etiqueta para bolsita con peso · HECHO el 17/11/2026, SIN SUBIR (`faeeeda`)

**Lo pedido** (el comercio, por Thiago): un código de barras para lo que se vende suelto, por ejemplo una bolsita de 100 g de
nuez. Thiago: un botón aparte del de "Etiquetas", con un nombre que se entienda; de cualquier peso; con el precio y la fecha.

**Lo medido antes en producción** (solo lectura, ~2.600 lecturas, archivos borrados después): los 1.585 renglones por peso de
las 957 ventas se cobraron precio del kilo x gramos (ninguno con precio propio); lo más vendido es 100 g (214), 200 g (159),
150 g, 500 g y 250 g, y la mitad son pesos no redondos. No hay bolsitas de granel cargadas aparte. 1.639 de 1.644 productos
tienen código interno de hasta 6 dígitos (los otros 5 no son números: tampoco tienen la etiqueta de siempre).

**Lo hecho**:
- Botón **"Etiqueta con peso"** al lado de "Etiquetas" (Productos), y la ventana **"Etiqueta para bolsita con peso"**: 1)
  producto (buscador; solo los de peso, sin depurados; un granel con bolsas va una vez, con el código de su bolsa más chica), 2)
  gramos (1 a 9.999, con 100 g, 250 g, 500 g y 1 kg), 3) cuántas etiquetas, formato (los de "Etiquetas" sin Personalizado; arranca
  con el último usado) y rollo continuo. Dice lo que va a salir ("Mani · 100 g · $1.349", el kilo, y que en la caja se cobra el
  precio del día) y muestra la etiqueta a tamaño real. No deja imprimir sin precio, con 0 g o con el código repetido.
- La etiqueta: nombre, "100 g · $1.349", "$13.490 el kilo · precio del 17/11/2026" (en las chicas "/kg" y el nombre en un renglón)
  y el código. El precio es el de mostrador si se vende sola, con la misma cuenta que la venta (`etiquetaPesoPrecio`: con bolsas,
  `cobroEscala`; si no, el kilo con su oferta redondeado y por los gramos).
- El código: EAN-13 `29` + código interno (6) + gramos (4) + verificador (`etiquetaPesoCodigoDe` / `etiquetaPesoDe`). La de siempre
  empieza con `20000` y no se pisan.
- Al escanearla (`admin-lector.js`, `_etiquetaConPeso`), antes de buscar el producto y solo si el código no es el codigoBarras de
  alguno: en la venta y en la mayorista entra con los gramos (`addVentaItem(id, gramos)` → `_agregarItemVenta` →
  `agregarGranelVenta` / `pedirCantidadPeso` con `opts.gramos`, que los usa sin abrir el diálogo; si el freno de stock frenara, abre
  el de siempre con los gramos puestos); parado en Ventas abre la venta; en Productos, la ficha; en otra pantalla pregunta; en una
  compra entra el producto (como la de siempre); con la ficha de un producto abierta avisa que no es un código de fábrica; un
  producto que ahora es por unidad avisa y no agrega; uno que no existe avisa sin abrir "asignar código". El aviso dice
  "Agregado: Garbanzo (500 g)".

**Pruebas**: `t-etiqueta-peso.js` (58: el código ida y vuelta con 9 pesos, el precio de la etiqueta contra lo que cobra la venta
con granel suelto, con oferta y con bolsas, la ventana de gramos de verdad, la etiqueta, los candidatos y los enganches);
`t-escalas.js`, `t-caja-viandas.js` y `t-aviso-escaneo.js` al día con el parámetro nuevo. Suite 4987, 0 fallas.

**Sandbox** (la pistola simulada tecla por tecla, con un grupo Garbanzo de 1 kg a $8.960 y 3 kg a $8.000 armado en el emulador):
- La ventana: Mani 100 g x 2 → "$1.349", vista previa, se imprimieron 2 etiquetas y **las barras dibujadas, leídas de vuelta, dicen
  2900000401006**. En los 8 formatos, con un nombre corto y uno largo, nada se sale y las barras miden lo mismo que la etiqueta de
  siempre (en la de 38 x 21 mm se achicaban a 7,8 mm con un nombre largo: arreglado, nombre en un renglón).
- Venta minorista con la caja abierta en $5.000: Mani 100 g ($1.349) y otra vez (200 g, $2.698), Garbanzo 500 g ($4.480, bolsa de
  1 kg) y 2.600 g más (3.100 g a la bolsa de 3 kg, $24.800), Almendra 250 g con 15% ($510; estaba oculta y preguntó "¿Venderlo
  igual?" como siempre). Total **$28.008**, sin ningún diálogo de gramos. Registrada: venta #41 con esos renglones; stock Mani
  2.270 → 2.070, Garbanzo 3 kg 9.000 → 5.900 (el de 1 kg igual), Almendra -500 → -750; la caja "Debería haber $33.008".
- Mayorista: Mani 100 g al mayorista, $9.230 el kilo = $923. Parado en Ventas: abre la venta con Chía 250 g ($5.398). Desde Stock:
  "Etiqueta escaneada: Garbanzo · 500 g" → "Cargarla en una venta". La etiqueta de siempre sigue preguntando los gramos.

**Para tener en cuenta (plata)**:
- Se cobra el precio del kilo **del día en que se vende**; la etiqueta queda con el del día en que se imprimió (por eso la fecha).
- En la mayorista se cobra el mayorista, aunque la etiqueta diga el de mostrador.
- Varias bolsitas del mismo producto se suman en un renglón: con bolsas de granel, juntas pueden pasar a la bolsa más grande y
  salir más baratas que la suma de las etiquetas (la regla de siempre); en un granel suelto puede haber $1 de redondeo.

**Falta**: probarlo con la impresora y la pistola del local. **Al subir** (solo panel): avisarle a la clienta dónde está y F5.

### BI) La lista de precios en PDF, con filtros · HECHO el 18/11/2026, SIN SUBIR (`7657f96`)

**Lo pedido** (la clienta, por audio del 18/11): "quiero exportar una lista de productos que vendemos, en este caso las tartas";
elegía en Productos la categoría "Viandas y comidas listas", "viandas" en la subcategoría y "Visibles y ocultos", y le salía la
lista completa. Thiago: ver si nos faltó a nosotros o lo hacían mal.

**Lo encontrado** (solo lectura de producción): en el Historial, a las 15:03 "Exportacion PDF MAYORISTA: 19 productos" y a las
15:05 y 15:07 "Exportacion PDF catalogo: 697 productos" (todos los visibles). **Nos faltaba a nosotros**: `exportCatalogoPDF` y
`exportMayoristaPDF` armaban el PDF con todo lo visible, sin ningún filtro; los de la tabla de Productos solo cambian lo que se
ve. Además, en producción "Viandas y comidas listas" tiene 87 productos (60 visibles) y ninguno con subcategoría (ni hay una
creada en `_categorias`): las 10 tartas son visibles y están ahí, sin subcategoría.

**Lo hecho** (`admin-lista-precios.js`, nuevo; usa `reporteCostosFiltrar` y la cara del reporte de costos):
- "Exportar PDF" y "Exportar PDF M" (desde `openMayoristaPdfModal`) abren "Lista de precios para clientes" / "Lista de precios
  mayorista": categoría, subcategoría (con una categoría elegida), proveedor y nombre (sin tildes ni mayúsculas, palabra por
  palabra). Arranca con los filtros de la tabla de Productos. Muestra lo que va a salir (los primeros 100 por nombre, con el
  precio del PDF: al público con la oferta y la caja cerrada al mayorista; en la mayorista solo los que dejan ganancia) y el total.
  Con cero, no deja bajar. Van los visibles con precio, como siempre.
- `exportCatalogoPDF(priceMap, mayorista, filtro)` y `exportMayoristaPDF(filtro)`: `filtro = { ids, titulo }`; el PDF se arma igual
  que antes, con solo esos productos, y debajo de la barra dice "Productos: Viandas y comidas listas · "tarta"". El aviso y el
  Historial dicen el filtro. Sin filtros, `filtro` es null y sale la lista de siempre.
- Para las tartas: categoría "Viandas y comidas listas" + "tarta" en el nombre (sin la categoría entra también "Tapa De Tarta Dimax",
  de Panificados sin TACC).

**Pruebas**: `t-lista-precios.js` (29: el precio, los filtros con los datos como en producción, el PDF de verdad con y sin filtro, al
público y mayorista, y los botones). Suite 5017, 0 fallas.
**Sandbox** (con tartas cargadas en el emulador como en producción): en Productos, categoría Viandas y "Visibles y ocultos" en la
tabla → "Exportar PDF" abrió la ventana con la categoría puesta (5 productos, sin la tarta oculta, la de oferta a $5.400); con
"tarta" → 4; el PDF (leído por dentro) trae solo esas 4 con sus precios y "Productos: Viandas y comidas listas · "tarta"". Sin
filtros: 99 en la ventana y 99 en el PDF, sin el renglón. Cancelar no baja nada; sin resultados el botón queda apagado. Mayorista con
"Semillas": 9 en la ventana y los mismos 9 en el PDF.

**Al subir** (solo panel): avisarle a la clienta (+F5).

---

### BJ) El precio en la ficha se puede escribir (mostrador y mayorista) · HECHO y SUBIDO el 19/11/2026 (`e3c9127`)

**Lo pedido** (la clienta, 19/11): poder escribir en la casilla "Precio" de la ficha, que estaba bloqueada (salía siempre de costo +
%). Thiago: que el % se recalcule solo, y que los dos problemas de abajo avisen con un cartelito al guardar. Solo el de mostrador.

**Lo encontrado** (solo lectura de producción, 1.637 productos sin depurar): `saveProduct` guardaba siempre `round(costo × (1 + %))`
y la ficha al abrir mostraba esa cuenta, no el precio guardado. Entonces:
- **90 productos sin costo y con precio**: guardar su ficha les dejaba el precio en **$0** (avisaba "sin ganancia" y se podía aceptar).
  Es la causa probable de la leche de coco del 18/11 (hoy ya corregida por ella: costo $21.100, 65 %, $34.815).
- **235 con el precio redondeado** (herramienta Redondear, hasta $98 de diferencia; la mitad, $1): guardar su ficha lo volvía a costo
  + % (Granola Keto, de $25.300 a $25.202).
- 1.311 tienen precio = costo + %. Ninguno con % de más de un decimal ni con precio debajo del costo.

**Lo hecho** (`admin-precio-ficha.js`, nuevo):
- La casilla "Precio" se escribe (`precioEscritoFicha`): con costo, el % se recalcula con los decimales justos para dar ese precio
  (`pctParaPrecio`: 75,68 % para $25.300 con costo $14.401) y queda guardado así; todo sigue conectado (compras, importar costos,
  Costo % recalculan con ese %). Sin costo, se guarda el precio escrito y el % no cambia.
- `_precioFijo` = el precio que no sale de costo + % (el guardado, si no es costo + %; o el escrito), con el costo y el % con los que
  vale: si cualquiera cambia (lo cambie quien lo cambie: la ficha, la bolsa de admin-escalas, la tabla de tamaños), se suelta y el
  precio vuelve a costo + %. `calcPrecioModal` y `saveProduct` usan la misma cuenta (`precioFichaBase` / `precioFichaFinal`). La
  descripción, el descuento, el mayorista no lo tocan.
- Una nota debajo de la casilla dice de dónde sale ("Precio redondeado o escrito a mano. Con costo + 75% daría $25.202", "Sin costo
  cargado: se guarda este precio tal cual", "El % de ganancia se ajustó a 75,68% para este precio").
- **Al guardar** (`avisoPrecioFicha`, antes de `avisoGuardarSinGanancia`): si el precio no es costo + % y no se tocó, pregunta "¿Qué
  precio dejamos?" con "Dejar $25.300" (el principal) y "Usar $25.202 (costo + %)"; cerrarlo no guarda. Sin costo y con precio:
  "no tiene costo cargado. Se guarda con el precio que tiene" con "Guardar igual" / "Volver" (al costo). Debajo del costo lo sigue
  avisando "Se vende sin ganancia", ahora con el precio de verdad y "(por debajo del costo)" con un % negativo.
- El mayorista no cambia: sigue saliendo del costo y su % (`pPrecioMay` sigue bloqueado).

**Ojo**: un precio escrito, como $25.300, deja de ser redondo la próxima vez que cambie el costo (pasaba igual con los redondeados).
Al escribir el precio cambia el %, así que aparece el botón de siempre "Subir mayorista a X%" (no se aplica solo).


**Pruebas**: `t-precio-ficha.js` (49: el % justo con 5.000 casos al azar, el redondeado, el sin costo, el normal, escribir, el
cartelito con sus botones, por peso, y en admin.html), `t-costos-viejos.js` actualizado (2). Suite 5067, 0 fallas.
**Sandbox** (Avellana redondeada a $25.300 con costo $14.401 y 75 %; Harina de Almendra sin costo a $32.000; Maní por peso a $13.500
el kilo): Guardar en Avellana → "¿Qué precio dejamos?" → Dejar = $25.300 guardado; Usar = $25.202. Escribir $25.300 → % 75,68 y se
guarda sin preguntar. Harina → "no tiene costo" → Guardar igual = $32.000 (antes $0). Maní → el cartelito con "el kilo" → $13.500.
Chía por peso escrita a $22.000 el kilo → 73,23 %. Pistacho a $3.000 (costo $3.200) → "Se vende sin ganancia ... (por debajo del
costo)" → Volver no guarda. Compra con costos nuevos: Avellana $16.000 → $28.109 (75,68 %), Chía $13.000 → $22.520, Harina sin % queda
$32.000. Venta: Avellana $28.109 + Chía 250 g $5.630 + Maní 500 g $6.750 + Harina $32.000 = $72.489, guardada igual y con el stock
descontado. La tienda muestra los mismos precios; la tabla de Productos, 75.68% y $28.109. Sin errores de consola.

**El mayorista, igual** (pedido de Thiago el mismo 19/11, después de contarle lo de abajo): "hacé lo mismo que el mostrador".
Guardar la ficha recalculaba el mayorista con costo + % mayorista redondeado a $50, y en producción eso cambiaba 458: 242 solo por el
redondeo (menos de $50; son de antes de la regla del 01/10, como Damasco x 2,5 Kg $11.729 → $11.750), 144 con % mayorista en 0 y un
mayorista cargado (igual al costo; quedaban sin mayorista y se cobraba el de mostrador), 45 subían $50 o más y 27 bajaban (Anís
estrellado x 10 Kg, de $35.666 a $29.950). Ahora:
- La casilla "Precio" del mayorista se escribe (`mayoristaEscritoFicha`): con costo, el % mayorista se ajusta (`pctParaPrecio`; $20.000
  con costo $14.900 → 34,23 %); un 0 escrito deja el % en 0 (sin mayorista). Un mayorista escrito que no es múltiplo de $50 se guarda tal
  cual; cuando cambie el costo, vuelve a la cuenta redondeada.
- `_mayFijo` como `_precioFijo`, con el costo y el % mayorista: `mayoristaFichaBase` / `mayoristaFichaFinal` en `calcPrecioModal`,
  `saveProduct` y la primera fila de la tabla de tamaños. `precioFichaAlAbrir` toma el % mayorista del producto (openModal lo pone en
  la ficha después).
- Nota debajo ("Mayorista escrito a mano o de antes. Con costo + 30%, redondeado a $50, daría $14.300", "Sin % mayorista: con la cuenta
  no tendría precio mayorista", "Sin precio mayorista ... daría $13.000", "El % mayorista se ajustó a ...", y "Ojo: casi no deja ganancia").
- Al guardar (`avisoPrecioFicha`, después del de mostrador): si el mayorista no es la cuenta y no se tocó, "¿Qué precio mayorista
  dejamos?" con "Dejar $X" y "Usar $Y (costo + %)"; con % en 0, "Sacarle el mayorista (se cobra $mostrador)" y el "Ojo" si es igual al
  costo; sin mayorista con %, "Dejarlo sin mayorista" / "Usar $Y". Un mayorista escrito sin ganancia pregunta "El mayorista no deja
  ganancia" (arranca en Volver; vuelve al mayorista). Sin costo, el cartelito de siempre dice también el mayorista. Cerrar sin elegir no
  guarda. El Historial anota "mayorista: $A -> $B".
- El aviso "Se vende sin ganancia" con un precio escrito por debajo del costo dice "subile el precio" (no "cargale el % de ganancia").

**Pruebas del mayorista**: `t-precio-ficha.js` pasa a 93 (Damasco, Anís, Galleta con % 0, sin mayorista con %, normal, escribir $1.500
/ $1.234 / igual al costo / 0, los dos cartelitos seguidos, sin costo, por peso, admin.html). Suite 5111, 0 fallas.
**Sandbox del mayorista** (casos armados en el emulador): Castaña ($19.900 redondeado y mayorista $14.321) → dos cartelitos; Dejar el
de mostrador y Usar el mayorista → $19.900 y $14.300. Manzanilla (% 0, mayorista $8.300 = costo) → "Sacarle el mayorista (se cobra
$14.110)" → 0. Galleta de arroz (sin mayorista, 30 %) → Usar → $13.000. Harina Integral sin costo → "Se guarda con el precio que tiene:
$18.000 (mayorista $13.650)" → los dos tal cual (antes, $0 y $0). Nuez: escrito $15.000 (costo $14.900) → "El mayorista no deja
ganancia" → Volver no guarda; $20.000 → 34,23 % sin preguntar. Barrita ($22.000, la cuenta $18.100) → Dejar. Harina de garbanzo por
peso ($8.561 el kilo) → Usar → $8.600. Aceite de oliva, caja cerrada ($21.000) → Dejar → en la venta de mostrador y en la tienda se
cobra $21.000. Venta mayorista con los 7: $14.300 + $22.000 + 500 g $4.300 + $13.000 + Manzanilla al de mostrador $14.110 (avisó "Falta
el precio mayorista") + $20.000 + $21.000 = $108.710, guardada igual. Lista mayorista: Manzanilla afuera, los demás con su precio.
Compra: Nuez $15.000 → mayorista $20.150 (34,23 %), Barrita $14.000 → $18.200 (avisa "ojo, baja aunque el costo subió"), Galleta
$11.000 → $14.300. La tabla de tamaños sigue al mayorista escrito. Sin errores de consola.
(Visto de paso: un producto con stock negativo no se puede guardar desde la ficha, el navegador pide stock ≥ 0. Es de antes.)

**Al subir** (solo panel): avisarle a la clienta (+F5).

---

### BK) Depuración de productos: filtros por nombre, categoría, subcategoría y proveedor · HECHO y SUBIDO el 25/11/2026 (`1795e84`)

**Lo pedido** (Thiago, 25/11): poder buscar en el depurador por nombre, categoría, subcategoría, proveedor.

**Lo hecho** (`admin-depuracion.js`, `admin.html`):
- Una barra de filtros arriba (`#depFiltros`, fuera de `depContenido` para que escribir no la redibuje ni pierda el foco), con la
  receta de los filtros del reporte de costos y la lista de precios (`rc-filtros`, opción A): "Nombre o código", Categoría,
  Subcategoría (solo con categoría) y Proveedor. Nombre sin tildes ni mayúsculas, palabra por palabra, en el nombre, el nombre
  mostrado y el código (`depFiltrar`, `depNorm`).
- Vale para las dos tablas (Candidatos y Productos depurados) y **solo cambia lo que se ve**: quién es candidato no cambia, y las
  tarjetas de arriba siguen con los totales. Con un filtro puesto sale "Con los filtros se ven 2 de 12 candidatos y 0 de 1
  depurados" con "Quitar filtros"; sin coincidencias, "Ningún candidato (o depurado) coincide con los filtros".
- **Se depura o se restaura solo lo que se ve**: "Elegir todos" elige lo filtrado (`_depVista`), y al cambiar un filtro se sueltan
  los elegidos que quedan escondidos (como ya pasaba con lo que salía de la tabla). Los filtros siguen puestos después de Depurar,
  Restaurar o Recalcular. Los excluidos (su ventana) no se filtran.

**Pruebas**: `t-depuracion.js` pasa a 148 (el filtro con tildes, palabras, nombre mostrado, código, categoría, subcategoría sin
categoría, proveedor; y la pantalla de verdad con un DOM mínimo: la barra fuera del contenido, "Elegir todos" con y sin filtro, la
selección que se suelta, los mensajes y Quitar filtros). Suite 5140, 0 fallas; `npm run check` bien.

**Sandbox** (12 candidatos armados en el emulador: sin ventas, stock 0, alta en enero): "aceite" tecleado → 3 (Almendras, Girasol,
Oliva) sin perder el foco; "castana" → Castaña De Caju; Semillas → 2, con Lino → Nuez; volver a Todas apaga la subcategoría;
YOGUURT → Mijo Tostado y Tilo, "Elegir todos (2)" → "Vas a depurar 2 productos" → en la base solo esos 2 depurados (más Semilla De
Lino, que ya venía del sandbox), candidatos 12 → 10 y el filtro sigue; con YOGUURT en depurados, Elegir todos → "Restaurar 2" → vuelven
solo esos 2 (Lino sigue depurado) y Tilo vuelve a Productos; 12 elegidos sin filtro y después "aceite" → quedan 3, "Depurar (3)".
Celular (375 px) sin scroll de costado. Sin errores de consola (solo el 404 de siempre de `config/siteContent` del emulador).
(El Aceite De Coco no salía como candidato por tener un pedido abierto: la regla de siempre.)

**Al subir** (solo panel): avisarle a la clienta (+F5).

---

### BL) Ocultar un producto con bolsas o presentaciones: todas juntas o cada una por separado · HECHO y SUBIDO el 27/11/2026 (`041cb47`)

**Lo pedido** (la clienta, 27/11, con foto de Almendra Carmel): "Podemos ocultar el producto pero no nos deja ocultar cada una de las
bolsas (2, 5 y 10 kg): solo se oculta la primera de 1 kg y eso aparece en la web". Thiago: hacer las dos (ocultar todas y una por una),
"con la opción clara que diga ocultar todas o que puedan por separado".

**Lo encontrado** (solo lectura de producción): el ojito de la fila (`toggleOculto`) ocultaba solo el principal; el panel de bolsas tenía
solo el lápiz y la ficha no tiene "oculto", así que las otras no se podían ocultar. Con el principal oculto, la tienda muestra cada bolsa
como un producto suelto (`aplicarFiltros`: una variante cuyo principal no está en la tienda sale sola), a su precio por kilo para
cualquier cantidad, sin precio por cantidad (500 g de Almendra Carmel a $42.900 el kilo, el de la bolsa de 10 kg, en vez de $44.204; casi
todas con stock 0). Era así a propósito desde el 25/09 (avisaba "se venden cada una por separado" y sugería borrarlo). En producción:
**13 productos con el principal oculto y 28 bolsas sueltas en la tienda** (Almendra Carmel, Mix Tropical, Mix Tropical Super Económico,
Castaña Cajú Partida P3, Almendra Marinada Mediana, Garrapiñada de Almendra, Harina de Almendra con Piel Certificada, Harina de Almendra
sin Piel, Nuez Pecan Mariposa, Almendra Guara Chica, Harina de Maní, Nuez Blanca Light Mariposa, Nuez Dorada Cuartos). Y 1 al revés
(AJI MOLIDO EXTRA x 1 Kg visible con 250 gr y 500 gr ocultas: está bien así).

**Lo hecho** (`admin-variantes.js`, sin tocar la tienda):
- El ojito de la fila de un producto con bolsas o presentaciones pregunta antes: "Ocultar Almendra Carmel — tiene 4 bolsas: 1 kg, 2 kg,
  5 kg y 10 kg. Las que ocultes no aparecen en la tienda ni en el buscador de ventas", con **"Ocultar todas"** (primero), **"Elegir
  cuáles"** (abre el panel de bolsas, con un cartelito "Tocá el ojito de cada bolsa") y "Cancelar". Al mostrar, "Mostrar todas" /
  "Elegir cuáles". Con el principal oculto y las otras a la vista (los 13 de hoy), el ojito lo muestra sin preguntar, como antes.
- **Un ojito por tamaño** en el panel de bolsas, al lado del lápiz (`varOcultarUna`), igual al de la fila (tachado y rojo si está
  oculta). Ocultar una que no es la principal: sola, sin preguntar. Ocultar **la principal** con otras a la vista avisa que esas salen
  sueltas en la tienda, sin precio por cantidad: "Ocultar todas" (primero) / "Ocultar solo la de 1 kg" / "Cancelar". Mostrar una con la
  principal oculta avisa igual: "Mostrar también la de 1 kg" / "Mostrar solo la de 2 kg" / "Cancelar".
- Todo en una sola tanda (`_varOcultarVarios`, solo el campo `oculto` de los que cambian), con el Historial ("Ocultado del catalogo:
  Almendra Carmel, Almendra Carmel x 2 kg, ...").
- Lo que se resigna: ocultar solo la principal sigue dejando las otras sueltas en la tienda (ahora avisado). Que la siguiente pase a ser
  la principal en la tienda sería cambiar la tienda; no se hizo.

**Pruebas**: `t-variantes.js` (el aviso viejo del 25/09 se reemplazó): 25 nuevas (sin bolsas no pregunta; el cartel con sus 3 botones;
cerrarlo no oculta; Ocultar todas con la ya oculta y la depurada; Elegir cuáles abre el panel; Mostrar todas; el caso de hoy no pregunta;
el ojito de cada bolsa con los avisos de la principal; el panel con 4 ojitos y la columna). Suite 5163, 0 fallas; `npm run check` bien.

**Sandbox** (copia de Almendra Carmel: 1/2/5/10 kg, $44.204 / $43.775 / $43.329 / $42.900 el kilo, 30 kg cada una, la de 1 kg oculta como en
producción): la tienda mostraba 3 tarjetas sueltas. Ojito de la fila: la muestra sin preguntar; otra vez: "Ocultar Almendra Carmel",
Ocultar todas: en la base las 4 ocultas (precios y stock igual), la tienda sin ninguna, la venta "4 ocultos coinciden", Historial bien.
Solo ocultos, ojito: "tiene las 4 bolsas ocultas", Elegir cuáles: panel con 4 ojitos rojos; muestro 1, 2 y 5 kg con su ojito (la de 10
queda oculta). Números con la de 10 kg oculta: tienda una tarjeta "2 kg o más: $43.775 · 5 kg o más: $43.329", "hay 90 kg"; 12 kg da
$519.948 (12 × 43.329, de la de 5 kg; con la de 10 kg habría sido $514.800), 3 kg $131.325, 500 g $22.102. Venta de mostrador de 12 kg:
"Precio de la bolsa de 5 kg", $519.948, costo $315.120; guardada así y el stock de la de 5 kg de 30 a 18 kg (las otras igual). Ojito de la
de 1 kg: el aviso nombra solo las de 2 y 5 kg; Cancelar no cambia nada. Sin errores de consola (solo el 404 de siempre de siteContent).
Los dos botones del panel van uno al lado del otro (`.var-tabla-acc`, 84 px).

**Al subir** (solo panel): avisarle a la clienta (+F5). Los 13 de hoy: ella toca el ojito dos veces en cada uno (lo muestra y lo vuelve a
ocultar con "Ocultar todas"), o yo marco ocultas las 28 bolsas en producción, solo con OK de Thiago.

---

### BN) La tienda: categorías al costado, Novedades y Promociones, el mapa, la letra y la paleta · HECHO el 09/12/2026, SUBIDO el 11/12 (`7cae244`)

**Lo pedido** (Thiago, 09/12, con captura de la tienda): letra más grande en todo salvo el título del inicio; las categorías en una
columna a la izquierda y las tarjetas más grandes; cambiar el gris de textos y títulos por una paleta más elegante; dos filtros
nuevos, NOVEDADES y PROMOCIONES; sacar Opiniones (no tiene ninguna); un mapa con el pin en la dietética.

**Decisiones de Thiago** (preguntadas antes): paleta "Bosque y oro" (de tres propuestas); Novedades y Promociones **automáticas**;
dirección Manuel de Falla **6924** ("parece que el número es 6924"); letra a **17 px**; la paleta también en las otras 3 páginas de
la tienda (Políticas, Distribuidores y Reseña), porque `check-admin.js` exige los mismos 4 colores de marca en todas.

**Lo hecho** (`index.html`, `app.js`, `styles.css`, `toolbar.css`, `config-negocio.js`; sin panel, reglas, funciones ni datos):
- **Categorías al costado** (desde 992 px): `.products-layout` con `aside.products-sidebar` (fija al bajar, con su scroll) y
  `.products-main` (buscador, grilla, páginas). Arriba Todos, Populares, Novedades y Promociones; abajo "Categorías" y cada una, con
  sus subcategorías abiertas debajo. Productos 3 por fila desde 1200 px y 2 entre 992 y 1199 (foto de 250 y 230 px; antes 200),
  sección de hasta 1480 px. **12 por página** (antes 10, para llenar las filas). Tocar una categoría estando abajo sube al
  principio de los productos (`_subirAlCatalogo`, solo en la compu). En tablet y celular queda como estaba: buscador, botones
  (en el celular, en una fila que se desliza) y productos de a 2.
- **Novedades**: `creadoEn` en los últimos 30 días (`NOVEDADES_DIAS`, `esNovedad`); un principal con una bolsa nueva también
  sale. Ordenada como el resto (la tienda arranca en A-Z). **Promociones**: con % de oferta (`descuento > 0`); reemplaza a
  "Ofertas", que solo aparecía si había alguno. Las dos siempre a la vista; vacías: "Por ahora no hay promociones/novedades.
  ¡Volvé pronto!". En producción hoy (lectura del 09/12): **52 novedades y 0 promociones** (ningún visible con % de oferta).
- **Opiniones afuera** (sección y menú). Sin la lista, `loadReviews` no lee nada: hasta 50 lecturas menos por visita. El resto
  de las reseñas (panel, resena.html, el QR) no se tocó.
- **"Encontranos acá"** donde estaba Opiniones: dirección (`mapaDireccion`), horario, WhatsApp y "Cómo llegar"
  (`mapaComoLlegar`, Google Maps con el recorrido), y el mapa (`https://www.google.com/maps?q=...&output=embed`, sin clave, carga
  lazy; la CSP ya permitía `*.google.com`). Google ubica "Manuel de Falla 6924, X5021 Córdoba". En el menú, "Ubicación".
  **El resto del sitio sigue sin número** (footer, dirección de retiro del checkout, políticas, ticket): `direccion` y
  `direccionCompleta` de `config-negocio.js` no se tocaron.
- **Letra a 17 px**: `html { font-size: 106.25% }` y todo lo que está en rem crece igual; el título del inicio dividido por 1,0625
  (mide lo mismo). Distribuidores no carga styles.css y no cambia de letra.
- **Paleta "Bosque y oro"**: negro #1c2117 (antes #161616), verde #2f3d26 (#3d402f), mostaza #b08a4e (#a79066), crudo #ebe3d1
  (#dfe0d2); fondo #f7f4ec, bordes #ddd3bd, texto secundario #4f5a43 (antes el gris #5e5f5a; 6,64 sobre el fondo), apagado
  #868b75 (3,20). Los grises sueltos (#555, #333, #e0e0e0, #eee, #f3f3ee, los del hero) pasan a los de la paleta; en app.js los
  colores viejos escritos a mano pasan a variables. Políticas, Distribuidores y Reseña: solo sus 4 colores de marca.
  `check-admin.js` (MARCA) con los 4 nuevos.
- **Segunda vuelta (Thiago, 09/12)**: "un toque más claro" en los verde bosque, porque para la clienta se veían grises: verde
  #2f3d26 → **#3a5230** (botones Agregar, filtro elegido, precios; blanco encima 8,64) y el oscuro #1f2a18 → **#2b3d23** ("Ver
  Productos", título del inicio, footer; 11,70); hovers #47633b y #22311b, verde claro #a8b998. También en las otras 3 páginas y
  en check-admin.

**Pruebas**: `t-tienda-novedades.js` (41: el filtro con bolsas, sueltas, 29,9 y 30,1 días, sin fecha, búsqueda; Promociones; los
botones y su orden; los mensajes; la página, el mapa y la CSP; la letra; la paleta en las 4 páginas). Suite 5204, 0 fallas; check bien.

**Sandbox** (1454 × 900, celular 375): la columna con Todos/Populares/Novedades/Promociones y las 10 categorías; 3 por fila de 354
px (antes 4 de ~300). Novedades: Boldo Orgánico (alta hace 3 días). Producto cargado desde el panel ("Mix Navideno Prueba", costo
$5.000, 60 %, 10 % de oferta → $8.000): sale en Novedades y en Promociones a $7.200 con la cinta -10%. Promociones: los 8 con oferta
y sus precios ($12.000 → $10.200, $6.630 → $5.636, $5.130 → $4.361, $11.340 → $9.639, $10.200 → $8.670 el kilo, $16.530 →
$14.051 el kilo, $16.830 → $14.306). Carrito 2 × $7.200 = $14.400; pedido #6 de retiro guardado con total $14.400, envío $0, 2 ×
$7.200 (original $8.000, 10 %), y el stock de 20 a 18. Frutos secos → Todo/Almendras/Mixes/Nueces debajo; Semillas desde abajo sube
a los productos. Celular: buscador, botones y 2 por fila, sin scroll de costado. El mapa con el pin en Manuel de Falla 6924. Sin
errores de consola (solo el 404 de siempre de `config/siteContent`); ninguna lectura de `resenas`.

**Al subir** (tienda): `npm run build` ya hecho; avisarle a la clienta (+F5). Si se confirma el 6924, ofrecer ponerlo en el resto
del sitio (footer, retiro, ticket).

---

### BO) Presupuesto en PDF, en Productos · HECHO y SUBIDO el 11/12/2026 (`19c3be2`, `4e7439a`, `8de73d1`)

**Lo pedido** (Thiago, 11/12): poder hacer un presupuesto de varios productos. Eligió la versión simple: un PDF, sin guardar nada (la completa,
con presupuestos guardados que se pasan a venta, necesita una colección con sus reglas; queda para si la usan). Se hizo primero como un
botón en las dos ventas; le gustó y pidió **sacarlo de ventas y ponerlo en Productos**.

**Lo hecho** (`admin-presupuesto.js`; el botón, la ventana y unos estilos en `admin.html`; `check-admin.js`). Las ventas, sin cambios:
- Botón **"Presupuesto"** en Productos, al lado de "Exportar PDF M". La ventana: **Precios** (de mostrador o mayoristas), **Agregar producto**
  (sin tildes, palabra por palabra, por nombre público o interno, tamaño, código o código de barras; visibles; primero el que se llama tal
  cual; Enter agrega si no hay duda), la lista con cantidades, y Para, Válido por (1, 3, 7, 15 o 30 días), Descuento (%) y Aclaración.
- Por unidad entra 1. Por peso entra **sin cantidad** y va derecho a los gramos; sin cantidad no deja bajar y dice cuál falta.
- **No registra nada**: ni venta, ni stock, ni caja, ni Historial. Lo cargado queda en memoria: cerrado sin bajarlo, al volver sigue ahí;
  después de bajarlo, el próximo arranca vacío. "Empezar de nuevo" saca todo.
- **Cobra lo mismo que la venta** (`presupuestoItem`): la oferta en mostrador, la caja cerrada al mayorista, la mayorista sin ofertas, el
  granel con bolsas al precio de la que toca por los gramos (`escalaPara`). El precio sale de la ficha cada vez. La prueba lo compara
  contra `addVentaItem`, `addVentaMayItem`, `aplicarGranelVenta`, `calcularTotalesVenta` y `calcVentaMayTotales`. Una diferencia
  posible de $1: si al vender el granel sale de dos bolsas, la venta redondea cada una por separado (ver §M).
- **El PDF**: logo, fecha, hasta cuándo vale, los datos del negocio (los de Factura, `facturaConfig`, salvo el teléfono, que es el de la
  tienda: `config/siteContent`; si no se puede leer, va sin teléfono), nombre público (en la mayorista el
  interno, como en las listas de precios) con su tamaño, la oferta ("15% de descuento (antes $5.130)"), el descuento, el total y "No válido
  como factura". Nunca el costo.
- **Avisos en la ventana, que no salen en el PDF**: algo en $0, sin precio mayorista (va al de mostrador), una vianda en la mayorista, o sin
  ganancia con el descuento.
- La pistola no agrega con esta ventana abierta: avisa que hay que cerrarla (como con cualquier otra ventana). No se tocó.

**Pruebas**: `t-presupuesto.js` (57). Suite 5262, 0 fallas; check bien.

**Sandbox**, con teclado y clics: Nuez × 2 $50.660 + Harina de Arroz con 15% $4.361 + Chía 350 g $7.557 + Yerba 3,5 kg $15.680 + Alfajor x12 caja
cerrada $10.400 = $88.658 − 5% ($4.433) = **$84.225**, igual que la venta #41 registrada con lo mismo. En mayorista: $71.204 − 25% =
$53.403, con los avisos. La base del emulador igual antes y después. Escape y volver a abrir conserva todo. Celular y letra al 150 y 200%
sin números cortados. Buscar con 1.768 productos: 46 ms con una letra, unos 10 con dos.

**Al subir** (solo panel): avisarle a la clienta (+F5).

---

### BP) Informes de cada proveedor · HECHO EN LOCAL el 16/12/2026

- **Exportar** conserva los datos internos, subtotales de los renglones, compras, deuda y la opción de incluir
  productos sin ventas. Ahora salen todos los vendidos, con sus presentaciones y bolsas. La separación de los
  primeros diez y el resto sigue en pantalla. La ficha se adapta al ancho disponible.
- **Exportar solo ventas** arma otro PDF o Excel, con resumen por producto y detalle por fecha, tipo, número de
  venta, producto, gramos o unidades e importe neto. Usa el total menos envío, prorrateado en centavos por
  subtotal entre todos los renglones, incluso los de otros proveedores. No lleva clientes, otros productos,
  compras, costos, ganancias, caja, stock ni deuda. Los PDF admiten nombres largos y repiten encabezados.
- La asignación usa la lista actual del catálogo. Si se borró el producto queda sin proveedor. No se reconstruye
  un proveedor anterior. Si falla una lectura de ventas o no cierran los datos se avisa antes de compartir.
- El período incluía un día de más y las compras empezaban a la hora de consulta. Ahora todo el informe usa el
  mismo intervalo de 30, 90 o 180 días, contando hoy y hasta antes de la próxima medianoche.
- Sandbox con Pruebas Andinas, 12 productos, granel de 500 g, ventas minoristas, mayoristas y un ticket compartido.
  De $20.000 en productos, con $3.000 de descuentos y $1.000 de envío se cobran $18.000. Al proveedor que aportó
  $12.000 se le asignan $10.200. Se leyeron los archivos descargados y se cotejaron los renglones y los totales.
  Con ventas de $1.000 a las 23:59:59,999 del 16/11 y $2.000 a las 00:00 del 17/11, el Excel de 30 días incluyó
  solo la segunda y dio $15.200 netos. El PDF de 90 incluyó ambas y dio $19.800 en tres páginas. También se
  comprobaron los doce productos en el Excel y el PDF internos. Sin datos de otra lista ni del cliente.

### BQ) Perfiles, turnos de ambas cajas y sueldos en Estadísticas · HECHO EN LOCAL el 16/12/2026

- La cuenta Google verificada de Thiago, con acceso al panel, es la única que habilita y revoca encargados.
  En Configuración se da acceso general al panel a una cuenta de confianza. En Perfiles se da o quita el permiso
  adicional. Para una baja definitiva quitar primero el permiso de Perfiles. La cuenta de mostrador debe ser otra.
- El encargado crea, edita y desactiva perfiles. Desde el primero, abrir cualquiera de las cajas exige un nombre.
  Cada apertura conserva la tarifa vigente por referencia. La selección identifica el turno por declaración.
  Al cambiar de empleado hay que cerrar y volver a abrir. Un olvido de cierre infla el tiempo al cerrarla.
- El detalle mensual muestra horas de turnos cerrados y avisa de los pendientes. Se prorratea al mes de Córdoba,
  se descuenta la superposición de la misma persona y se redondea una vez por persona al centavo. No genera pagos,
  egresos ni cambios en el resultado de caja. No hay carga retroactiva de turnos anteriores a los perfiles.
- Sandbox con Ana ($3.600) y Beto ($4.500,50), alta, cambio de tarifa, desactivación, permiso y revocación de
  una cuenta ficticia. Sin perfil elegido se bloqueó la apertura. Local con $1.000 y Viandas con $0 cerraron
  sin diferencia. El cambio a $7.200 no afectó las dos abiertas. Juntas dieron 48,196 s a $3.600, o $48,20.
  De 9 a 13 y de 11 a 15 sumaron 6 horas, $43.200. De 23 a 1 entre noviembre y diciembre entró una hora en cada mes.
  Total de diciembre $50.448,20 y noviembre $7.200. Se comprobaron ambos meses y el detalle, sin errores de consola.
- Reglas en demo-brotes con identidades distintas. El mostrador pudo abrir y cerrar sin leer tarifas ni darse
  permisos. Se rechazaron la suplantación por correo sin verificar, cambios de tarifa histórica, turno y horarios.
  Puerto 5180, emuladores y procesos verificados libres. Archivos de prueba retirados.

---

## 2. Decisiones tuyas

**Ya decididas:**

5. **Brotes no hace envíos** (27/08/2026) — *"no tendrá envíos, pero hay que tenerlo como
   opción para un futuro"*. Por eso `haceEnvios` queda en **false** en `config/pedidos` y **no
   se sacó una línea de código**: el envío está apagado por configuración y se prende desde
   Editor Web → Pedidos y envío.
   Eso volvió permanente un contrato que no tenía prueba del lado de la **tienda** —las
   cuatro suites que nombraban `haceEnvios` eran todas del panel—, así que se agregó
   `pruebas/t-sin-envios.js` (22 asertos). Prueba las dos mitades: que apagado **sólo exista
   el retiro** (ni llamando a `setCheckoutEntrega('envio')` a mano se puede cobrar flete, y
   el `tipoEntrega` que se guarda en el pedido sale `retiro`), y que **prendido vuelva a
   andar todo** —selector visible, flete cobrado, envío gratis por encima del mínimo—, que
   es justamente para lo que se deja el código puesto.
   Si esto se rompiera, el cliente elegiría envío, pagaría flete y dejaría una dirección
   para un pedido que el comercio no puede cumplir.

**Abiertas:**

1. **El QR de reseña exige iniciar sesión con Google.** Es deliberado: la colección de
   reseñas es de lectura pública porque la tienda las muestra, así que los tokens
   pendientes se pueden listar. Sin sesión, cualquiera podría completar la reseña de
   otro o llenar todas las pendientes con una estrella. Sacar esa fricción se puede,
   pero requiere separar en dos colecciones (tokens pendientes sin permiso de listar,
   reseñas publicadas sí). Es una migración, no un cambio de una línea.

2. **El contacto de Deft** quedó con el nombre *Deft Software Solutions* y el teléfono
   de **Joaco Brarda Melchionna** (+54 9 3512 33-3009). Falta decidir si el nombre
   también cambia.

3. **El registro del texto.** El panel quedó formal (usted / impersonal). La tienda y
   el ticket impreso siguen en tono cercano — *"Dejá tu opinión"*, *"Volvé a pedir"* —
   porque no es la misma audiencia. Falta decidir si eso también cambia.

4. **Token de GitHub en `Autoleads`.** Está en texto plano en
   `C:\Users\Usuario\Desktop\Autoleads\.git\config` y en el historial de PowerShell.
   Decidiste no revocarlo. Queda anotado: un `ghp_` clásico con scope `repo` alcanza a
   **todos** los repos, no sólo a ese.

---

## 3. Las tandas de arreglos

### Tanda 1 — el catálogo (`admin.html`) · HECHA, salió con el deploy de Vercel

- Los importes del Excel se leen con `montoExcel()` / `porcentajeExcel()` en vez de
  `parseInt` / `parseFloat`. `20.000` son veinte mil, `1.234,56` tiene decimales,
  `$ 1.500` y `ARS 3.450` se entienden, y una celda numérica de Excel no se rompe
  (ojo: `montoAR()` **no** sirve para una celda, `montoAR(1234.56)` daría `123456`).
- Los duplicados se buscan también **dentro del propio archivo**, no sólo contra la
  base, y comparando sin acentos ni espacios de más: `Semillas  Chía` y
  `semillas chia` son el mismo producto.
- Se acepta una columna **PRECIO** cuando no hay `COSTO`. Antes una lista con precios
  de venta cargaba todo el catálogo en $0.
- Se acepta una columna **LISTA**, y arriba de la zona de carga hay un selector de
  lista de proveedor para todo el lote. Sin `lista`, el formulario de producto la
  pedía al editar a mano cualquier importado.
- **Las dos pantallas de importación comparten el mismo código** (`armarProductosDesdeFilas`).
  Antes "Importar Costos", cuando el archivo no parecía de costos, daba de alta **sin
  comparar contra nada**: soltar ahí el Excel del catálogo lo duplicaba entero, y las
  dos pantallas se ven idénticas. Ahora avisa que ese archivo va en Importar Nuevos.
- El default de categoría se escribe igual en las dos (`Sin categoría`). Con dos
  ortografías distintas la tienda mostraba **dos filtros** para la misma cosa.
- **Asigna `codigo` y `tipoVenta`**, que son de la venta por peso de Thiago. El
  `codigo` es obligatorio y único: sin esto un catálogo de 800 filas entra sin ese
  campo y el formulario lo pide **de a uno** al editar cualquiera. Se respeta una
  columna `CODIGO`/`COD`/`SKU` si viene y es válida (`A-Z 0-9 . _ -`, hasta 40); si no,
  se genera `P-0001`, `P-0002`… único contra la base **y** contra el propio lote. Sólo
  avisa cuando venía un código y hubo que reemplazarlo.
- `TIPOVENTA` en *peso* deja el producto a granel: el precio es **por kilo** y el
  **`STOCK` va en gramos**. Se escribe siempre, nunca ausente: un granel importado como
  `unidad` se cobraría mil veces de menos.

Cubierto por `pruebas/t-importar.js` (54 asertos).

### Tanda 2 — el pedido (`app.js`) · HECHA Y DESPLEGADA (27/08/2026, con la tanda 3)

- **`_onUserLogin` ya no corre dos veces.** Firebase avisa la misma sesión por dos
  caminos (`onAuthStateChanged` y el `.then` de `signInWithPopup`; en móvil,
  `getRedirectResult`) y los dos estaban enganchados sin candado: las dos corridas
  veían que el documento no existía y las dos hacían `ref.set()`. El segundo cae sobre
  un documento que ya existe, las reglas lo leen como **update** —que sólo deja tocar
  cuatro campos— y devuelven `permission-denied`. Medido en el emulador. Como ese
  `set` no estaba en `try/catch`, esa corrida moría ahí: no llegaba al modal de datos
  ni a `_refreshCheckoutAuth`, y se consumían **dos** `clienteId` para el mismo
  cliente. Ahora hay un candado por uid y una red de seguridad que, si el documento
  ya existe, se queda con lo guardado.
- **Los topes del checkout son los mismos que los de la regla**: nombre recortado a
  120, corte por `total ≥ 10.000.000` y por más de 100 productos distintos (ya estaba
  el de `total > 0`). Importa porque si la regla rechaza el create, el `catch` **no
  frena**: el número de pedido ya se consumió, el cupón se registra igual contra un
  pedido que no existe, el carrito se vacía, y el único rastro es el WhatsApp.
  `pruebas/t-topes-pedido.js` lee los números de `firestore.rules` y falla si los dos
  archivos se separan.
- **`clienteAuthUid` sale de `firebase.auth().currentUser`**, no de `clienteAuth`, que
  puede quedar en null si la lectura de `/clientesAuth` falla.

### Tanda 3 — el servidor · HECHA Y DESPLEGADA (27/08/2026)

```bash
# El orden que se usó, por si hay que repetirlo:
git push origin main                    # 1º Vercel (app.js + admin.html)
firebase deploy --only firestore:rules  # 2º las reglas
firebase deploy --only functions:descontarStockPedido,functions:notifyTelegramOnNewOrder
```

- **`descontarStockPedido` decidía con la carga del evento de creación, que está
  congelada.** `stockDescontado` nace siempre en `false` y `bloqueadoPorLimite` ni
  existe ahí, porque lo agrega `rateLimitPedidos` con un update posterior. Las dos
  guardas eran **inalcanzables**: la idempotencia declarada no existía, y al pedido
  frenado por rate-limit se le descontaba el stock igual mientras el panel decía lo
  contrario. Ahora las dos se deciden adentro de la transacción, leyendo el documento
  vivo. Probado midiendo: los casos 9b, 9c y 9e de `test-funcion-precios.js` **fallan**
  contra el código viejo.
- **Un item cuyo producto ya no existe** se salteaba sin dejar rastro y el pedido se
  marcaba como descontado igual. Ahora queda en `itemsDesconocidos` y pide revisar el
  pedido a mano.
- **`firestore.rules` exige `clienteAuthUid == request.auth.uid`** al crear un pedido.
  Antes se podía mandar en null —y entonces `rateLimitPedidos` corta con
  `if (!uid) return`, o sea que el límite de 5 por hora se salteaba omitiendo un
  campo— o con el uid de otra persona, y el pedido le aparecía a ella en Mis Pedidos
  con nombre, teléfono y dirección del que lo hizo.
- **El aviso de Telegram tiene tope de largo.** Telegram rechaza con 400 cualquier
  mensaje de más de 4096 caracteres, y las reglas no acotan `notas` ni la cantidad de
  items: un pedido grande dejaba al comercio sin el aviso, que muchas veces es lo
  único que ve. Se recorta por items enteros y el corte final es en un salto de línea,
  porque cortar al ras parte una etiqueta `<b>` y Telegram lo rechaza igual.
- **Todo pedido con un producto a granel salía marcado como sospechoso.** La venta por
  peso y `descontarStockPedido` se escribieron por separado y nadie las cruzó: a
  granel el precio es **por kilo** y la cantidad viaja en **gramos**, pero el total de
  catálogo multiplicaba derecho. 250 g de nueces a $18.000 el kilo daban **$4.500.000**
  en vez de $4.500, y como `revisarPrecio` se marca cuando lo cobrado es menos de la
  mitad del catálogo, la chapa de "revisar precio" iba a aparecer en casi todos los
  pedidos — que es la peor forma de perder un aviso. Con 0 pedidos en la base no lo
  habría visto nadie hasta empezar a vender. Los casos 9f y 9g de
  `test-funcion-precios.js` fallan contra el código previo.

### Tanda 4 — lo que el merge de la venta por peso dejó a medias

> **Estado: hecha, probada, commiteada (`e40aaee`) y verificada de punta a punta contra el
> emulador. Falta desplegarla.**
> Toca sólo `admin.html` y `app.js`: no cambian ni las reglas ni las functions, así que
> el deploy es un `git push origin main` y listo — Vercel corre `npm run build`, que
> falla y corta el deploy si algo está roto.
>
> ```bash
> git push origin main
> ```

Salió de mirar el camino que nunca se ejecutó. Con **0 pedidos**, el lado del comercio
tampoco corrió nunca: cuando entre el primer pedido web, el panel lo va a dibujar por
primera vez en su vida.

#### a) La familia del x1000

**El merge quedó bien SÓLO en el camino que se probó.** `addVentaItem()` —el alta de una
venta desde el mostrador, que es lo que escribió Thiago— sí guarda `tipoVenta`. Todo el
resto se había escrito antes de que existiera el granel y no se volvió a mirar: cada vez
que un item **guardado** volvía a la pantalla, el campo se caía por el camino.

Y `subtotalItem()` decide el `/1000` mirando justamente `i.tipoVenta`. Medido corriendo
las funciones reales del archivo, con 250 g de nueces a $18.000 el kilo:

| | con `tipoVenta` | sin él |
|---|---|---|
| el renglón | **$4.500** | **$4.500.000** |
| el costo del renglón | $3.000 | $3.000.000 |
| la ganancia | $1.500 | $1.500.000 |
| la cantidad en pantalla | `250 g` | `250` |

Y no se quedaba en la pantalla. `saveVenta()` guarda `tipoVenta: i.tipoVenta || 'unidad'`:
ese `|| 'unidad'` **convierte la pérdida en corrupción**. Abrir una venta a granel para
cambiarle el medio de pago y guardarla la reescribía como venta por unidad, con el total
mil veces más alto, y ya no quedaba forma de saber que había sido a granel.

Ojo con esto: **no hacía falta ningún pedido web para dispararlo.** Editar una venta de
mostrador ya cargada bien alcanzaba.

En el panel (`admin.html`), ahora todos toman el `tipoVenta` con el helper nuevo
`tipoVentaDe()`, que lo saca del item y, si el documento es viejo y no lo trae, del
catálogo:

- `openEditVentaModal()` — abrir una venta guardada para editarla
- `openVentaMayModal()` — lo mismo en mayorista
- `openPedidoModal()` — abrir un pedido
- `convertirPedidoEnVentaDesdeModal()` — pasar un pedido web a venta
- `addPedItem()` — agregar un producto a un pedido desde el panel
- `savePedidoDesdeModal()` — lo que queda escrito en el documento del pedido
- `gananciaDe()` — la ficha del cliente y las estadísticas
- `setVentaItemDsc()`, `setPedItemDsc()`, `setVentaMayItemDsc()` — tocar el `%` de
  descuento de un renglón lo disparaba a x1000 en el acto
- el costo total del pedido en el modal (ahora `costoItem()`)
- `buildFacturaA4Items()` y `buildEtiquetaItems()` — la columna *Cant* y el ticket
  térmico decían `x250` al lado de un producto a granel, que es justo lo que lee el que
  arma el pedido
- `buildEtiquetaFooter()` — el respaldo del subtotal, que volvía a multiplicar derecho
- los dos listados de ventas — ahora `250 g x $18.000 el kilo`
- el texto de aviso al guardar un pedido

En la tienda (`app.js`):

- **el resumen del checkout** — la pantalla donde el cliente aprieta *Confirmar*. El
  carrito ya mostraba bien el granel, pero el resumen es **otro render** y quedó afuera:
  el renglón decía `x250 Nueces $4.500.000` justo arriba de un `TOTAL $4.500`. De todos,
  este es el peor: es el único que el cliente ve antes de decidir si compra.
- **el `subtotal` de cada item del pedido** — el total del pedido estaba bien, pero el
  subtotal por item que se guarda adentro del documento era x1000, y de ahí salen el
  ticket impreso y la factura A4.
- **`repetirPedido()`** — rearmaba el carrito sin `tipoVenta`. Ahora lo toma del catálogo,
  que es quien manda hoy sobre qué significa `cantidad`, y si el comercio le cambió la
  forma de venta al producto desde que se hizo el pedido, **omite el item con aviso** en
  vez de cobrar mil veces de más o de menos.
- **Mis Pedidos** — decía `x250` en vez de `250 g`.

De paso, el nombre del producto en el resumen del checkout ahora se escapa con `esc()`,
como ya hacía el carrito. No es paranoia: los nombres del catálogo entran por el **Excel
del proveedor**, que no lo escribe el comercio.

Cubierto por `pruebas/t-granel-panel.js` (38 asertos) y los casos nuevos de
`pruebas/t-ganancia.js`. Contra el código anterior la suite **falla en 8 asertos**.

#### b) Volver un pedido a pendiente no devolvía el stock

Este bug ya se había arreglado una vez (está en §8). La corrección busca la venta y le
suma el stock de vuelta… pero la buscaba **sólo en `ventasData`**, que es la caché de la
sección Ventas.

Esa caché la llena únicamente `loadVentas()`, o sea *entrar a la sección Ventas*, y
encima acotada al mes del filtro. Abrir el panel e ir derecho a Pedidos —que es lo que
hace cualquiera a la mañana— la deja **vacía**. Con la caché vacía:

- `vAsoc` quedaba `undefined` y no se devolvía una sola unidad;
- la venta se borraba igual, porque ese `.delete()` estaba **afuera** del `if`;
- y el historial anotaba *"stock devuelto"*. Esa es la peor parte: confirma algo que no
  pasó, así que nadie sale a buscar la mercadería.

Después, al volver a facturar el pedido, se descontaba por segunda vez: 4 unidades
vendidas dejaban 8 menos en góndola.

Ahora, si la venta no está en la caché, se lee **de la base**, que es la fuente de verdad.
Y si el documento ya no existe, el historial lo dice: *"la venta ya no existía: NO se
devolvió stock"*.

Cubierto por `pruebas/t-pedido-revertir.js` (16 asertos), que **ejecuta `kanbanDrop` de
verdad** con dobles para el DOM y para Firestore y mide el stock devuelto. Contra el
código anterior falla en 5 asertos, el primero con `stockProd = null`.

#### c) Un aviso que describía otro problema

`descontarStockPedido` anota en `itemsDesconocidos` los items del pedido cuyo producto ya
no está en el catálogo —pasa cuando el comercio borra y recrea un producto y el cliente
tenía el id viejo en el carrito de `localStorage`—. A esos **no se les descuenta stock**.
El comentario de la function dice, textual, *"para que el panel lo pueda mostrar"*.

El panel no lo nombraba en ninguna línea: `itemsDesconocidos` tenía **cero apariciones**
en `admin.html`. Y como la misma función prende `revisarPrecio` en ese caso, el pedido
salía con la chapa **"Revisar precio"** y un tooltip que hablaba de inflación. El comercio
revisaba los precios, no encontraba nada raro, y entregaba mercadería que el sistema
seguía contando como disponible.

Ahora hay una rama propia, antes que la del total: **"Producto borrado"**, diciendo cuáles
y que a esos no se les descontó stock.

Cubierto por `pruebas/t-avisos-pedido.js` (17 asertos). Es una prueba de **contrato entre
dos archivos**, como `t-topes-pedido.js`: lee del fuente de `functions/index.js` todos los
campos que las functions le escriben al pedido y exige que cada uno esté leído en el
panel, o clasificado a mano como "de auditoría" con su razón. Si alguien agrega un campo
nuevo al `patch`, la prueba falla hasta que lo muestre o lo justifique.

Los siete puntos que este archivo listaba como *"reportado por la auditoría y NO verificado
a mano"* **ya están verificados y arreglados**: son la tanda 5, acá abajo. Uno de los siete
(`clienteWeb`) resultó inofensivo y se dejó como está.

### Tanda 5 — lo que sólo se ve cuando el panel abre un pedido web

> **Estado: hecha, probada y verificada contra el emulador con un pedido web real.**
> Toca sólo `admin.html` y `admin-stats.js`: **no cambian ni las reglas ni las functions**,
> así que el deploy vuelve a ser `git push origin main` y Vercel corre `npm run build`.

Cada uno se midió dos veces: con una prueba que **ejecuta la función real** del archivo, y
después abriendo el panel contra un pedido hecho desde la tienda con una cuenta que no es
admin. Contra el código anterior (`e40aaee`) las suites nuevas **fallan en 43 asertos**, y
dos de ellas ni siquiera arrancan.

#### a) Se podía entregar un pedido web sin registrar la venta ← la peor

El tablero tiene **dos** caminos para cambiar de estado: arrastrar la tarjeta (`kanbanDrop`)
y el modal de estado (`aplicarEstadoPedido`). **En celular no hay drag&drop: el modal es el
único que existe.** Todas las guardas estaban escritas una sola vez, adentro de `kanbanDrop`;
el modal hacía un `update` pelado que no miraba `ventaId` en ninguna línea.

Y la guarda del tablero tampoco alcanzaba: exigía que el destino fuera **exactamente**
`'confirmado'`, así que arrastrar de pendiente **directo a entregado** —que es lo normal
cuando el cliente retira en el momento— salteaba la facturación igual.

Lo que se perdía es **la plata, no el stock**: el stock lo descuenta la Cloud Function al
crearse el pedido, así que la góndola queda bien y no se nota nada. Pero la venta no entra
a caja ni a estadísticas, el cliente queda con 0 compras en su ficha, y el botón *"Convertir
a venta"* **desaparecía** justo cuando el estado pasaba a `entregado` (se escondía con
`p.estado!=='entregado'`), o sea que el pedido quedaba sin ninguna forma de facturarse.

Ahora las dos entradas comparten `transicionEstadoPedido()`, la guarda pregunta por
`!p.ventaId` en vez de por el estado de origen, y el botón sólo se esconde si el pedido **ya
tiene** venta. De paso, volver a pendiente desde el modal ya no saltea la reversión —borrar
la venta y devolver el stock—, que antes sólo hacía el arrastre.

Medido en el panel, contra el pedido web real: `aplicarEstadoPedido('entregado')` sobre un
pedido sin venta devuelve `derivado`, **el estado en la base sigue en `pendiente`** y se abre
el modal para facturar. Con la venta ya hecha devuelve `hecho` y escribe `entregado`.

#### b) Borrar la venta dejaba el pedido sin poder facturarse nunca más

`deleteVenta` no le sacaba el `ventaId` al pedido. Como `openPedidoModal` esconde *"Convertir
a venta"* con `!!p.ventaId`, el pedido quedaba apuntando a un documento borrado y **sin
cartel ni error**: la única salida era arrastrarlo a pendiente y contestar que SÍ a un cartel
que invita a contestar que no.

Ahora `deleteVenta` lee `venta.pedidoId` **antes** de borrar —de la caché y, si no está ahí,
del documento, porque `ventasData` sólo se llena entrando a la sección Ventas— y después
libera el pedido y lo vuelve a `pendiente`. Medido: la venta se borra, el pedido vuelve a
`pendiente` con `ventaId` en null, el botón vuelve a estar habilitado, el stock se devuelve
**exacto** (5.000 g → 4.700 → 5.000, sin devolver de más) y el historial dice
*"pedido … vuelto a pendiente y liberado"*.

#### c) La ganancia de todo pedido web era la facturación entera

Un pedido nacido en la web **nunca trae costo**: `app.js` arma los items sólo con precio.
`openPedidoModal` hacía `costo:i.costo||0` y `savePedidoDesdeModal` escribía ese 0.

Y **0 no es lo mismo que null**: los dos rescates que existen —el de
`convertirPedidoEnVentaDesdeModal` y el de `gananciaDe`— preguntan por `costo!=null`, así que
un 0 los **apaga**. La venta nacía con costo 0 y el panel mostraba como ganancia toda la
facturación.

Ahora los dos rescatan del catálogo y dejan **null** cuando no se sabe: null significa *"no
se sabe"* y prende el rescate; 0 significa *"regalado"* y lo apaga. Medido en el pedido real
(3 productos, $32.800): ganancia **$5.200**, y con el `costo:0` de antes **$32.800** — **x6,3**,
y encima con `completa:false`, o sea que el panel ni siquiera sabía que no sabía. En pantalla,
la fila *"Costo total $27.600"* del modal antes ni se dibujaba.

#### d) El cupón del pedido web se dibujaba "(-undefined%)"

`app.js` guarda el cupón del pedido como `{codigo, monto}` y nada más: el `porcentaje` vive en
el documento de `/cupones` —donde `renderCupones` lo lee bien—, no adentro del pedido. El
panel imprimía `_pedidoCupon.porcentaje` y salía `(-undefined%)`; peor, al guardar escribía
`porcentaje:null`, así que la **segunda** apertura decía `(-null%)`. La plata siempre estuvo
bien: manda el monto. Se sacó del render y del guardado.

#### e) Convertir un pedido web recotizaba el envío con la tarifa de hoy

`convertirPedidoEnVentaDesdeModal` no leía `p.envio`: sólo arrastraba `p.tipoEntrega`, y
`calcularTotalesVenta` volvía a cotizar con `ENVIO_PRECIO` y `ENVIO_GRATIS_DESDE`, **los de
hoy**. La protección ya existía —es la que respeta el envío al editar una venta vieja— pero
estaba atada a `editingVentaId`, que en la conversión entra en null.

Así que subir el envío de $2.000 a $3.000 le cambiaba el precio **solo** a todos los pedidos
sin facturar, y el ticket salía con un total distinto del que el cliente confirmó y tiene por
escrito en el teléfono.

Medido de punta a punta: con el pedido guardado en $2.000 y la tarifa del día en $3.000, la
venta se registró con **envío $2.000 y total $34.800** —el mismo que vio la clienta— y el
comprobante A4 en pantalla lo imprime igual. Si se cambia el tipo de entrega a retiro, ahí sí
recotiza (envío $0), porque ahí el envío cambió de verdad.

De paso: las asignaciones `window._pedido*` estaban **después** de `renderVentaItems`, que es
quien dibuja el total, así que la primera pantalla salía sin el cupón tampoco. Se movieron
antes del render.

#### f) Las estadísticas se olvidaban de los pedidos entregados

`totalesMes` contaba `'confirmado'` y `'cancelado'`. `'cancelado'` **no lo escribe ningún
flujo** (rama muerta e inofensiva); el que sí se escribe —y es el estado final normal de un
pedido cumplido— es `'entregado'`, y estaba afuera de las dos ramas. Cada pedido entregado se
caía del contador de confirmados y aparecía en **"Sin resolver", en amarillo**. O sea: cuanto
mejor trabaja el negocio, peor se veía la conversión.

Medido en la pantalla de estadísticas: *Recibidos 1 · Confirmados 1 · Sin resolver 0 ·
100%*. Antes: Confirmados 0, Sin resolver 1, 0%.

#### g) Los productos sin código no se podían editar

El formulario hacía `c.value = p ? (p.codigo || '') : sugerirCodigoProducto()`: sugerir un
código era sólo para productos **nuevos**. Los **2 productos que hay hoy en producción** son
anteriores al merge de la venta por peso y no tienen `codigo`, así que abrían el campo
**vacío** y `saveProduct` los rechazaba con *"El código no puede quedar vacío"* — sobre un
input cuyo placeholder dice *"Se completa solo"*. La tienda los vende bien y el importador los
ve bien: lo único roto era editarlos a mano.

Medido en el panel: los dos abren con un código sugerido y guardan sin error; guardar el
primero como `P-0004` hace que el segundo pase a sugerir `P-0005`, sin choque. El producto que
sí tiene código (`P-0003`) no se toca.

**Thiago construyó encima** (`0de2df7`): el mismo campo ahora avisa **mientras se escribe**
—en rojo si el código ya lo usa otro producto, diciendo cuál; en amarillo si se va a cambiar—
y el buscador de la venta encuentra por código propio. Ese chequeo mira sólo `allProducts`,
que es instantáneo y no cuesta lecturas; la validación contra la base sigue estando al
guardar, que es la que manda. Cubierto por los casos nuevos de `t-codigo-editar.js`.

#### h) `clienteWeb` — el único de los siete que no era nada

Se lee en cuatro lugares del panel y no lo escribe nadie en todo el repo, pero siempre cae al
`|| p.cliente`, que trae lo que la persona tipeó. **No se pierde nada.** Se dejó como está:
sacarlo son cuatro ediciones sin ningún beneficio.

Cubierto por `pruebas/t-pedido-estado.js` (34 asertos), `t-pedido-modal.js` (29),
`t-venta-envio.js` (19), `t-stats-entregado.js` (15) y `t-codigo-editar.js` (15).

#### i) La segunda vuelta: lo que estos mismos arreglos rompieron

Los arreglos de arriba pasaron por una **pasada adversarial** que buscaba justamente lo que
hubieran roto, y por abrir la página. Entre las dos aparecieron **seis cosas más**. Cuatro
eran regresiones de esta misma tanda: el arreglo estaba a medio camino y había que
terminarlo. Están todas arregladas y cubiertas por `pruebas/t-pedido-regresiones.js`
(39 asertos), que **falla en 19** contra la primera versión de estos arreglos.

- **El destino se perdía al derivar a facturar.** La guarda nueva manda a facturar, pero
  `saveVenta` escribía `estado:'confirmado'` con un **literal**: pedir *Entregado* terminaba
  dejando la tarjeta en *Confirmado*. Había que repetir el gesto entero y nada lo avisaba, y
  el cliente veía "Confirmado" en Mis Pedidos —que escucha con `onSnapshot`— sobre algo que
  ya tenía en la mano. Ahora el destino viaja en `window._pedidoEstadoDestino`.
  **Ojo con este**: el primer intento de arreglarlo *no funcionó*, y las pruebas decían que
  sí. `convertirPedidoEnVentaDesdeModal` llama a `openVentaModal()`, que es justo donde se
  limpian los `window._pedido*`: el destino se borraba antes de que `saveVenta` lo leyera.
  La prueba no lo veía porque seteaba el destino a mano y salteaba ese paso. **Lo cazó abrir
  la página.** Es exactamente la clase de bug que este archivo ya documenta en §4.
- **`deleteVenta` bajaba a `pendiente` un pedido ya ENTREGADO.** Borrar la venta para
  rehacerla con otro medio de pago le retrocedía dos casilleros a mercadería que ya salió del
  local, y al cliente le cambiaba la etiqueta en vivo. Ahora sólo vuelve a pendiente si
  todavía no se entregó; si ya se entregó, se le saca el `ventaId` y se lo deja donde está
  —el botón *"Convertir a venta"* vuelve a aparecer igual, porque ahora sólo se esconde por
  tener venta—.
- **Y el historial afirmaba "liberado" aunque el update hubiera fallado**, o aunque el pedido
  ya no existiera. Es la misma forma de mentir que ya costó mercadería en `kanbanDrop`. Ahora
  el pedido se **lee** antes de escribirle —así tampoco se le manda un `update` a un documento
  borrado, que tiraba `NOT_FOUND`— y el detalle dice lo que pasó.
- **El envío congelado pisaba el ENVÍO GRATIS del propio negocio.** Si el admin agregaba
  mercadería en el mostrador y el pedido cruzaba el mínimo, se le seguía cobrando el flete.
  Congelar el envío está para no cobrarle **más** de lo que confirmó, nunca para cobrarle algo
  que según la regla del negocio hoy no se paga.
- **`openVentaModal` no soltaba `_pedidoOrigenVentaId`** (sólo lo hacía `closeVentaModal`), y
  **Escape** cierra el modal sacándole la clase `show` sin pasar por ahí (`admin-atajos.js`).
  Convertir un pedido, arrepentirse con Escape y después cargar una venta de mostrador la
  guardaba como origen `web` colgada de aquel pedido, y le marcaba el pedido como confirmado
  con la venta equivocada. Este ya estaba de antes; se arregló porque es una palabra en una
  línea que igual había que tocar.
- **La conversión también escribía `costo:0`** cuando el producto tiene costo 0 en el catálogo
  —un estado que el propio panel rastrea con la pantalla *"Productos sin costo"*—. Es el mismo
  0-que-apaga-los-rescates de (c), por la otra puerta. Ahora deja `null`.

### h10 — guardar un pedido web desde el modal recotizaba el envío

Lo encontré midiendo en el navegador, y **anulaba el arreglo del envío de (e)**.
`calcPedTotales` nunca miraba `p.envio`: guardar un pedido web desde el modal —aunque fuera
sólo para elegirle el cliente— lo recotizaba con la tarifa de **hoy** y lo escribía encima
del que el cliente confirmó. Y como la conversión a venta después lee `p.envio`, alcanzaba
con abrir y guardar el pedido **una sola vez** para perder la protección.

Medido: pedido guardado en $2.000, tarifa del día $3.000 → el documento quedaba en **$3.000**.
Ahora queda en $2.000, y si el admin agrega mercadería y cruza el mínimo, pasa a $0. Un
pedido nuevo cargado desde el panel sigue cotizando con la tarifa de hoy, como corresponde.

### h9 — /admin deslogueaba al cliente de la tienda · ARREGLADO

`admin.html` hacía `auth.signOut()` a cualquiera que no fuera admin, y **/admin y la tienda son
el mismo origen**. Firebase comparte la sesión entre pestañas, así que un cliente que abría
/admin por curiosidad **quedaba deslogueado de la tienda en todas sus pestañas**, en silencio,
con el carrito armado y sin entender qué pasó.

Medido en el navegador antes del arreglo: con `ana.cliente@gmail.com` logueada y con su pedido
hecho, abrir /admin dejó `currentUser` en `null`.

Impedirle **entrar al panel** es correcto; cerrarle la sesión de la tienda no. Ahora se muestra
el cartel y no se toca la sesión: el dashboard sigue oculto y las reglas no le dejan leer nada,
que es lo único que hay que impedir. El cartel lleva un **"Salir de esta cuenta"** para el caso
contrario —un admin que entró con la cuenta equivocada y necesita cambiarla—, que antes lo
resolvía el `signOut()` automático.

Cubierto por `pruebas/t-panel-cierres.js`.

### Tanda 6 — los tres que quedaban de la auditoría

> **Estado: hecha y probada.** Toca `admin.html`, `admin-stats.js` y `functions/index.js`.
> Esta sí **necesita redesplegar una function**:
>
> ```bash
> git push origin main
> firebase deploy --only functions:descontarStockPedido
> ```

- **`devolverStockPedido` decidía con la copia en memoria.** La guarda
  `if(!pedido||!pedido.stockDescontado)return false;` miraba el objeto que le pasaban (de
  `pedidosData`) y recién después abría la transacción. Dos agujeros: un doble click alcanzaba
  para devolver la mercadería **dos veces**, y con `pedidosData` vacía —entrar derecho a
  Pedidos la deja así— el pedido llegaba en `null`, devolvía `false`, y `deletePedido` borraba
  el pedido **sin devolver una sola unidad**. Ahora todo se decide adentro del
  `runTransaction` sobre el documento vivo, con todas las lecturas antes de la primera
  escritura.
- **`stockFaltante` ya dice la unidad.** El aviso decía *"Nueces (pidió 250, había 100)"* para
  un producto a granel: los números estaban bien, pero 250 gramos se leen como 250 paquetes.
  La function guarda `tipoVenta` y el panel lo dibuja con `fmtPeso()`.
- **El ranking ya no suma gramos con unidades.** El **orden** siempre fue por monto y estaba
  bien; lo único mal era cómo se decía la cantidad: 300 g figuraban como `300u`. Ahora dice
  `300 g`, `1,5 kg` o `2u` según cómo se venda, y los dos juntos si a un producto le cambiaron
  la forma de venta a mitad de mes.

Cubierto por `pruebas/t-panel-cierres.js` (26 asertos), los casos nuevos de
`t-stats-entregado.js` y los casos 9h/9i de `test-funcion-precios.js`. Contra el commit
anterior fallan 13 asertos y una suite no arranca.

---

### Lo que queda de la auditoría y NO se tocó

- `rateLimitPedidos` sigue usando `creadoEn`, que lo elige el cliente. Cerrarlo pide
  `request.resource.data.creadoEn == request.time` en la regla, y eso no se puede
  probar con el arnés actual (manda un timestamp concreto, no un transform), así que
  no se agregó a ciegas.
- `config/pedidosCount` con un `count` guardado como texto deja a todos los clientes
  sin poder comprar: el cliente lo tolera con `parseInt`, la regla no. Sólo pasa si
  alguien lo edita a mano desde la consola de Firebase.

Los otros tres que estaban acá —`devolverStockPedido` decidiendo con la caché,
`stockFaltante` sin `tipoVenta`, y el ranking sumando gramos con unidades— **ya están
hechos**: son la tanda 6.

## 4. Cómo verificar que no rompiste nada

```bash
npm test          # 756 pruebas, 29 suites — no necesita nada instalado
npm run build     # corre check-admin.js y luego minifica
npm run test:reglas   # 55 asertos contra firestore.rules, con el emulador
```

`npm run build` **falla y corta el deploy** si el JS de `admin.html` revienta al
cargar **o si el HTML queda desbalanceado** en cualquiera de las seis páginas. Eso es
a propósito: Vercel lo ejecuta al desplegar, así que algo roto hace fallar el deploy
en vez de salir al aire.

Del HTML controla dos cosas: cierres que no cierran nada y aperturas que nunca
cierran (con archivo y línea), y que ninguna sección del panel quede adentro de otra
—que es cómo se manifiesta un cierre de más y lo que rompe `switchSection`.

**El JDK 21 ya está instalado y la suite 20 corre en esta máquina.** Quedó un Temurin
portable —sin instalador y sin tocar el PATH del sistema— en:

```
C:\Users\Usuario\.jdks\jdk-21.0.12.1+1
```

El sistema sigue teniendo un JRE 1.8, y `java` a secas sigue siendo ese. Para correr las
reglas hay que ponerle el 21 adelante nada más para ese comando:

```bash
JAVA_HOME="C:\Users\Usuario\.jdks\jdk-21.0.12.1+1" PATH="/c/Users/Usuario/.jdks/jdk-21.0.12.1+1/bin:$PATH" npm run test:reglas
```

Ojo con el formato de la ruta: en git bash el `PATH` necesita `/c/Users/...`; con
`C:/Users/...` no la encuentra y vuelve a agarrar el JRE 1.8 sin decir nada (se ve
porque `java -version` sigue diciendo 1.8). `JAVA_HOME` sí va con la ruta de Windows.

Sigue aparte de `npm test` a propósito: así `npm test` anda en cualquier máquina, sin
nada instalado. La suite no toca producción — el emulador es un proceso local en
memoria sobre un proyecto `demo-brotes` que no existe en Firebase. **Verificado:
55 asertos, 0 fallaron.**

**Lo que las pruebas NO pueden ver.** Cada suite saca la función del archivo y la
corre aislada, así que no se entera si en el navegador **otro módulo la reemplaza**.
Pasó: `admin-pagination.js` no envuelve a `renderStockList`, la **reimplementa entera**
y nunca llama a la original — la selección múltiple de Stock no andaba aunque las 33
pruebas pasaban. **Lo visual y lo que depende del orden de carga hay que verificarlo
abriendo la página.**

---

## 5. Trampas de este código (todas costaron un bug)

**`admin.html` tiene su JavaScript adentro, en un bloque de ~4.900 líneas.** Si una
sola línea tira un error al cargar, el navegador abandona el bloque entero ahí mismo.
Las funciones sobreviven porque las declaraciones `function` se hoistean —así que la
página parece sana— pero todas las declaraciones `let`/`const` posteriores quedan sin
inicializar. Un error en la línea 1750 rompe las 3.100 que siguen.

**`node --check` no alcanza.** Un `async` que quedó colgado al sacar una función es
sintaxis válida (`async` es un identificador) y explota recién al ejecutar. Para eso
está `check-admin.js`.

**Una clase o variable CSS que no existe no da ningún error.** El navegador ignora
la clase y el elemento se dibuja sin estilo; nadie se entera hasta que alguien mira
la pantalla. Aparecieron once así: `.card` (la sección Caja entera sin fondo),
`.modal-footer` y `.modal-body` (los botones de los nueve modales apilados),
`.insumo-usado-row`, las cinco de la tarjeta de venta mayorista, `.spin`,
`.cat-hidden` (el botón de filtros de la tienda no ocultaba nada) y `--accent-dark`.

Las **variables** son peores que las clases: `background: var(--no-existe)` no cae a
un valor por defecto, **invalida la declaración entera** y la propiedad toma su valor
inicial. Eso fue `--accent-dark`: el botón seleccionado de los toggles quedaba
transparente y el control parecía no existir.

`check-admin.js` ahora compara lo que se **usa** contra lo que se **define**, en el
panel, sus ocho módulos, la tienda y las cuatro páginas sueltas, y corta el build.
Si aparece una clase que de verdad no necesita estilo —un marcador que solo lee el
JS— va a `CLASES_SIN_ESTILO_PROPIO` con su motivo; las que el JS nombra en un
selector (`querySelector('.x')`, `:not(.x)`) las detecta solo.

**En una Cloud Function, `event.data.data()` está congelado.** Es la foto del
documento en el instante del disparo, no el documento. Cualquier guarda que mire un
campo que otra función escribe después es código muerto, y cualquier guarda sobre un
campo que el documento trae fijo de fábrica no protege de una reentrega. Si la
decisión y la escritura tienen que ser coherentes, van adentro de una transacción que
relea el documento (y **todas** las lecturas antes de la primera escritura).

**Firebase avisa el mismo login por dos caminos.** `onAuthStateChanged` y el `.then`
de `signInWithPopup` (en móvil `getRedirectResult`) disparan los dos para la misma
sesión. Sin candado, cualquier alta que haga "leer, si no existe crear" se ejecuta dos
veces y la segunda choca contra las reglas.

**Un `.set()` sobre un documento que ya existe lo evalúan las reglas como `update`,
no como `create`.** Es la diferencia entre pasar y `permission-denied` cada vez que el
`update` es más estricto que el `create`, que es el caso de `/clientesAuth`.

**`parseInt` no sirve para leer plata.** `parseInt('20.000')` es `20`. Para un input
del panel está `montoAR()`; para una celda de Excel está `montoExcel()`, que además
soporta la celda numérica (`montoAR(1234.56)` daría `123456`).

**En un producto a granel (`tipoVenta === 'peso'`) el precio es POR KILO y la cantidad
—y el stock— van en GRAMOS.** Cualquier `precio * cantidad` escrito sin pensarlo da mil
veces de más. En la tienda eso lo resuelve `subtotalCarrito()`, en el panel
`subtotalItem()`, y en las functions hay que dividir a mano. Ya costó un bug: el total
de catálogo salía x1000 y marcaba como sospechoso todo pedido con un producto suelto.
Si escribís una cuenta nueva sobre items, preguntá primero por `tipoVenta`.

**Al agregar CSS, mirá dónde está parada la regla vecina.** Muchas viven dentro de
`@media(max-width:768px)`. Anclar ahí hace que el estilo nuevo **sólo aplique en
pantallas chicas**, y en escritorio no se nota que falta hasta que algo se ve mal.

**`.btn{flex:1}` y `.btn{width:100%}`** existen en esas media queries. Cualquier botón
en una barra necesita `width:auto; flex:0 0 auto` o se estira a todo el ancho.

**El HTML ya está balanceado y `npm run build` lo exige.** Tenía un cierre de más de
fábrica en la zona del Editor Web; se quitó. Si el build se queja del HTML, es algo
que acabás de romper.

**Finales de línea.** El repo tiene LF y la copia local CRLF. Comparar hashes contra
producción da distinto aunque el contenido sea idéntico: normalizá `\r\n` → `\n` antes.

**El emulador de functions rompe `admin.firestore.FieldValue`, y no es culpa de este código.**
`functionsEmulatorRuntime.js` intercepta `admin.firestore` y devuelve `value.bind(target)`, y
`bind()` se lleva puestas las propiedades estáticas: adentro del emulador `FieldValue` queda
`undefined`. En el runtime desplegado funciona perfecto. Para ensayar en local hay que
parchear `functions/index.js` con `const _FV = require('firebase-admin/firestore').FieldValue`
—la importación modular no pasa por ese proxy— y **acordarse de revertirlo antes de commitear**.

**`innerText` devuelve vacío en el panel del navegador.** Depende del layout, y el panel no
compone frames: `screenshot` y `read_page` fallan con viewport 0x0 y `innerText` da `''`
aunque el texto esté ahí. Usar `textContent` y `javascript_tool`. Y el popup del emulador de
Auth secuestra el tabId: trabajar con **una sola pestaña**.

**Thiago trabaja en paralelo** (`thiagojoel17@hotmail.com`). Hacé `git fetch` antes de
empezar: ya pasó que el remoto estuviera 6 commits adelante.

**El panel del navegador oculto no dibuja frames**, así que las transiciones CSS quedan
congeladas en su valor inicial y las capturas fallan. Si vas a medir un color animado,
comprobá antes con `requestAnimationFrame`.

**Un campo que se cae al rehidratar no se queda en la pantalla: se escribe.** El patrón
`tipoVenta: i.tipoVenta || 'unidad'` en el guardado parece defensivo y es lo contrario:
si el campo no llegó hasta ahí, ese `||` lo reemplaza por el default y lo graba. Lo que
era un error de pantalla queda en el documento y ya no hay cómo saber qué era. Cada vez
que un item guardado vuelve a un formulario, el `map` que lo rehidrata tiene que traer
**todos** los campos que alguien va a leer después, no sólo los que se editan.

**Una caché en memoria no es fuente de verdad.** `ventasData` sólo se llena entrando a la
sección Ventas, y encima acotada al mes del filtro; `allProducts`, `insumosData` y
`clientesAuthData` se llenan al entrar a *su* sección. Cualquier decisión importante
—devolver stock, comparar contra el catálogo— que se tome con `X.find(...)` sobre una de
esas listas funciona mientras se prueba (porque el que prueba ya pasó por esa pantalla) y
falla en el uso normal, en silencio y sin error de consola. Si la decisión importa, leé el
documento.

**Cuando la misma cosa se dibuja en varias pantallas, arreglar una no arregla las otras.**
Un item de venta se muestra en el modal, en el listado, en el ticket térmico, en la
factura A4, en el resumen del checkout y en Mis Pedidos: seis renders distintos del mismo
dato. La venta por peso se arregló en el carrito y quedó mal en el resumen del checkout,
que está a dos pantallas de distancia. Antes de dar por cerrado un arreglo de este tipo,
buscá **todos** los lugares (`grep` por `cantidad`, por `precio*`, por `'x'+`).

**Al sacar una función del archivo para una prueba, llevate el `async`.** Los extractores
(`cuerpo()`, `extraer()`) buscan `'function ' + nombre` y arrancan ahí, así que de
`async function foo(){...}` se llevan `function foo(){...}`. Sigue siendo sintaxis válida
y revienta recién al ejecutar, con *"await is only valid in async functions"*. Es la misma
trampa que documenta `check-admin.js`, del otro lado.

**El puerto 5173 lo usa también el server de YERCO.** Por eso `.claude/launch.json`
tiene una segunda entrada, `brotes-dev-5174`.

---

## 6. Brotes y YERCO: qué falta portar, y en qué dirección

Brotes es un clon de YERCO, así que los bugs viven en los dos. Lo que quedó
desalineado después de esta tanda:

**De YERCO a Brotes (hecho):** la etiqueta de ejemplo del editor de comprobantes que
decía "Envío GRATIS" con los envíos apagados (`renderFcePreview` cortaba los
argumentos antes de `tipoEntrega`), y el alta de `clientesAuth` que guardaba el nombre
en blanco teniendo el `displayName` de Google en el mismo objeto.

**De Brotes a YERCO (falta):**

1. **El tope de 80 al partir el `displayName`.** `firestore.rules` exige
   `validString(nombre, 80)` y `validString(apellido, 80)` en el create de
   `clientesAuth`. En YERCO el corte quedó sin tope: un `displayName` largo hace que
   se rechace el alta **entera** y el cliente se queda sin documento.
2. **Que la tienda respete `haceEnvios`.** En Brotes ya está: `app.js` lee
   `config/pedidos` y con `haceEnvios:false` el selector de entrega queda en
   `display:none` y `setCheckoutEntrega('envio')` devuelve `retiro` aunque lo llamen a
   mano. Verificado ejecutando. En YERCO sigue hardcodeado.
3. **Todo lo de las tandas 1 y 3.** En particular las dos que no dan error de consola
   y sólo se ven cuando ya es tarde: el importador dividiendo los precios por mil, y
   las guardas de `descontarStockPedido` decidiendo sobre la carga congelada del
   evento.
4. **Si YERCO también tiene venta por peso**, revisá el total de catálogo de
   `descontarStockPedido`: es el mismo bug del x1000.
5. **La suite de reglas** (`pruebas/reglas-cliente.js` + `npm run test:reglas`). Es
   genérica salvo el mail del dueño y los nombres de colección; es la única forma de
   probar el camino del cliente sin una segunda cuenta de Google.

6. **Toda la tanda 4.** Si YERCO tiene venta por peso, tiene los mismos veintipico de
   lugares: los `map` que rehidratan items sin `tipoVenta`, `gananciaDe`, los tres
   selectores de descuento por renglón, el ticket, la factura A4, los listados, el
   resumen del checkout, `repetirPedido` y Mis Pedidos. La forma rápida de saber si
   está: buscar `subtotalItem` y ver si `esPorPeso` recibe algo que tenga el campo.
7. **La devolución de stock al volver un pedido a pendiente** (`kanbanDrop`), que leía la
   venta de la caché en memoria.
8. **Que el panel muestre la dirección y las notas del pedido web.** En YERCO conviene
   revisarlo aunque no tenga granel: es independiente.
9. **Las dos pruebas de contrato entre archivos** (`t-avisos-pedido.js` y la parte de
   `t-granel-panel.js` que compara `functions/index.js` con `admin.html`). Son las que
   avisan cuando alguien agrega un campo de un lado y se olvida del otro.
10. **El redirect que le mata el `opener` al popup** ← el más urgente, porque rompe el
    login entero. En `authLogin`, sacar `auth/cancelled-popup-request` y
    `auth/popup-closed-by-user` de la lista de `necesitaRedirect` —el primero significa que
    hay otro popup vivo, el segundo en escritorio es la persona cerrándolo— y agregar un
    candado de "un login a la vez". Está explicado en §1g. Cubierto por
    `pruebas/t-login.js`, que también se puede portar entero.
11. **Toda la tanda 5.** Nada de eso depende del granel, así que aplica aunque YERCO no
    tenga venta por peso. Las tres que más plata cuestan:
    - el modal de estado dejando entregar un pedido web **sin registrar la venta** (buscá
      si `aplicarEstadoPedido` mira `ventaId`, y si la guarda del tablero pide el destino
      `'confirmado'` en vez de preguntar por la venta);
    - `costo:0` al abrir y guardar un pedido web, que convierte la ganancia en facturación
      (buscá `costo:i.costo||0`);
    - la conversión a venta recotizando el envío con la tarifa de hoy (buscá si
      `convertirPedidoEnVentaDesdeModal` lee `p.envio` en alguna línea).
    Y las tres baratas: `deleteVenta` sin liberar el pedido, el cupón `(-undefined%)`, y
    `'entregado'` afuera del contador de pedidos confirmados en las estadísticas.

12. **El informe de productos repetidos** (tarjeta *Duplicados* en Productos). YERCO tiene
    el mismo agujero: dos productos con el mismo nombre son dos fichas para el cliente, con
    dos precios y dos stocks, y no hay forma de verlos. Se porta entero: `gruposDuplicados()`,
    el modal, y la prueba `t-duplicados.js`. Reusa `claveProducto()`, que YERCO también tiene.
13. **Que "Volvieron al PDF" filtre por lista.** Las otras tres secciones de la planilla
    filtran por `wpListaId`; esa se quedó afuera y recorre el catálogo entero, así que puede
    ofrecer desocultar productos de otro proveedor que se llamen igual. En YERCO casi no se
    nota porque tiene una sola lista real, pero el defecto está.
14. **El PDF Semanal con la lista elegida en su propio modal** (§1-bis B). En YERCO sigue
    clavado al nombre `'FRUTICOR'` en `openWeeklyPdfModal`, así que si el comercio renombra
    la lista el botón deja de encontrarla. Acá sale de la base.

Una diferencia deliberada: en Brotes el corte del nombre de Google es una función
aparte (`_nombreDesdeGoogle` en `app.js`) y en YERCO quedó en línea. Se hizo para
poder ejecutarla desde las pruebas.

---

## 7. Referencia rápida

| | |
|---|---|
| Proyecto Firebase | `brotesdietetica-2f78e` |
| Proyecto Firebase de YERCO | `yerco-bb620` — **el mismo `gcloud`/`firebase` de esta máquina tiene acceso a los dos**, así que se puede leer YERCO por API sin pedirle nada a nadie |
| Producción | https://brotesdietetica.vercel.app |
| Repo | https://github.com/ObregonJeronimo/brotesdietetica |
| Dueño | `jeroobregon03@gmail.com` — en `config-negocio.js` (`NEGOCIO.mailDuenio`) **y** en `firestore.rules` y `storage.rules`. Las reglas no pueden leer ese archivo: ese literal es la salida de emergencia si `/admins` quedara vacía. **Si cambia el dueño hay que tocar los tres.** |
| Quién entra al panel | colección `/admins` — se maneja desde Configuración → Quién puede entrar |
| Config de envíos y mínimo | `config/pedidos` — lo escribe el panel y lo lee la tienda (`PEDIDOS` en `app.js`) |
| Tope de Storage | 5 GB, con el medidor en la barra lateral |

**Cloud Functions (10):** `notifyTelegramOnNewOrder`, `procesarUsoCupon`,
`rateLimitPedidos`, `sanitizarPedido`, `sincronizarClaimAdmin`,
`aplicarClaimAlIngresar`, `descontarStockPedido`, `sumarUsoStorage`,
`restarUsoStorage`, `recalcularUsoStorage`.

Las tres de pedidos corren en `southamerica-east1`; las dos de Storage en `us-east1`,
que es donde vive el bucket (en otra región el deploy las rechaza).

---

## 8. Lo que se hizo (referencia — no hay que repetirlo)

**Bugs graves cerrados:** el checkout que fallaba en silencio · la ganancia por
cliente que mostraba facturación como margen y aplicaba el descuento dos veces · un
pedido borrado por rate-limit que se llevaba el stock sin dejar rastro · escribir
`20.000` guardaba `20` (en el formulario, en Importar Costos **y ahora en Importar
Nuevos**) · la venta mayorista era imposible · un producto con apóstrofo no se podía
borrar · guardar el Editor Web rompía la portada de un click · volver un pedido a
pendiente borraba la venta sin devolver stock · XSS almacenado · Vercel publicaba el
repo entero con los mails de los admins · la etiqueta de ejemplo prometía envío gratis
con los envíos apagados · los clientes de Google entraban todos sin nombre · el doble
login chocaba contra las reglas · las guardas de `descontarStockPedido` eran
inalcanzables.

**Funcionalidad nueva:** caja y arqueo · estadísticas con calendario · lector de
códigos de barras · atajos de teclado · formatos de papel · administración de admins
desde el panel · carga de stock en tanda · medidor de almacenamiento con tope ·
validación de precios bajo costo del lado del servidor · importación de catálogo con
resumen previo y control de duplicados.

**Costos de Firestore:** la tienda y el panel leían colecciones enteras en cada
visita; guardar un producto releía los 3.000. Todo acotado.

El detalle de cada uno está en los mensajes de commit, que explican el problema antes
que la solución. `git log` es la mejor documentación de este proyecto.
