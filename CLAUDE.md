# CLAUDE.md — Proyecto IMAX CALI

> Este archivo lo lee Claude Code automáticamente al iniciar.
> Contiene el contexto y las reglas de trabajo del proyecto. Mantenerlo actualizado.

---

## Qué es este proyecto

PWA (Progressive Web App) de un solo archivo para la operación de **IMAX CALI**
(venta y servicio de equipos iPhone). Nació como copia de Skadii (SKADIICELL S.A.S.)
y hoy es un proyecto **independiente**. Toda la aplicación vive en **`index.html`**
(~6.470 líneas): HTML + CSS + JavaScript puro, sin framework ni build step.

- **Sin frameworks**: JavaScript vanilla. No hay React, Vue, ni bundlers.
- **Sin compilación**: el archivo se sirve tal cual. No hay `npm build`, no hay `dist/`.
- **Backend = Google Drive + Google Sheets** vía OAuth (Google API JS + GIS).
  Cada documento se guarda como JSON en su carpeta de Drive y se registra en un spreadsheet.
- **Repositorio**: `davidpar146/imax-cali`. Se publica con GitHub Pages en
  **https://davidpar146.github.io/imax-cali/** (se actualiza solo al mergear a `main`).
- **App instalable (Fase 7)**: además de `index.html` el repositorio tiene `manifest.json`, `sw.js` (service worker
  **sin caché a propósito**) e `icons/` (192, 512, maskable, apple-touch, favicon, `logo.png` y `logo-marca.png`). Desde la
  Tanda D salen del **logo oficial "iMax Mobile Technology"** que mandó David el 23/12/2026 (negro `#0f1714` y verdes
  `#61b046` / `#128f55` / `#0a3d26` sobre blanco): `logo.png` es el logo completo con fondo transparente (640 px, 19 KB),
  `logo-marca.png` solo "iMax" (encabezado), los íconos llevan "iMax" sobre blanco y el favicon "iM". Se generan con un
  script de Python (recorte, fondo transparente y paleta con libimagequant solo al generarlos; la app no usa nada de eso).
  Si se cambian los íconos, subir el `?v=N` con que los piden `manifest.json` y el `<head>` (hoy `?v=3`) para que los
  celulares tomen los nuevos.

---

## Independencia respecto a Skadii (muy importante)

- Este proyecto es **IMAX CALI**. Trabajar SOLO en el repositorio `davidpar146/imax-cali`.
  **Nunca** leer, editar ni hacer push al repositorio `davidpar146/Skadii`, ni copiar
  cambios de un proyecto al otro salvo que el usuario lo pida expresamente.
- Las carpetas de Drive (`FOLDER_IDS`, `CONFIG_FILES`) son las de IMAX CALI.
  Nunca poner IDs de carpetas de Skadii.
- Ambas páginas viven en el mismo dominio (`davidpar146.github.io`) y comparten el
  `localStorage` del navegador. Por eso **toda clave de `localStorage` de este proyecto
  lleva el prefijo `imax_`** (p. ej. `imax_spreadsheet_id`). Cualquier clave nueva debe
  llevarlo también, o se mezclarían los datos con Skadii.

---

## Regla de oro

**NO romper lo que ya funciona.** Este es un sistema en producción real.

- Hacer **cambios quirúrgicos y aislados**, no reescrituras.
- Un cambio a la vez; explicar qué se tocó y por qué.
- Preferir **funciones e IDs nuevos con prefijo propio** antes que modificar lógica existente.
- Cuando se reutilice lógica existente (p. ej. la lista de prestadores), **reutilizar los
  helpers compartidos** en lugar de duplicar datos.
- Ante la duda, preguntar antes de editar.

---

## Arquitectura de módulos

La app se organiza por módulos, cada uno con su prefijo de funciones e IDs.
Respetar SIEMPRE el prefijo del módulo al añadir código:

| Módulo               | Prefijo JS / IDs | Qué hace |
|----------------------|------------------|----------|
| Remisiones           | (base) `item-`, `payment-`, `estado-`; `ret…`, `datos…`, `comp…` | Venta: consecutivo, ítems propios/prestados, pagos, fotos, OCR IMEI, código de barras; retoma con selectores y autorización de datos (24/12/2026); comprobante en imagen por WhatsApp (26/12/2026) |
| Mantenimientos       | `mant…`          | **Oculto del menú desde la Tanda D** (no hacen soporte técnico; el equipo en mantenimiento se lleva en Equipos). El código sigue |
| Garantías / Cambios  | `gar…`           | Cambio de equipo, diferencia de precios, autorización por clave |
| Pagar Prestadores    | `prest…`         | Agrupa equipos prestados pendientes y registra pagos; solo el administrador, con su clave (Tanda D); comprobante del pago generado en imagen, sin foto (26/12/2026) |
| Ingresos Pendientes  | `ing…`           | Cobros a empresas financieras |
| Inventario / Gastos  | `inv…`, `gas…`   | Inventario (bajas con aprobación) y Gastos (menú 💸, clave + `registrar_gastos`, totales por categoría) |
| Equipos (inventario de iPhones) | `eq…` | Disponibilidad, rotación, precios de lista; costo solo admin; búsqueda por palabras y 🛒 Vender (Tanda E); ⬇️ Exportar Excel (admin) |
| Buscar Remisión      | `bsq…`           | Índice local de remisiones (IndexedDB `imax_buscar`), búsqueda y detalle (con atajos a Garantía / Anular) |
| Resumen del día      | `res…`           | Cifras de un día o de un rango de fechas, utilidad bruta y ganancia potencial de retomas (24/12/2026); solo el administrador, con su clave (Tanda D) |
| Anular Remisión      | `anul…`          | Anulación completa: verifica, confirma y anula Prestado-/Cobro- sin dinero |
| Ingreso / App instalable | `sesion…`, `pwa…` | Entrar sin pedir la cuenta, Cerrar sesión de Google, 📲 Instalar app |
| Imagen para compartir | `img…`          | Dibuja un comprobante en PNG (canvas, sin librerías) y lo comparte con el menú del celular; lo usan Remisiones, Buscar y Pagar Prestadores (26/12/2026) |

### Convenciones de naming ya en uso
- Selector de prestadores en Remisiones: `prest-chips-list`, `item-prestado-por`, `prestadoresLista` (lista compartida).
- Selector de prestadores en Garantías (equipo que sale): `gar-sale-…` (reutiliza `prestadoresLista`).
- Modales de éxito: `success-modal` (remisiones), `gar-success-modal` (garantías).

---

## Integraciones con Google (puntos sensibles)

- **OAuth**: `gapi` (Google API) + `google.accounts` (GIS). La inicialización está al final
  del script, en `window.addEventListener('load', …)`. No tocar el flujo de auth salvo necesidad.
- **Sesión de Google (token)**: dura ~1 hora. `sesionRegistrarExpiracion()` guarda cuándo vence;
  `sesionRevisar()` (cada 30 s y al volver a la pestaña) muestra el aviso `sesion-aviso` 5 min antes,
  y `sesionRenovar()` renueva con un clic sin recargar. `subirArchivoDrive`/`subirImagenDrive`
  muestran el aviso si Drive responde 401. Cualquier flujo nuevo que llame a Google debe tolerar esto.
  Tanda B: el aviso es ámbar mientras está por vencer y rojo cuando venció (`sesionMostrarAviso(vencida)`), sigue fijo
  arriba con z-index 3000. Sin internet el encabezado dice 📵 "Sin señal" (`updateDriveStatus` → clase `.sin-red`) y
  `sesionPintarRed` (eventos `offline` / `online`) avisa una vez "Puedes seguir llenando" y "✅ Volvió la señal".
- **Ingreso sin fricción (Fase 7, `sesion…`)**: `sesionRegistrarExpiracion` guarda el permiso en `imax_sesion_token`
  (`{token, expira}`) y `sesionRecordarCuenta` el correo en `imax_sesion_correo` (Drive `about`, sirve con el scope de
  Drive). Al abrir, `maybeEnableButtons` llama una vez a `sesionEntrarSolo`: si al permiso le quedan más de 5 min
  (`SESION_MIN_AUTO_MS`) lo comprueba con Drive `about` y entra solo (401/403 → lo olvida; sin internet → botón). Si no,
  `sesionPintarBotonLogin` muestra "Continuar como <correo>" → `handleAuthClick()` pide el permiso con
  `prompt: ''` + `login_hint` (la ventana se cierra sola); sin cuenta recordada o con "Usar otra cuenta"
  (`handleAuthClick(true)`) usa `prompt: 'select_account'`. `sesionRenovar` también manda `login_hint`. Lo que se carga al
  entrar está en `sesionAlEntrar` (una vez por apertura, `sesionDentro`; Tanda C: las 5 cargas independientes van a la vez
  con `Promise.all` y cada una con su `.catch`; después, igual que antes, "✅ Conectado", `borradorRevisarAlEntrar` y
  `colaAlEntrar`, y a los 3 s `libPrecargar`). Al abrir, si `gapi` y `google` ya están, se inician enseguida (si no, el
  reintento de 0,5 s de siempre). Menú → 🚪 `sesionCerrar`: pregunta
  (`valConfirmar`, dice si hay pasos sin subir), borra `imax_sesion_token`, `imax_sesion_correo` y la base `imax_buscar`
  (`sesionBorrarIndiceBuscar`) y recarga. **No** borra la cola (`imax_cola`) ni el borrador, y **no** revoca el permiso en
  Google (eso sacaría a los demás celulares que usan la misma cuenta). El correo de la cuenta se ve en el menú (`menu-cuenta`).
