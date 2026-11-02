# tabla-columnas-fijas — el difuminado respeta las columnas fijas y el usuario fija columnas

Objetivo: arreglar el difuminado de "hay más a la derecha" que tapa la columna de acciones fija, dejar que el usuario fije columnas desde la tabla, menú de click derecho en los encabezados y campos de formulario a todo el ancho. Rama `feat/tabla-columnas-fijas`; PR sin release (se publica cuando el usuario junte más cambios); `gestion` prueba con la librería local enlazada. Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. "encontré un bug. eso difuminado que indica que hay más data no tiene en cuenta la col fijas" (captura: la máscara del borde derecho pinta sobre la columna de acciones clavada a la derecha).
- S2. "además no veo algo que me permita a mí fijar columnas eso se puede? analízalo". Propuesta aceptada ("parchar no. arreglalo y publicamos todo correcto"): estado controlado `pinnedColumns` / `defaultPinnedColumns` / `onPinnedColumnsChange`, opción "Fijar a la izquierda" por columna en el menú "Columnas", `sticky` queda como valor inicial; las fijadas pasan al principio. Fijar a la derecha queda fuera (etapa 2).
- S3. ~~Publicar ya~~ → "la nueva versión vamos a tenerla cuando juntemos más cosas, aún no" (L5): sin tag ni subida de versión por ahora; el CHANGELOG acumula en una sección sin publicar. `gestion` usa la librería local (`link:`) para probar.
- S4. "falta interacción con click derecho sobre la tabla por ejemplo tipo atajos en el header para ordenar y tal pero sin romper la optimización y demás cosas".
- S5. "es normal que en todos los modal con form se vean así? como que no ocupa todo fíjate eso algo pasa": causa en la librería, `.kapi-field` con `max-width: 340px` (y `--sel` 380, subida de archivos 440). El campo llena su contenedor; el layout decide el ancho.
- S6. "queda muy blanco no te parece? cómo lo solucionamos? fijate que el front del otro tiene de fondo el color de fondo de la app y tiene las card dentro entonces no queda todo el mismo color en sí y el header y footer habría que ver cómo manejarlo": `KapiModal size="full"` con cuerpo `--kapi-bg` y cabecera/pie `--kapi-card`.

## Tasks

- [x] T1 (S1) Difuminado sin tapar la columna de acciones fija. inline.
- [x] T2 (S2) Fijar columnas desde "Columnas" (estado controlado + lógica pura + docs + tests). inline.
- [x] T3 (S3) `gestion` enlazada a la librería local; release pendiente de decisión del usuario. inline.
- [x] T4 (S4) Menú de click derecho en el encabezado (ordenar, fijar, ocultar), sin tocar virtualización ni el menú de filas. inline.
- [x] T5 (S5) Campos de formulario a todo el ancho (commit aparte: cambia lo que ven los consumidores). inline.
- [x] T6 (S6) Fondo de la app en el modal completo (commit aparte, cambia lo que ven los consumidores). inline.

## Log

- L1 (2026-11-02) User: "encotnre un bug. eso difunidao que indica que hay mas cata no tien en cueta la col fijas. ademas no voe algo que me permia a mi fijar columans eos se peude ? analzialo"
- L2 (2026-11-02) User: "parhar no. aregloalo y pulciamos todo ocmrrecot. yo wsigo tetrado"
- L3 Route: inline (RAM limitada; T2 depende de entender la lógica sticky de T1). Mapa de la tabla con un explorador de solo lectura.
- L4 (2026-11-02) User: "es nroa, qeu en todos lso fmodl con form dse vena asi? ocmo qeu no ocupa todo ifajte eso algo pasa" + "adema sen la demo ahce esto lo de nuva ciena ique abre como un fullscreenmodal fiajte eos" → en `gestion` el alta pasó a `KapiModal size="full"` en dos columnas (bfce470, repo gestion).
- L5 (2026-11-02) User: "ademas falta itnecion con click derecho sobre la tabla por eojeeplo tipo atajos en el ehader para oderdar y tal pero sin romepr la opriotzaioc ny demas cosas" · "la nueva verison vmaos a tnerla cuando mjutnoemso mcahs cosas aun no"
- L6 T1+T2: RED observado (9 lógica, 4 DOM), GREEN: data 361 tests; suite ui 3073+ verde salvo el inventario de API, actualizado a propósito (+3 helpers, +1 tipo). Medición en gestion: sin desborde horizontal a 1366/1280/1024.
- L7 (2026-11-02) User (captura del alta en gestion): "qeuda muy blanco no te aprece? como lo sioalcuioanmos? fiatje que eel fornt del otro tiene  de fondo el color de fondo  de la app y tien las crd dentro etocens no qeuda todo el mismo color en si  y el herder y fotoer habira uqe ver como manearlo o que colro ocomo ahetelo aca"
- L8 T1+T2 en 2bb25dc; visual: 9 capturas esperadas actualizadas (350 pasan).
- L9 T6 en df31096 (modal completo). T5: sin topes en la librería; el catálogo los conserva en `demo-card.css` y `.demo-picker`. Visual: 349/350, la que falla (overlays/popovers, franja inferior) no usa campos y pasó en la corrida anterior con el mismo CSS: inestable.
- L10 T4: `headerMenu` opt-in + `useDragScroll.zoneMenu` (el arrastre con botón derecho se comía el evento: React nunca recibía el contextmenu). RED observado (hook 2, lógica 4, DOM 3), GREEN; suite ui 270 archivos / 3088 tests; typecheck, lint, formato OK; capturas de tabla-tools actualizadas por el título del demo.
- L11 gestion enlazada (`link:`, dedupe react) en 8b0fe86 y tabla con `columnPinning` + `headerMenu` en deae07c (repo gestion). PR #146 abierto sin release; CI pendiente.