- **App instalable (Fase 7, `pwa…`)**: `<head>` con `manifest.json`, `theme-color`, `apple-touch-icon` y metas de iPhone.
  `pwaRegistrar()` (en el `load`) registra `sw.js` solo en https (en pruebas locales no). `sw.js` solo atiende la apertura
  de la página: la pide con `cache: 'no-cache'` (siempre la versión publicada) y sin internet muestra "Sin conexión";
  Google, fotos y librerías pasan sin tocarse. **Nunca agregarle caché.** Botón 📲 Instalar app (`pwa-btn-instalar-login`
  y `menu-instalar`, `pwaActualizarBotones`): Android con el aviso del navegador (`beforeinstallprompt` →
  `pwaAvisoInstalar`), iPhone con los pasos en `pwa-ios-modal` (z-index 3100, encima del ingreso; avisa que la app
  instalada no ve lo que quedó por subir en Safari: en iPhone guardan sus datos aparte); oculto si ya está
  instalada (`pwaEsInstalada`: `display-mode: standalone` o `navigator.standalone`).
- **Cliente OAuth propio**: `GOOGLE_CLIENT_ID` pertenece al proyecto de Google Cloud **IMAX CALI**
  (ID `imax-cali`), ya no al heredado de Skadii. La app está en modo "Prueba": solo entran los
  correos agregados en Google Auth Platform → Público → Usuarios de prueba (máx. 100). Origen
  autorizado: `https://davidpar146.github.io`.
- **Configuración del negocio (`CONFIG_NEGOCIO`)**: objeto al inicio del script con TODO valor fijo del negocio:
  nombre (`nombre`, `nombreCorto`), logo (`icons/logo.png`: comprobante y pantalla de ingreso, `img.negocio-logo`),
  `logoEncabezado` (`icons/logo-marca.png`, solo "iMax": lo toma `img.header-logo`) y teléfono del comprobante (vacío
  a propósito: David decidió que no va; el WhatsApp ya sale al número del cliente), hojas
  (`hojaRegistro`, `hojaInventario`), carpetas (`carpetas`), archivos (`archivos`), menú de pagos (`mediosPago`,
  lo arma `negocioLlenarMediosPago`), `pagosSoloFoto`, `financieras` (por medio: `empresa`, `plazoDias`, `recargo`,
  `recargoElegible`, `descontable`, `generaCobro`), `plazoCobroPorDefecto`, `prestadoresIniciales` y `accesorios`.
  Las constantes de siempre (`FOLDER_IDS`, `CONFIG_FILES`, `PAGOS_SOLO_FOTO`, `RECARGOS_FIJOS`, `RECARGOS_ELEGIBLES`,
  `RECARGO_DESCONTABLE`, `ING_DIAS_PLAZO`, `EMPRESAS_FINANCIERAS`, `EMPRESAS_NOMBRES`, `ACC_*`, `EQ_ARCHIVO`,
  `PRESTADORES_INICIALES`) se derivan de ahí (`negocioPorMedio`). Los textos "IMAX" de la pantalla salen de
  `.negocio-nombre` / `.negocio-corto` (`negocioAplicarTextos`) o de `CONFIG_NEGOCIO.nombreCorto`. Un %, plazo o
  nombre nuevo se agrega SOLO en `CONFIG_NEGOCIO`. `financieras[medio].empresa` no se cambia: agrupa los cobros
  ya guardados (ADDI se guarda como 'Addi'). Los valores guardados en archivos (`origen: 'imax'`) no se tocan.
- **Carpetas de Drive**: definidas en `CONFIG_NEGOCIO.carpetas` (alias `FOLDER_IDS`). Cada tipo de documento tiene su carpeta.
  No cambiar estos IDs sin confirmar con el usuario; apuntan a carpetas reales en producción.
- **Asesores y permisos**: salen SOLO del archivo de claves (`CONFIG_FILES.clavesAsesores`,
  `CLAVES-ASESORES-V2` en la carpeta principal). No escribir nombres de asesores en el código
  (`ASESORES_FIJOS` queda vacío a propósito).
- **Prestadores**: viven en `PRESTADORES-LISTA.json` (carpeta `prestamosPagos`); se agregan con
  "+ OTRO". `PRESTADORES_INICIALES` (hoy `JHONATAN`, `SIRLEY`, pedido por el usuario) solo
  siembra la lista si ese archivo no existe o está vacío.
- **Guardar remisión**: `guardarDocumento()` se bloquea mientras sube (`remisionGuardando` +
  botón `btn-guardar-remision` con "⏳ Guardando…", restaurado en `finally`) para evitar remisiones
  duplicadas por doble clic. Cualquier botón nuevo que guarde en Drive debe hacer lo mismo.
- **Guardado seguro y cola (Fase 1, prefijo `cola…`)**: orden de `guardarDocumento()`: validar → releer el consecutivo
  (`colaNumeroLibre`, con paginación, cuenta `.json` y `.lock`) → candado `Remision-NNNN.lock` (si aparece un candado
  rival gana el de `createdTime` más antiguo y el otro toma el siguiente) → `Remision-NNNN.json` con `colaSubirPrincipal`
  (si la respuesta se perdió pero el archivo llegó, lo encuentra). **Desde ahí la remisión existe y nunca se guarda
  completa otra vez.** Si el JSON falla sin señal / sesión vencida (`colaErrorDefinitivo` = no), queda en la cola como
  paso `principal` con su número; si Google lo rechaza (400/403/404) no se guarda y se quita el candado. Todo lo demás
  (quitar candado, fotos `remisionPasosFotos`, fila `colaFilaRemision`, `Prestado-`/`Cobro-` de
  `armarPrestadosPendientes`/`armarCobrosPendientes`, inventario `eqRegistrarDesdeRemision(…, true)`) se anota en
  IndexedDB `imax_cola` (almacén `pasos`) con `colaAgregar` y se ejecuta con `colaProcesar`; lo que falla queda con su
  motivo (`colaMotivo`) y se reintenta a los 3 s, `online`, al volver a la app, al entrar (`colaAlEntrar`), al renovar la
  sesión y cada 2 min, con espera 30 s → 10 min (`COLA_ESPERAS_S`). Cada paso revisa antes si ya está en Drive (nombre +
  carpeta) o en la hoja (columna A), así que repetir nunca duplica; `eqRegistrarDesdeRemision`/`eqRegistrarDesdeGarantia`
  saltan lo ya hecho con ese docName. La fila repara la hoja (`colaAsegurarHojaRemisiones`: pestaña perdida, hoja
  borrada o sin permiso). Fotos o cobros repetidos en una remisión llevan `-2`, `-3` en el nombre. Caja azul en el modal
  (`colaPintarCaja` → `success-cola`, `gar-success-cola`), botón flotante `cola-indicador` y lista `cola-modal`; si algo
  lleva más de un día (`COLA_ATRASO_MS`) se avisa al entrar. Los contadores (frecuencia de prestadores, popularidad de
  accesorios) NO van a la cola (sumarían dos veces). Todo flujo nuevo que suba a Drive después de su archivo principal
  debe usar la cola.
- **Rapidez al guardar (Tanda C)**: `guardarDocumento` sigue con el mismo `await colaProcesar({forzar, esperar, grupo})`
  (uno solo por venta), pero la ventana espera como máximo `REM_ESPERA_COLA_MS` (3 s, `Promise.race`). Lo que siga
  subiendo sale en la caja como "⏳ … Subiendo N paso(s)…" (`colaPintarCaja(…, enCurso = true)`, sin "Motivo") y, al
  terminar esa cola, se repinta SOLO si la ventana sigue mostrando esa remisión (`success-doc-number`) y se programa el
  reintento de 3 s si quedó algo. Sin señal / sesión vencida, la caja de siempre sale enseguida. El JSON principal ya
  está en Drive antes de la ventana. Los contadores se calculan antes de `limpiarTodo` y se escriben después de la
  ventana, uno tras otro (`remisionContadores`, cadena `remisionContadoresCadena`). Mantenimientos y Garantías siguen
  esperando toda la cola (Paquete 2).
- **Fotos livianas (Tanda C, `foto…`)**: `seleccionarDeGaleria` guarda la foto original y deja el botón en ✅ enseguida;
  `fotoAligerar` la cambia por la de `fotoReducir` (JPEG, máx. `FOTO_MAX_PX` 1600 px por lado, `FOTO_CALIDAD` 0,82, fondo
  blanco) solo si sigue siendo la misma foto del mismo formulario. `fotoReducir` nunca rechaza: si no abre (HEIC), falla
  o no aliviana, devuelve la original. `abrirCamara` pide `width/height ideal` 1920×1080 para fotos y, si el celular no
  abre así (salvo permiso negado), vuelve a pedir como antes; si la cámara se cerró mientras abría, la apaga
  (`camaraIntento`). `capturarFoto` saca la foto de máx. 1600 px. El OCR (cámara y galería) recibe la imagen sin reducir.
- **Comprobante por WhatsApp (Fase 3, `comp…`)**: el modal de éxito de Remisiones trae encabezado `comp-encabezado`
  (nombre; logo y teléfono de `CONFIG_NEGOCIO.logo` / `.telefono` solo si están definidos, `compPintarEncabezado`) y el
  botón `comp-btn-whatsapp` → `compEnviarWhatsApp()`. `guardarDocumento` copia la remisión en `compUltimaVenta` antes de
  `limpiarTodo` y llama `compPrepararModal()` dentro de try/catch (nunca frena la venta). **Desde el 26/12/2026 (pedido
  de David) el comprobante va como imagen, no como texto** (ver "Comprobante en imagen"). `compArmarMensaje(doc)` (la
  versión en texto, que ya no se envía) recibe una remisión con el formato del JSON de Drive: número, fecha
  en hora de Colombia, cliente, asesor(es), ítems con precio e IMEI (accesorio sin su código, obsequio 🎁), total,
  pagos con recargo (`recFormaLabel`; ADDI con cupo usado), retoma con IMEI, total pagado, recargos aparte, saldo
  pendiente y "¡Gracias por su compra! 🙌". **Nunca** lleva costo, prestador, estado, notas ni NIT.
  `compTelefonoColombia` → `57` + celular de 10 dígitos que empieza por 3; lo usa "💬 Abrir chat del cliente"
  (`comp-btn-chat` → `compAbrirChatCliente` / `compAbrirChat(telefono)`: `wa.me/57…` sin texto; si no es celular
  colombiano avisa y no abre nada). `comp-whatsapp-nota` explica los dos botones.
  Ventana de guardado (Tanda B): título "Remisión #0042 guardada" (`success-doc-number`), caja `.comp-exito-caja` con los
  mismos ids de siempre (`success-fecha`, `-cliente`, `-nit`, `-telefono`, `-asesores`, `success-items`) y los totales
  `success-total-venta`, `success-total` (pagado), `success-recargos-fila` y `success-saldo-fila` (saldo en rojo), que
  pinta `compPintarExito(doc)` desde el JSON guardado (productos con `compDescripcion`: sin código interno; obsequio 🎁;
  IMEI). **Nunca** costo, prestador, estado ni notas. WhatsApp, Abrir chat, su nota y Aceptar van en `.comp-exito-acciones`
  (`position: sticky` al pie: siempre a la vista aunque la venta sea larga). Se conservan el logo (64 px), el
  `.exito-check` oculto y `success-cola`. Garantías muestra "Garantía #0008-02" (`gar-success-doc-number`; el archivo
  sigue `Garantia-0008-02`).
- **Comprobante en imagen (26/12/2026, pedido de David; `img…`, `compBloques`, `prest…Comprobante`)**: en vez del texto por
  `wa.me`, se comparte una imagen PNG de 1080 px de ancho, fondo blanco, sin librerías y **sin emojis** (`imgTexto` quita
  también los que se escriban). Arriba el logo (`CONFIG_NEGOCIO.logo`), el nombre y el teléfono solo si está definido
  (`imgDibujar`; nunca datos de Skadii). `imgCanvas(bloques)` dibuja los bloques (`titulo`, `aviso` = franja roja, `dato`,
  `seccion`, `item`, `linea`, `total`, `nota`); `imgPreparar` la arma **antes del toque** (el menú de compartir solo se abre
  con un toque) y `imgCompartirPreparada` → `imgCompartir`: `navigator.canShare` + `navigator.share({ files: [File PNG] })`;
  si el asesor cierra el menú (`AbortError`) no hace nada más; si el celular no comparte archivos o lo rechaza, la muestra
  en `img-vista-modal` (z-index 2300, encima de las ventanas de éxito) para mantenerla presionada o "⬇️ Descargar imagen"
  (`imgMostrarVista` / `imgCerrarVista`, que libera la imagen). **Remisión** (`compBloques(doc, anulada)`, formato del JSON o
  del índice de Buscar): número, fecha y hora (Colombia), cliente, asesor(es), productos con precio u "Obsequio" e IMEI,
  total, pagado, recargos aparte, saldo si falta, pagos con el recargo que ve el cliente (ADDI con cupo usado; retoma con
  batería e IMEI), autorización de datos y "¡Gracias por su compra!". **Nunca** costo, prestador, estado, notas ni NIT.
  `compImagenPreparar(doc, anulada)` (registro `compImagen`) se llama en `compPrepararModal` y en `bsqAbrirDetalle`;
  `compEnviarWhatsApp(doc, anulada)` comparte `Remision-NNNN.png`. Anulada: franja "ANULADA · Este comprobante ya no es
  válido" y confirmación en `bsqEnviarWhatsApp`. **Pagar Prestadores**: sin botón de foto ni validación (transferencia /
  tarjeta ya no la piden; `prestSoporte` salió de los mapas de fotos). Al confirmar, `prestRegistrarPago` junta en
  `equiposPagados` solo lo que SÍ quedó (archivo con PATCH correcto) y `prestComprobanteGuardar` arma "Comprobante de pago"
  (`prestBloquesComprobante`: fecha y hora, pagado a, método, referencia, registró, equipos con descripción, IMEI,
  remisión / garantía y valor, "Valor de los equipos" si difiere, total pagado y nota). En un pago a medias el total es su
  parte del monto (monto × costo pagado / costo elegido). Comparte `Pago-<prestador>-AAAA-MM-DD.png` (`prestCompartirImagen`,
  botones `prest-exito-compartir` "📲 Enviar comprobante por WhatsApp" y `prest-error-compartir` "📲 Enviar comprobante de
  lo pagado", este solo si algo quedó pagado; estado en `prest-exito-imagen-estado`) y la guarda en Drive en JPEG por la
  cola (paso `imagen`, carpeta `recibosCaja`, `Pago-<prestador>-<ms>-Comprobante.jpg`; el pago guarda `soporte_foto: true`
  y `soporte_archivo`, el formato de siempre). Si no sube, el pago ya quedó: la cola la reintenta y nunca repite el pago.
  Volver a pagar lo que faltó arma su propio comprobante (no hay foto que arrastrar).
- **Buscar Remisión (Fase 4, `bsq…`)**: menú `menu-buscar` → `modulo-buscar`. Índice en IndexedDB **`imax_buscar`** (base
  propia, almacenes `remisiones` por `nombre` y `meta`; no se toca la versión de `imax_cola`). `bsqResumen` guarda cada
  `Remision-NNNN.json` con los mismos nombres de campo pero **sin costo, prestadoPor, estado ni notas de ítem**.
  `bsqSincronizar` (al entrar y con 🔄; una a la vez) lista la carpeta con `modifiedTime` y solo baja lo nuevo o
  modificado (6 a la vez), quita lo que ya no está y marca anuladas por el nombre `Remision-NNNN-ANULACION.json`
  (carpeta `facturas`, y también `remisiones`). Nunca lanza error: sin internet o con la sesión vencida usa lo del
  celular y lo dice en `bsq-estado`. `bsqFiltrar`: número (`3`, `#3`, `remisión 3`), cliente sin tildes (todas las
  palabras), y con 3+ dígitos parte del NIT, teléfono o IMEI (ítems y retomas); máx. 50, más reciente primero. Detalle
  `bsq-detalle-modal` (`bsqAbrirDetalle`, también desde el Resumen) con 📲 Enviar imagen (`bsqEnviarWhatsApp`), 💬 Abrir chat
  (`bsqAbrirChat`) y 📄 Abrir en Drive. Desde el 26/12/2026 el botón también sale en la anulada: la imagen lleva la franja
  roja y antes pregunta con `valConfirmar` (botón rojo). Fechas que se muestran / día de una remisión: `bsqFechaCorta` /
  `bsqDiaDe` (hora de Colombia, sirve para las viejas en UTC).
- **Resumen del día (Fase 4, `res…`)**: menú `menu-resumen` → `modulo-resumen`. Entra con clave y **solo el
  administrador** (Tanda D, decisión de David: `resEntrar` / `resPintarIngreso` usan `esAdministrador`; `ver_resumen` ya
  no basta). Si la lista de asesores termina de cargar después de entrar, no vuelve a pedir la clave. Usa el índice
  de Buscar. `resDatosDelDia(dia)` (sin anuladas): ventas, vendido (`totalItems`), pagado (`totalPaid`; aparte lo que
  está en financieras con `generaCobro`), por cobrar (saldo de clientes), equipos / accesorios / obsequios, recargos,
  por medio y por asesor principal (barras `resHtmlBarras`), lista del día con anuladas tachadas y "Compartir por
  WhatsApp" (`resMensaje`, sin costos). La sesión (`resAsesor`) se cierra con "Salir", al ir a otro módulo
  (`mostrarModulo` llama `resCerrarSesion(true)`) o tras `RES_INACTIVO_MS` (5 min) en segundo plano, y borra lo pintado.
- **Resumen — rango de fechas, utilidad bruta y ganancia potencial (24/12/2026, pedido de David)**: `res-fecha` es "Desde"
  (el id de siempre) y `res-hasta` "Hasta" (`resCambioFecha` mueve el otro si quedan al revés); atajos `.res-atajo`
  (`resRango`: Hoy, Ayer, Esta semana de lunes a hoy, Este mes, Mes pasado; `resRangoDe`, por calendario con `resSumarDias`).
  `resDatosRango(desde, hasta)` hace lo de antes para el rango (`resDatosDelDia(dia)` sigue y la llama) y suma `porPeriodo`
  (por día hasta 31 días, si no por mes: barras "📆 Vendido por…" con `resHtmlBarras(…, true)`, en orden). Un día se ve como
  siempre; un rango dice "Resumen del período" y la lista va plegada. **Utilidad bruta** (`res-utilidad`, lo ya ganado) =
  precio de venta − costo de cada equipo vendido en el rango: propio → costo + costo mantenimiento de su fila en Equipos
  (la que quedó Vendido con esa remisión); prestado → el costo escrito en la remisión; remisiones de antes de la Tanda D →
  el costo que se escribía; venta que sigue en la cola → la fila todavía en stock. Sin costo conocido no entra (se lista
  con el motivo); accesorios aparte (no tienen costo); no descuenta gastos, recargos ni comisiones; no incluye garantías.
  **Ganancia potencial** (`res-potencial`, todavía no es plata) = precio de lista (`eqPrecioDe`) − costo (valor de la retoma
  + mantenimiento) de las retomas recibidas en el rango que siguen sin vender; las ya vendidas (su ganancia ya está en la
  utilidad bruta), sin precio de lista y de baja salen aparte. Costos: `resPintarUtilidad` (async, `resUtilTurno`: el más
  nuevo gana) → `resLeerInventario` (`eqLeerInventario(false)`, cada `RES_INV_VIGENCIA_MS` 2 min o con 🔄) y
  `resCalcularUtilidad`, que solo abre las remisiones con equipos que el inventario no explica (`resLeerRemision` con
  `bsqDescargar`, 6 a la vez; caché `resRemCache` con solo `{estado, costo}` por ítem). **Los costos nunca van al índice de
  Buscar** y `resCerrarSesion` borra la caché. El mensaje de WhatsApp (`resMensaje`) dice el rango y no lleva costos ni utilidad.
- **Anulación completa (Fase 5, `anul…`)**: `procesarAnulacion()` (botón `anul-btn-anular`, bloqueado con `anulGuardando`)
  valida asesor / número / motivo / clave, no deja anular si la remisión tiene pasos en la cola, y con `anulRevisar` lee
  Drive: si no existe `Remision-NNNN.json` marca el campo; si ya hay `Remision-NNNN-ANULACION.json` (facturas o remisiones)
  dice cuándo se anuló. Pide confirmar con `valConfirmar` (`anulHtmlConfirmar`: cliente, total, fecha, asesor, productos,
  qué se anula, qué no se toca y retomas; sin costos). Luego, en este orden: `Remision-NNNN-ANULACION.json` en facturas
  con `colaSubirPrincipal` (campos de siempre + `cliente`, `totalVenta`, `fechaRemision`, `relacionadosAnulados`,
  `conDineroSinTocar`, `retomasPorRevisar`) → los `Prestado-`/`Cobro-` de esa remisión (`doc.remision` igual) que están
  `pendiente` y SIN dinero (`anulTieneDinero`: pagos, equipos pagados, abonos, estado pagado / recibido / parcial) pasan a
  `estado: 'anulado'` + `anulacion {documento, fecha, asesor, motivo}` por la cola (paso `anular_relacionado` →
  `anulMarcarAnulado`, que relee el archivo y no escribe si ya recibió dinero, ya está anulado o no existe) → fila en la
  hoja (`agregarAnulacionExcel`) → `eqRevertirAnulacion`. Los que tienen dinero y las retomas NO se tocan: se listan
  para revisar a mano en `anul-resultado-modal`. Prestadores (solo `pendiente`) e Ingresos (`ingEstaAbierto`) ignoran
  lo `anulado`. **Solo el administrador anula** (Tanda D, decisión de David): la lista `anulacion-asesor`
  (`actualizarDropdownAsesores`) trae solo a quien `esAdministrador(n)` (= `tienePermiso(n, 'administrador')`) y
  `procesarAnulacion` lo vuelve a revisar después de la clave; `anular_remisiones` solo ya no basta.
- **Remisión — que nada quede sin agregar (Tanda B, `remision…`)**: `guardarDocumento` llama `remisionSinAgregar()`
  (ítem en edición sin actualizar, dispositivo escrito, accesorio elegido `accSeleccionado`, pago con medio elegido) y,
  si hay algo, pregunta con `valConfirmar` "📝 Quedó algo sin agregar" (Guardar sin él / Revisar, que marca el campo);
  nunca bloquea. Si no hay ítems o pagos pero hay uno escrito, dice "Todavía no está en la venta…". `agregarItem`
  pregunta (y deja seguir) con precio $ 0, IMEI ya en la venta (otro ítem que no sea el que se edita) y prestado sin
  costo. "Otro" medio pide "¿Cuál medio?" (`payment-reference`, va en `reference`; el comprobante dice "Otro (Nequi)").
  Botón `payment-usar-saldo` ("Falta $X · usar", `remisionPintarUsarSaldo` / `remisionUsarSaldo`; no en Retoma ni en
  ADDI con cupo completo; el monto nunca se llena solo). `btn-descartar-remision` → `remisionDescartar()`: pregunta en
  rojo con el resumen y limpia con `limpiarTodo` (borra también el borrador); no hace nada mientras se guarda.
  `limpiarTodo` limpia además los formularios de ítem y de pago (`limpiarFormularioItem` / `limpiarFormularioPago`).
- **Borrador de remisión (`borrador…`)**: el formulario se guarda en IndexedDB (`imax_cola`, almacén `borradores`, id
  `remision`) 0,8 s después de cada cambio (`borradorProgramar`, llamado desde `actualizarListaItems/Pagos/Colaboradores`
  y los eventos de `main-content`). Al entrar, `borradorRevisarAlEntrar` ofrece Recuperar / Descartar (`borrador-aviso`);
  mientras se ofrece no se sobrescribe. Se borra solo cuando el formulario queda vacío (al guardar o limpiar).
- **Retoma estandarizada (24/12/2026, pedido de David, `ret…`)**: en vez del texto libre, la retoma se elige con
  `retoma-modelo` (select agrupado por generación, `retPrepararSelector` al elegir Retoma) → chips `<button>` de capacidad
  (`retoma-capacidad-chips`, estado `retCapacidad`) y de color (`retoma-color-chips` con punto de color `eqPuntoColor` y
  "✏️ Otro" → `retoma-color-otro`; estado `retColor`, `RET_OTRO`) → `retoma-bateria` (desde el 24/12/2026 se escribe con
  el teclado de números, pedido de David: solo cifras, de 1 a 100, se guarda "89%"; botón `retoma-bateria-nose` "No se ve"
  → `retBateriaNoSeVe` / estado `retBateriaNoSe`, que se quita al escribir un número, `retBateriaEscrita`). Catálogo en `CONFIG_NEGOCIO.retomaModelos` (modelo, capacidades, colores con los nombres del
  inventario; del más nuevo al más viejo; un modelo nuevo se agrega ahí) más lo que ya tienen `eqEquipos` / `eqPrecios`
  (`retModelos`); sin capacidades o colores conocidos usa `retomaCapacidades` / `retomaColores`. Al cambiar de modelo se
  conserva lo que exista en el nuevo (`retModeloCambio`). "✏️ Otro equipo" muestra `retoma-descripcion` (texto, obligatorio)
  y no pide capacidad ni color; batería opcional. `agregarPago` valida en orden (modelo, capacidad, color, batería, IMEI) y
  guarda en `retomaItem` además `modelo`, `capacidad`, `color`, `bateria` ('' en Otro equipo); `descripcion` se arma sola
  ("iPhone 13 Pro 256 GB Azul", `retLeer`), así que todo lo que ya leía `descripcion` sigue igual. `retoma-resumen` muestra lo
  elegido. `retLimpiar` (desde `limpiarFormularioPago`). `eqRegistrarDesdeRemision` usa esos campos tal cual (sin
  "⚠️ Revisar modelo") y la batería (también al volver un equipo que ya estuvo); las remisiones viejas se siguen leyendo
  del texto. La batería sale en la tarjeta del pago, el comprobante por WhatsApp y Buscar (`bsqResumen` copia los campos).
- **Autorización de datos personales (24/12/2026, pedido de David, `datos…`)**: tarjeta `datos-card` justo antes de Guardar
  con la pregunta y los derechos de `CONFIG_NEGOCIO.autorizacionDatos` (`pregunta`, `derechos`, `{negocio}` = nombre,
  `version`; Ley 1581 de 2012, fines contables) y los botones `datos-btn-si` / `datos-btn-no` (`datosElegir`, estado
  `datosAutoriza` 'si' | 'no' | null, `datosPintar`). `guardarDocumento` no guarda sin respuesta (marca `datos-opciones`,
  después de ítems y pagos); con "No" guarda igual. La remisión guarda `autorizacionDatos: { autoriza, respuesta, fecha,
  asesor, version, texto }` (`datosRegistro`: prueba de lo que se le preguntó). Se reinicia en `limpiarTodo`, va en el
  borrador, sale en el comprobante por WhatsApp ("🔐 Autorizó / No autorizó…") y en el detalle de Buscar. No va en la hoja
  de ventas (no se cambian sus columnas). Si se cambia el texto, subir `version`.
- **Mantenimientos / Bajas / Garantías — número libre**: `mantGuardar` e `invGuardarSolicitud` releen el último número en
  Drive (`colaNumeroLibre`) antes de guardar (Bajas: bloqueo `invGuardando` + `inv-btn-enviar`); Garantías usa el
  siguiente sufijo libre (`garSiguienteSufijo`: -01, -02…, antes siempre -01) y se bloquea con `garGuardando`. Después
  de su JSON, fotos, `Prestado-` de garantía e inventario de garantía van por la cola.
- **Mantenimientos / Garantías — qué falta (Tanda B)**: `mantGuardar` y `garSolicitarAutorizacion` (ahora async) marcan
  campo por campo con `valMarcarCampo`, en el orden de la pantalla, y preguntan con `valConfirmarImei` por el IMEI. Firma:
  se pregunta, no se exige (`mantFirmaConTrazo` / `garFirmaConTrazo`, en true al trazar y en false al limpiar; equipo de
  IMAX no la pide). Mantenimiento con estado Entregado / No reparado al ingresar: pregunta "¿El equipo ya sale?" (marca
  `mant-estado-grupo`); los 4 estados siguen en el ingreso (quitarlos es decisión de David).
  Garantías — buscar la remisión (`garBuscarRemision`): revisa `fileResp.ok` (401 → aviso de sesión), lee a la vez si
  hay `Remision-NNNN-ANULACION.json` (`garBuscarAnulacion`: remisiones y facturas; avisa, no bloquea) y toma solo ítems
  que no son accesorio y tienen IMEI: uno → lo llena (`garLlenarEquipo`); varios → un botón por equipo
  (`.gar-equipo-btn` con `data-idx` → `garElegirEquipo`), sin costo. Lo llenado por una búsqueda anterior se borra
  (`garEquipoAutollenado`, que `garLimpiarFormulario` reinicia).
- **Protecciones (Fase 2)** — reglas para TODO código nuevo:
  - Texto escrito por personas (cliente, descripción, notas, nombres, archivos de Drive) que se pinta con `innerHTML`
    pasa por `escHtml()` (`mantEsc` es un alias); un valor dentro de `onclick="fn(…)"` va con `jsArg()` (sin comillas
    alrededor), o mejor en `data-*`. Nombres de prestador en ids / onclick de Pagar Prestadores: `prestCodNombre()`.
  - Filas a Sheets con `USER_ENTERED` pasan cada celda por `celdaTexto()` (antepone `'` a lo que empieza por = + - @ o
    son solo dígitos: IMEI, NIT, teléfono quedan como texto y no hay fórmulas). Con `RAW` no hace falta.
  - Fechas que se guardan: `fechaLocalISO()` (hora de Colombia con `-05:00`), nunca `new Date().toISOString()` (UTC: después
    de las 7 p. m. quedaba con fecha del día siguiente). Fecha por defecto de un `<input type="date">`: `fechaLocalDia()`.
    Para mostrar una fecha guardada usar `formatearFechaCorta()`, no `.slice(0,10)` (los registros viejos están en UTC).
  - Librerías externas con versión exacta + `integrity` (SRI) + `crossorigin="anonymous"`: `html5-qrcode@2.3.8` y
    `tesseract.js@5.1.1`. Si se cambia la versión, recalcular el hash (sha384) del archivo exacto. Desde la Tanda C ya no
    van en el `<head>`: están en `LIBS` y las carga `libCargar('qr' | 'ocr')` al usar el escáner / OCR (una sola promesa
    por librería; si falla, el siguiente uso reintenta; `LIB_ESPERA_MS` 20 s) y `libPrecargar` 3 s después de entrar. Si
    no cargan, `libMensajeError` dice "📵 No se pudo cargar el escáner…" y se puede escribir el IMEI a mano. El escáner
    muestra "⏳ Cargando el escáner…" (`.lib-cargando`) y no enciende la cámara si se cerró mientras cargaba
    (`escanerIntento`).
  - Reescribir un archivo existente de Drive (PATCH): releerlo justo antes (`resp.ok`, que sea del `tipo` esperado y que
    siga en el estado esperado), revisar la respuesta del PATCH y bloquear el botón mientras escribe. Así lo hacen
    `mantGuardarNovedad` (`mantNovedadGuardando`; si otro celular agregó una novedad, pregunta; fotos de soporte por la
    cola, desde la 2.ª novedad con `-N` en el nombre), `invProcesarDecision` (`invDecidiendo`; si ya fue decidida no la
    toca), `prestConfirmarPago` e `ingAplicarPago`. La lista compartida de prestadores se fusiona con la de Drive antes de
    guardarse (`prestadoresFusionarConDrive`) para no borrar lo que agregó otro celular.
  - Validación (`val…`): `valMarcarCampo(id, mensaje)` dice qué falta, lo pinta en rojo (`.val-error`), lo escribe debajo
    del campo (`.val-msg` con `data-val-de`, vía `valPonerMensaje`: con `textContent`, después de la fila flex/grid del
    campo, uno por campo; se quita junto con `.val-error`) y lleva la pantalla hasta él; `valConfirmar(titulo, html, si,
    no, peligro)` → Promise<boolean> (modal `val-confirm-modal`) para preguntar sin bloquear; con `peligro = true` el
    botón "Sí" sale rojo (`.btn-danger`; lo usan la anulación, cerrar sesión, quitar categoría y quitar un pago con
    fotos) y se reinicia en cada llamada. `agregarPago` / `agregarItem` marcan el campo que falta (método, monto, valor
    de la retoma, foto, recargo, prestador) en vez de un toast suelto. `eliminarPago` pregunta si el pago tiene fotos o
    es retoma. `guardarDocumento` marca asesor / cliente / NIT / teléfono / ítems / pagos y, si los pagos no cuadran,
    pregunta "Falta $X" / "Los pagos superan…". IMEI de ítems y retomas (`agregarItem` / `agregarPago`, ahora async):
    se guardan sin espacios y si no tienen 15 dígitos o no pasan Luhn (`valImeiProblema`) se pregunta y se deja seguir.
    El OCR (`extraerIMEI`) toma el IMEI principal y usa solo lo que va antes de "IMEI2" en cada línea.
    Escáner y OCR (Tanda B): siempre dejan lo leído en el campo; `valMensajeLectura(texto, prefijo)` arma el aviso
    (✅ si es un IMEI válido; si no, "⚠️ Leí «…»: no parece un IMEI… Si es el serial, está bien"). Nunca rechaza seriales.
  - Teclados (Tanda B): montos con `inputmode="numeric" autocomplete="off"` (siguen `type="text"`: se formatean con
    puntos). Nombres y series sin autocorrector. Enter en `gar-remision-numero` busca.
  - Teclado de números primero, con cambio a letras (Tanda D, decisión de David, `teclado…`): `nit`, `item-imei`,
    `retoma-imei`, `gar-entra-imei`, `gar-sale-imei` e `inv-imei` abren con `inputmode="numeric"` (siguen `type="text"`)
    y llevan al lado un botón `.teclado-btn` (`data-teclado-de`) "ABC" → `tecladoAlternar(id)` cambia a letras (serie de
    un iPad, NIT con guion, pasaporte; el botón dice "123" y devuelve los números) y re-enfoca el campo en el mismo toque.
    Cada limpieza vuelve a números (`tecladoReiniciar([...])` en `limpiarFormularioItem`, `limpiarFormularioPago`,
    `limpiarTodo`, `garLimpiarFormulario`, `invLimpiarSolicitud`). Teléfono sigue `type="tel"`; cliente y Mantenimientos igual.
- **Medios de pago en ventas**: Efectivo, Bancolombia, Datáfono, Banco de Bogotá, ADDI, Retoma, Otro.
  Bancolombia / Datáfono / Banco de Bogotá / ADDI (`PAGOS_SOLO_FOTO`) piden solo la foto del
  comprobante (sin referencia). Recargos: ADDI 17% fijo; Banco de Bogotá 6% fijo; Datáfono 5% o 6% que elige el asesor
  (`RECARGOS_ELEGIBLES`). ADDI tiene además la forma "➖ Descontado del cupo (cupo completo)"
  (`RECARGO_DESCONTABLE`, forma `descontado`): el monto digitado es el cupo, se resta el 17% y
  `payment.amount` = abono real (cupo − recargo); se guarda `cupoUsado`.
  Esos 4 crean cobro pendiente en Ingresos (`EMPRESAS_FINANCIERAS`) por el
  valor base sin recargo, con plazo de 7 días (`ING_DIAS_PLAZO`); el cobro guarda `metodo` y se
  agrupa con `ingClaveEmpresa()`. Transferencia, Tarjeta, Crédito BdB, Coordinadora, Gora y E-Credit
  salieron del menú pero su lógica queda para leer pagos antiguos.
- **Mantenimientos — origen del equipo**: al iniciar se elige `mantSetOrigen('imax' | 'cliente')`.
  IMAX oculta los datos y la firma del cliente (`mant-card-cliente`, `mant-card-firma`) y guarda
  `origen: 'imax'`, `cliente.nombre: 'IMAX CALI'`, `firma_cliente: null`. Todo el formulario está en
  `mant-form-cuerpo` (oculto hasta elegir). El botón Guardar se bloquea mientras sube (`mantGuardando`).
- **Mantenimientos — lista**: `mantAgruparLista()` separa En mantenimiento (abiertos sin novedades),
  Con novedad (abiertos con novedades), Finalizados de los últimos `MANT_DIAS_FINALIZADOS` (7) días
  y Finalizados anteriores. La fecha de cierre la da `mantFechaCierre()`.
  `mantQuitarDuplicados()` muestra una sola copia por número (no toca Drive). Presentación estilo
  Ingresos Pendientes: tarjetas resumen + un grupo por tarjeta que se contrae/expande
  (`mantRenderGrupo`, `mantToggleGrupo`, estado en `mantGruposAbiertos`). Cada ítem tiene
  "🔎 Detalle" (`mantVerDetalle` → modal `mant-detalle-modal` con Ingreso / Novedades / Salida y fotos
  vía `mantDetalleCargarFotos`). La consulta solo trae JSON `Mantenimiento-NNNN.json`.
- **Equipos (inventario de iPhones, `eq…`)**: vive en la hoja de Google `INVENTARIO-EQUIPOS-IMAX`
  (carpeta principal; se crea sola) con pestañas Equipos (columnas `EQ_COLUMNAS`), Movimientos y
  Precios. Se escribe siempre con `valueInputOption: 'RAW'` (el IMEI debe quedar como texto) y cada
  fila se ubica por IMEI (`eqImeisActuales`) antes de actualizar. Estados `EQ_ESTADOS`; los asesores
  solo ven Disponible y En mantenimiento; el admin (clave + permiso administrador, `eqAutenticar`) ve
  todo, el costo y edita. La carga del Excel del sistema anterior (`eqImportarExcel`) lo sube
  convertido a hoja de Google temporal (sin librerías), lo interpreta con `eqParsearEquipo`, agrega
  solo IMEIs nuevos y omite prestados y no iPhone. Acepta el Excel del programa tal cual: tampoco agrega IMEIs nuevos
  que vengan Vendido / De baja (no son inventario) ni el IMEI corregido de un equipo que ya está (`eqImeiCorregidoDe`:
  un solo dígito distinto, mismo modelo, el viejo ya no viene en el Excel); ese lo corrige la revisión de Disponibles. Rotación desde "Fecha ingreso": 🟢 ≤15, 🟡 16–30,
  🔴 >30 días. La carga de Excel es solo el punto de partida y nunca sobreescribe. Única excepción:
  `eqCorregirCostosX100()` repara Costo / Costo mantenimiento de un IMEI ya cargado cuando el valor de la hoja es
  exactamente 100 veces el del Excel (error de la primera carga, que leyó "500,000.00" como 50.000.000); los montos
  se leen siempre con `eqParsearMonto()`, nunca con `parsearValor()`. Deja un movimiento "Costo corregido".
- **Equipos — vista en cajas**: `eqRender()` arma secciones por generación (`eqGeneracion`, `eqRenderGeneracion`)
  con una caja por modelo + capacidad (`eqRenderGrupo`, clave `eqClaveCaja` = `"modelo|capacidad"`): unidades,
  precio de lista, colores (`eqHtmlColores`) y franja de rotación 🟢🟡🔴. Al tocarla se abre debajo de su fila un
  panel con los equipos (`eqRenderEquipo`); solo una abierta a la vez (`eqToggleGrupo`, estado en `eqGruposAbiertos`).
  Lo abierto solo se recalcula si cambia búsqueda / filtro / modo (`eqVistaFirma`); al buscar se abren solas si
  quedan ≤ `EQ_AUTOABRIR` (4) cajas. Botones con la clave / IMEI en `data-*` (nunca comillas dentro de `onclick`).
  CSS con prefijo `eq-` al final del `<style>`. El asesor nunca ve costo, margen ni costo promedio.
- **Equipos — cotejar conteo / revisar Disponibles** (solo admin): con un conteo de la tienda o con el Excel completo
  del programa. Entra por el botón `eq-btn-conteo` (`eqCotejarConteo`, sube el archivo con `eqLeerExcelSubido`) o por
  el botón "📋 Revisar los Disponibles con este mismo Excel" del resultado de Cargar Excel (`eqCotejarUltimoExcel`,
  usa `eqUltimoExcel` sin volver a subirlo); ambos van a `eqAbrirCotejo(todos)`. Solo mira el estado **Disponible**:
  `eqCompararConteo(contados, equipos, todos)` propone Disponible en el Excel con otro estado → Disponible (Vendido /
  De baja salen sin marcar), Disponible en la app que no viene Disponible → Por revisar (dice qué estado trae el Excel;
  si son más de 10 y más del 20 % de los Disponibles, el archivo está incompleto: salen sin marcar y con aviso), e IMEI
  corregido (`eqImeiCorregidoDe`, dos IMEI válidos nunca difieren en un dígito) → corrige el IMEI y pasa a Disponible
  solo si en el Excel lo está. Los Disponibles que no están solo se listan. Nada se escribe hasta "Aplicar"
  (`eqAplicarConteo`), que relee la hoja y salta lo que cambió de estado mientras se revisaba. Deja movimientos.
- **Equipos — deshacer un conteo** (solo admin): el botón `eq-btn-deshacer-conteo` ("↩️ Deshacer conteo") solo aparece
  si hay equipos en Por revisar cuyo "Último movimiento" sigue siendo el del conteo (`EQ_MOV_CONTEO_REVISAR`; lo
  muestra/oculta `eqActualizarBotonDeshacer()` desde `eqRender`). `eqAbrirDeshacerConteo` relee la hoja y lista esos
  equipos por día del conteo (modal `eq-deshacer-modal`, todos marcados, casilla "Todos"); `eqAplicarDeshacerConteo`
  relee otra vez, salta lo que tuvo otro movimiento, los devuelve a Disponible, quita la nota "No apareció en el conteo
  del …" (`eqQuitarNota`) y deja movimiento "Se deshizo el conteo del …". Nació por el conteo del 15/12/2026, aplicado
  con un archivo de equipos nuevos: pasó 124 Disponibles a Por revisar.
- **Equipos — ⬇️ Exportar Excel** (solo admin, pedido de David del 24/12/2026, `eqExp…`): botón `eq-btn-exportar` junto a
  Cargar Excel → `eqExportarExcel()` (bloqueo `eqExportando`; relee la hoja con `eqLeerInventario(false)` y, si no puede,
  usa lo de pantalla y lo dice). Arma un `.xlsx` real **sin librerías** (`eqExpXlsx` → XML de Office; `eqExpZip` comprime
  con `CompressionStream('deflate-raw')` y, si el navegador no sabe, lo guarda sin comprimir). Hojas (`eqExpArmarHojas`):
  **Equipos** (todos, orden estado → modelo; IMEI como texto, fechas y pesos como número, filtros y encabezado fijo;
  costo, costo total y "Margen a lista" igual que en pantalla), **Disponibles por modelo** (unidades, colores, precio,
  costo, más de 30 días y fila Total) y **Lista de precios**. Nombre `Inventario-Equipos-IMAX-AAAA-MM-DD.xlsx`. iPhone:
  `valConfirmar` "📤 Guardar o compartir" → `navigator.share` (necesita un toque nuevo); lo demás descarga. Lleva costos:
  nunca mostrárselo al asesor. No es el formato de Cargar Excel (ese es el del programa anterior).
- **Equipos ← Remisiones (Fase 2)**: al guardar una remisión, `eqRegistrarDesdeRemision()` (después de
  `registrarCobrosPendientes`) pasa a **Vendido** cada ítem propio con IMEI (fecha, `Vendido en Remision-NNNN`,
  precio, remisión) y mete cada **retoma** de iPhone como **Por revisar** con costo = valor de la retoma (si el
  IMEI ya existía, empieza un ciclo nuevo). Prestados y accesorios no se tocan; IMEIs que no están se anotan
  solo en Movimientos. `procesarAnulacion` llama a `eqRevertirAnulacion()`: lo vendido en esa remisión vuelve a
  Disponible y sus retomas quedan con nota para verificar. Ambos atrapan su error y solo avisan: la remisión
  nunca se frena por el inventario (al guardar, la cola llama a `eqRegistrarDesdeRemision` con `lanzarError` para
  reintentarlo si falla). Si la hoja de inventario no existe, no hacen nada. En el formulario de ítem,
  `eqRemisionImeiCambio()` muestra el aviso `eq-rem-imei-info` (equipo, estado, precio de lista; sin costo) y
  autocompleta la descripción vacía si está Disponible; el escáner/OCR disparan el evento `input` para lo mismo.
  Si está Disponible y no se ha elegido estado (ni se edita un ítem), marca 🏢 Propio (Tanda B). El precio de lista sale
  solo como "(referencia)": nunca se pone en `item-valor` (precio automático: decisión de David).
  Movimientos guarda como usuario al asesor de la remisión.
- **Equipos ← Mantenimientos y Garantías (Fase 3)**: todo pasa por `eqActualizarInventario()` (lee la hoja,
  escribe en RAW, nunca lanza error: solo avisa). `eqRegistrarDesdeMantenimiento()` solo actúa con
  `origen: 'imax'`: al ingresar → En mantenimiento; al cerrar con novedad `entregado` → Disponible y
  `no_reparado` → Por revisar (solo si estaba En mantenimiento); el precio final del cierre se suma a
  Costo mantenimiento. Novedades intermedias no cambian nada. Un equipo Vendido / De baja no se revive (solo nota).
  `eqRegistrarDesdeGarantia()` (tras `mostrarExitoGarantia`): el equipo que SALE propio → Vendido (remisión =
  `Garantia-…`); el prestado no se toca. El que ENTRA según `destino`: inventario → Por revisar (conserva su
  costo; si no estaba y es iPhone se agrega con costo = precio reconocido), proveedor / pérdida → De baja.
  Usuario en Movimientos: asesor del mantenimiento / quien autorizó la garantía.
- **Catálogo de accesorios**: `ACCESORIOS_CATALOGO` / `ACC_CATEGORIAS` (solo lo usa Remisiones).
  Los precios no van en el catálogo; se digitan en cada venta.
  El archivo se busca **por nombre** (`CLAVES-ASESORES…`, el más reciente) en la carpeta principal
  con `clavesBuscarArchivoId()`, porque al resubirlo a Drive cambia de ID; el ID de
  `CONFIG_FILES` es solo respaldo. `clavesParsear()` tolera comas faltantes/sobrantes.
- **Subida de archivos**: helpers `subirArchivoDrive(...)` y `subirImagenDrive(...)`.
- **Registro en Sheets**: `agregarFilaExcel(...)`. `verificarOCrearSpreadsheet` (Tanda C) hace una sola revisión a la vez
  (`hojaVerificando` → `hojaVerificarOCrear`) y solo olvida la hoja y crea otra cuando Google responde 403 / 404; sin
  señal, 401 o 5xx deja la misma (antes creaba una nueva cada vez). No se busca por nombre ni se fija el ID (decisión de David).
- **Lecturas que sobraban (Tanda C)**: `invCargarSolicitudes` pide a Drive sin las fotos (`mimeType != 'image/jpeg'`);
  `bsqSincronizar` baja primero las remisiones más nuevas (por número); `obtenerConsecutivos` usa `colaNumeroLibre` (el
  número en pantalla es el mismo que usará el guardado: todas las páginas, `.json` y `.lock`).
- **Decisiones de David del 23/12/2026 (Tanda D)**:
  - **Costo solo en prestados**: el campo `item-costo` va dentro de `item-costo-group` (oculto); `setEstado` lo muestra
    solo con 🤝 Prestado y `limpiarFormularioItem` lo oculta. `agregarItem` guarda `costo: 0` en los propios aunque haya
    algo escrito (la columna de costo de la hoja queda en 0 para ellos). El costo del inventario sigue en Equipos (admin).
  - **Mantenimientos fuera del menú**: `menu-mantenimientos` y su rótulo "Servicio" con `display:none` (no hacen soporte
    técnico; el equipo en mantenimiento se lleva desde Equipos). Todo el código `mant…` y lo guardado en Drive siguen;
    para volver a mostrarlo basta quitar esos dos `display:none`. El ingreso dice "Remisiones, garantías e inventario".
  - **Pagar Prestadores solo del administrador**: `prest-ingreso` (lista `prest-auth-asesor` solo con `esAdministrador`;
    si hay uno, ya elegido; Enter en la clave entra) → `prestEntrar` → `prest-panel` (todo lo de siempre, más
    "👤 nombre" y 🔒 Salir) y carga los prestados. `prestCerrarSesion` (Salir, otro módulo vía `mostrarModulo`, o
    `PREST_INACTIVO_MS` 5 min en segundo plano) borra lo pintado y la selección; mientras `prestPagando` no corta el
    pago (`prestCerrarPendiente`: cierra al terminar). Cada pago guarda `registrado_por` (el administrador).
  - Precio de lista, hoja de ventas, medios de pago de Mantenimientos / Garantías y préstamos con Skadii: sin cambios.
- **Paquete 2 sin riesgo (Tanda E, 23/12/2026)**:
  - **Equipos — búsqueda por palabras**: `eqRender` exige que estén todas las palabras, en cualquier orden, sin tildes ni
    mayúsculas, y "256gb" = "256 GB" (`eqTextoBusqueda`, sobre `bsqNormalizar`). `q` sigue siendo lo escrito (aviso y
    `eqVistaFirma`).
  - **Equipos — 🛒 Vender** (`.eq-u-vender`, solo en unidades Disponible, IMEI en `data-imei`) → `eqVender(imei)`: va a
    Remisiones con IMEI, descripción (`eqNombre`) y 🏢 Propio (siempre: es de la tienda), dispara `input` en `item-imei` (aviso del inventario) y lleva
    la vista al precio, que **no** se llena (decisión de David). Si había otro ítem a medio agregar pregunta
    (`valConfirmar`) y lo limpia; si el equipo ya no está Disponible, solo avisa.
  - **Equipos — historial solo para el administrador**: `eqCargar` llama `eqLeerInventario(!!eqAdmin)` (el asesor no baja
    la pestaña Movimientos). `eqAbrirEquipo` pinta con `eqPintarHistorial` y, si `eqMovimientosEn < eqCargadoEn`, lee
    solo Movimientos (`eqLeerMovimientos`) y repinta. Las demás llamadas a `eqLeerInventario()` siguen trayéndolo.
  - **Buscar — atajos**: en `bsq-detalle-modal`, `bsq-detalle-atajos` (oculto si está anulada): 🔄 Garantía
    (`bsqIrGarantia`: si en Garantías hay otra remisión abierta, pregunta; luego `gar-remision-numero` + `garBuscarRemision`)
    y ❌ Anular (`bsqIrAnular`: abre `anulacion-modal` con el número; la anulación sigue pidiendo administrador y clave).
  - **Borrador**: `borradorRevisarAlEntrar` ofrece el borrador guardado aunque se haya escrito durante la carga, con la
    línea "⚠️ Recuperar reemplaza lo que escribiste ahora" (`.borrador-reemplaza`); mientras se ofrece no se sobrescribe.
  - **Fotos**: si un pago se agregó antes de que `fotoAligerar` terminara, la foto liviana reemplaza también la original
    dentro de ese pago (`currentPayments`, misma foto exacta). `agregarPago` no cambió.
  - **Cola**: con pasos por subir, `colaActualizarIndicador` pone `body.cola-con-indicador` (más espacio abajo: el botón
    flotante ya no tapa Guardar). `colaPedirPersistencia()` (al inicio de `colaAlEntrar`) pide `navigator.storage.persist()`
    una vez para que el navegador no borre la cola ni el borrador; no se pide en Firefox (allí pregunta) y nunca frena.
  - Quedan para después (necesitan decisión o un celular real): caché de JSON, tope de espera en Garantías / Gastos /
    Bajas, escáner y OCR, comprobante de Garantía por WhatsApp, firma liviana, zoom, barra fija con Guardar, candado de
    Mantenimientos (módulo oculto), chips como `<button>`, claves `type="text"`. Lista completa en el plan de la evaluación.
- **Pagar Prestadores — pago por equipo**: `prestConfirmarPago` relee cada `Prestado-…`, verifica que siga
  `pendiente` y que el equipo (posición `_idx`, mismo IMEI y descripción) no esté pagado, y marca SOLO los equipos
  elegidos (`pagado: true`, `fecha_pago`). Cada pago se agrega a `pagos[]` (`monto` = costo de los equipos de ese
  archivo, `monto_lote` = lo digitado, `equipos[]`). El archivo pasa a `pagado` (y guarda también `pago`, por
  compatibilidad) solo cuando todos sus equipos lo están. `prestCargar` no lista equipos con `pagado: true`;
  lo pagado del resumen sale de `prestMontoPagado` (`pagos[]` o, en archivos viejos pagados, su `total_costo`:
  su `pago.monto` es el total de todo el lote, repetido en cada archivo).
- **Prestadores e Ingresos — detalle fino (Fase 6)**: ambos leen su carpeta con `driveLeerJsonCarpeta(carpeta, texto)`
  (listado paginado con `bsqListarArchivos`, sin el tope de 200 / 500 de antes; lee de a 8; nunca lanza por un archivo y
  cuenta `fallidos`) y muestran `driveAvisoLectura` (caja `.drive-aviso-lectura`) si algo no se pudo leer; un 401 muestra
  el aviso de sesión. Días por calendario en hora de Colombia con `fechaDiasEntre(desde, hasta)` (archivos viejos sin
  fecha: su `createdTime`). Prestadores: `prestCargar` limpia la selección (una vieja podía apuntar a otro equipo), el
  filtro conserva lo marcado (`prestReaplicarSeleccion`) y el "Pagado" (`prestResumenUltimo`), tarjetas plegables
  (`.prestador-body:not(.open)`; abiertas si hay 1 o 2 prestadores), ≥15 días en `.prest-dias-alerta`. `prestConfirmarPago`
  es el envoltorio con bloqueo (`prestPagando`) de `prestRegistrarPago`; si el monto difiere del costo de los equipos
  pregunta con `valConfirmar`. El comprobante (desde el 26/12/2026, generado por la app en vez de la foto) va por la cola
  (paso `imagen`, carpeta `recibosCaja`) y el pago guarda `soporte_archivo`; si no sube ya no marca "Pago no completado".
  Ingresos: `ingDiasParaCobro` / `ingFechaEsperada` /
  `ingOrdenVenta` (VENCIDA, ⏰ Hoy, ⏰ Nd con ≤5 días; la tarjeta cuenta vencidas y "por vencer" igual que el detalle); si
  al abrir la empresa faltó leer algún cobro (`ingLecturaIncompleta`), `ingAplicarPago` pregunta antes de repartir; la foto
  va por la cola y cada abono guarda `soporte_archivo`.
- **Ingresos — cobros parciales**: un cobro `parcial` sigue a la vista (`ingEstaAbierto`) hasta cobrar el saldo
  (`ingSaldo` = `monto_esperado` − lo recibido). Los pagos se suman en `abonos[]` (`ingAbonosDe`: en cobros viejos
  el `ingreso_registrado` parcial es el primer abono) con `monto_recibido`, `diferencia` y `plazo_dias`;
  `ingreso_registrado` queda como resumen. `ingAplicarPago` relee cada cobro antes de escribir, salta los que ya
  no están abiertos, revisa la respuesta de Drive y, si una escritura falla, se detiene y dice cuánto falta.
  Botón `ing-btn-aplicar` bloqueado mientras aplica (`ingAplicando`).
- **Gastos (Fase 8, `gas…`)**: menú `menu-gas-gastos` → `gasAbrir()` (pone `gasVista = 'gastos'`). Comparte el contenedor
  `modulo-gastos` con Inventario: `gasInicializar` muestra `gas-vista-gastos` solo si se entró por `gasAbrir`; 📦 Bajas de
  inventario (`menu-gastos`, antes "📦 Inventario") sigue abriendo las bajas y ya no carga categorías ni número de gastos. Entrada con asesor + clave (`gasEntrar`; la lista
  solo trae a quien `tienePermiso(n, 'registrar_gastos')`, el administrador incluido, sin lista de respaldo). La sesión
  (`gasAsesor`) se cierra con 🔒 Salir, al ir a otro módulo (`mostrarModulo` llama `gasCerrarSesion(true)`) o tras
  `GAS_INACTIVO_MS` (5 min) en segundo plano, y borra lo pintado. Formato heredado de Skadii v25 sin renombrar campos:
  `Gasto-NNNN.json` (se muestra `Gas-NNNN`) en la carpeta `gastos`; solo se agregan `soporte_archivo` / `soporte_archivo2`.
  `gasGuardar`: valida con `valMarcarCampo` (categoría, proveedor, descripción, monto, fecha), pregunta si la fecha es
  futura o falta la foto, bloquea (`gasGuardando` + `gas-btn-guardar`), relee el número (`colaNumeroLibre(…, 'Gasto-', …)`),
  sube el JSON con `colaSubirPrincipal` y las fotos `Gasto-NNNN-Soporte(2).jpg` por la cola. Categorías en
  `CATEGORIAS-GASTOS.json` (`{ categorias: [...] }`): sin archivo se usan `GAS_CATS_DEFAULT` y **no** se crea al leer;
  `gasGuardarCategorias(cambio)` relee, aplica el cambio y reescribe (revisa `resp.ok`) o crea el archivo. Cualquiera con
  el permiso agrega (sin repetir, ignora mayúsculas y tildes); quitar solo el administrador, y nunca deja la lista vacía.
  Lista "Gastos y totales" (`gasCargarLista` con `driveLeerJsonCarpeta(carpeta, 'Gasto-', true)`: `soloJson` no lee las
  fotos y `todos` trae lo listado para enlazarlas) con filtro por mes (`gas-filtro-mes`, el actual por defecto), total,
  barras por categoría y por forma de pago (`resHtmlBarras`) y detalle con 📄 Ver / 📸 Soporte.
- **Compatibilidad entre módulos**: el módulo "Pagar Prestadores" detecta archivos cuyo nombre
  empieza por `Prestado-` en la carpeta `prestamosPagos`, con `estado: 'pendiente'` y un array
  `equipos[]`. Cualquier registro nuevo de equipo prestado DEBE seguir ese mismo formato para que
  el reporte de pagos lo recoja. (Ver `registrarPrestadosEnDrive` y `garRegistrarPrestadoEntregado`.)

---

## Flujo de trabajo con Git (importante)

Como toda la app es un único archivo crítico:

1. **Trabajar en una rama**, nunca directo en `main`:
   ```
   git checkout -b ajuste/<descripcion-corta>
   ```
2. Aplicar el cambio en `index.html`.
3. Revisar SIEMPRE el diff antes de confirmar:
   ```
   git diff
   ```
4. Commit con mensaje claro en español describiendo el ajuste.
5. Abrir Pull Request hacia `main`, mergear (squash) y borrar la rama.

### Política de automatización (acordada con el usuario)

El usuario pidió el flujo **totalmente automático**: el asistente ejecuta
solo los pasos 1–5 (rama → commit → push → PR → **merge a `main`** → limpieza
de la rama) sin pedir confirmación manual para cada paso. Aun así:

- Cada cambio se evalúa primero **dónde encaja** (dónde se agrega o reescribe)
  y se aplica de forma **quirúrgica y aislada**, sin tocar lo que ya funciona.
- Se respetan SIEMPRE las validaciones de la sección siguiente antes de mergear.
- El merge se hace por **squash** para mantener `main` limpio.
- Los PR/merge se gestionan por la **API de GitHub** usando las credenciales ya
  guardadas (Git Credential Manager); no hay `gh` instalado en el equipo.

---

## Validaciones antes de dar por bueno un cambio

Antes de declarar terminado cualquier ajuste a `index.html`, verificar:

- [ ] **IDs únicos**: ningún `id="..."` nuevo duplica uno existente.
- [ ] **Etiquetas balanceadas**: `<div>`/`</div>`, `<button>`/`</button>`, `<script>`/`</script>`.
- [ ] **Sintaxis JS válida**: extraer el bloque `<script>` principal y pasar `node --check`.
- [ ] **onclick → función real**: cada `onclick="fn(...)"` nuevo apunta a una función definida.
- [ ] **No se rompió otro módulo**: confirmar que los IDs/funciones de los demás prefijos siguen intactos.
- [ ] **Reset de formularios**: si se añaden campos, agregarlos a la función de limpieza del módulo.

---

## Tono y estilo

- Comentarios y mensajes de UI en **español**.
- Mantener el esquema visual existente (variables CSS `--primary`, `--success`, `--danger`, etc.).
- Encabezado (`.header`): rejilla de 2 columnas (título y subtítulo | `drive-status` arriba y `menu-gestion` abajo), con
  letra más pequeña hasta 480 px. No volver a poner esas piezas con `position: absolute` (se montaban sobre el título).
  Desde la Tanda A el `h1` lleva el logo (`img.negocio-logo.header-logo`) y el nombre; el subtítulo
  `negocio-modulo` dice el módulo en que se está y la pestaña "Garantías · IMAX CALI" (`negocioPintarModulo`: toma el
  `.menu-item.active` sin el emoji; lo llaman `mostrarModulo` y `gasAbrir`). Mide 100 px a 320-390 (antes 107-129).
  Tanda D (logo oficial): encabezado **blanco** con la marca "iMax" (`logo-marca.png`, 40 px; 36 px hasta 480 con margen
  −3 px para no agrandar la fila), franja de 3 px con los verdes del logo (`.header::after`), el nombre escrito solo para
  lectores de pantalla, `drive-status` gris / verde claro (borde con `box-shadow` interior: no suma alto) y ⚙️ Módulos
  en el negro del logo (`--marca-tinta`). Ingreso con fondo verde muy oscuro y el logo completo (220 px). Variables
  `--marca-tinta`, `--marca-verde`, `--marca-verde-claro`, `--marca-verde-oscuro`. Colores de los botones (Tanda F, decisión de David
  del 23/12/2026): bloque "Tanda F" al final del `<style>`, que solo redefine variables y pisa colores sueltos: `--primary`
  = negro del logo `#0f1714` (acciones de trabajo, lo elegido, menú activo, 📷), `--primary-dark` `#26332d` (al presionar),
  `--success` = verde del logo `#0f7a48` (Guardar / confirmar; 5,4:1 con blanco), y los fondos de lo elegido con
  `--marca-tinte` / `--marca-tinte-fuerte` / `--marca-tinte-borde`. Las cajas informativas azules (subiendo, borrador,
  notas) y los colores por categoría no cambian. Para volver al azul basta borrar ese bloque (y las dos fichas de
  colaboradores que ahora usan `var(--primary)`). `theme-color` y `manifest` en blanco.
- Menú ⚙️ Módulos: rótulos `.menu-grupo` (Ventas / Servicio (oculto desde la Tanda D) / Inventario / Caja; **sin** la clase `.menu-item`, así
  `mostrarModulo` no los toca), alto máximo con desplazamiento y sombra cuando hay más opciones, "Anular" en rojo
  (`.menu-peligro`). Los ids y `onclick` de siempre; un módulo nuevo va con su `.menu-item` dentro de su grupo.
- Base visual (Tanda A): `--gray-400` / `--gray-500` existen en `:root`; `--success` es #15803d (AA con blanco; desde la Tanda F, #0f7a48);
  lo destructivo usa `.btn-danger`; botones y campos heredan la letra de la app; selects blancos; `.campo` para campos
  sueltos fuera de `.form-group`; en computador (≥ 900 px) los `.container` miden 760 px salvo Equipos. Tamaños para el
  dedo: ✏️ / × y × de ventanas 40 px, × de accesorio 36 px, chips / pestañas / recargo / daños / destino ≈ 40 px.
- Toast (`mostrarToast(mensaje, ms)`, misma firma): oculto con `visibility` y `pointer-events: none` (antes asomaba una
  franja negra), z-index 2400 (encima de las ventanas de éxito y modales, debajo de `val-confirm-modal` 2500, del aviso
  de sesión y del ingreso), un solo temporizador (`toastTimer`: el aviso nuevo no se apaga con el del anterior) y borde
  de color por el primer emoji (`toastTipo`: ✅ verde, ❌ rojo, ⚠️ ⏳ 🔐 📵 ámbar). Con una ventana `.success-modal`
  abierta sale arriba (`body:has(.success-modal.show) .toast`), para no tapar WhatsApp / Aceptar.
- Textos que ve el asesor: sin "Drive + Sheets", nombres de archivos ni de permisos (`registrar_gastos`, `ver_resumen`);
  botones "💾 Guardar remisión / mantenimiento / gasto"; la fecha de la remisión es corta y en hora de Colombia
  (`actualizarFecha`, por partes, cada 30 s; solo se muestra). "Administradora" (Bajas) sigue igual hasta que David decida.
- No introducir dependencias externas nuevas sin confirmar.
