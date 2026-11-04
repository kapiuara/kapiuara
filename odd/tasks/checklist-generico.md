# checklist-generico — lista tildable genérica con buscador, Shift + click y teclado

Objetivo: un `KapiChecklist` reutilizable (buscador, marcar varias con Shift + click o Shift + flechas, navegación por teclado) y un helper de selección por tramo que se integre en cualquier lista; primer uso: el menú "Columnas" de KapiTable. Rama `feat/checklist`; sin release (se acumula en «No publicado»). Runner: vitest (`--maxWorkers=2`) + regresión visual en Docker.

## Specs

- S1. "el dropdown de la tabla en columnas no tiene un buscador ni opción de marcar varias o desmarcar usando shift + click; en teoría la idea es que sea algo genérico que estos helpers de accesibilidad sean fáciles de integrar en todos lados" → propuesta aceptada ("dale, arrancá con el checklist pero que quede bien en sí de paso podemos reutilizarlo a ese checklist en varias cosas"):
  - Lógica pura de tramo compartida (`rangeBetween`, `applyRangeSelection`, alternar con ancla) + hook `useRangeSelect`, públicos; las filas de KapiTable la usan.
  - `KapiChecklist`: `items`, `value`/`defaultValue`/`onChange(ids)`, buscador (`searchable`, consulta controlable `query`/`defaultQuery`/`onQueryChange`), Shift + click y Shift + Espacio/flechas por tramo, flechas/Home/End, Ctrl+A, "Marcar todo / Desmarcar todo" opcional, ítems deshabilitados, textos por locale.
  - El menú "Columnas" usa `KapiChecklist` por grupo (Mostrar · Fijar a la izquierda · Fijar a la derecha) con un buscador común.
  - `KapiSelect` múltiple acepta Shift + click para marcar un tramo de opciones.
- S2. "es posible que en la tabla tenga un menú contextual para recargar y esto sea para actualizar bien y poder hacerlo async en todo caso tipo signal? o en todo caso que sea un botón tipo cerca de exportar csv o columnas? además soporta ahí mismo tener más botones async? por ejemplo un botón que sea exportar a pdf o exportar excel y haga un llamado a la api con la configuración de la tabla? o algo que abra un modal por ejemplo o un dropdown que sea Exportar y dentro las demás opciones? o sea personalizable básicamente y poder obtener el contexto completo de lo que tiene visible la persona" → propuesta aceptada ("dale si"):
  - `onRefresh(ctx, { signal })`: botón «Recargar» en la barra (spinner mientras corre, sin doble disparo, aborta al desmontar) y el mismo ítem en el menú contextual de la tabla.
  - `toolbarActions`: botones async o desplegables (ítems, separadores y títulos) que reciben `(ctx, { signal })`.
  - `toolbar` acepta también `(ctx) => ReactNode` (para abrir un modal propio, por ejemplo).
  - `ctx` (`KapiTableContext`): columnas visibles en orden, ocultas, anchos, fijadas, orden, filtro, selección, filas filtradas y ordenadas, paginación.
- S3. "el botón flotante que tenemos de componente está bien que sea ese botón así por defecto pero soporta otras cosas? por ejemplo entrá en prog/gitlab/gestionfront y fijate que hay un componente flotante de permiso que al hacer click renderiza otra cosa que es un buscador para simular permisos de un usuario" → aceptado: `KapiFab` con `panel` propio (diálogo junto al botón, `open`/`defaultOpen`/`onOpenChange`, Escape y foco, se acomoda según la esquina aunque se arrastre).

## Tasks

- [x] T1 (S1) [6b8f5cd] Tramo compartido + `useRangeSelect`, `KapiChecklist` (lógica, componente, CSS, tests, demo, README, CHANGELOG), Columnas y KapiSelect múltiple. inline (una unidad de comportamiento; RAM limitada).

- [x] T2 (S2) [9e6acba] Barra de KapiTable: `onRefresh`, `toolbarActions`, `toolbar` función, `KapiTableContext`, hook async compartido; tests, demo, README, CHANGELOG. inline.
- [x] T3 (S3) `KapiFab` con `panel`; tests, demo, README, CHANGELOG. inline.

## Log

- L1 (2026-11-04) User: "bien que nos queda? veo que por ejemplo el dropdown de la tabla en columnas no tiene un buscador ni opcion de marcar varias o desmarcar usando shift + click en teoria la idea es que sea algo generico que estos helper de accesibilidad sean faciles de integrar en todos lados"
- L2 (2026-11-04) User: "dale, arrancá con el checklist pero que quede bien en si de paso podemos reutilizarlo a ese checklist en varias cosas y tal asi queda ok" (+ preguntas sobre recargar/exportar async con contexto, separadores en Acciones, Fab con contenido propio y filtro dependiente en gestion).
- L3 Relevamiento: `KapiMenuItem` ya soporta `{ sep: true }` y `{ header }`, y `rowMenu` los pasa sin cambios; `toolbar?: ReactNode` es la única extensión de la barra (sin contexto); `KapiFab` solo acción o speed-dial; el filtro Licencia de gestion es un `KapiSelect` independiente (se resuelve en la app con `disabled`).
- L4 T1: RED observado en la lógica (módulos `rangeSelectLogic` / `checklistLogic` inexistentes; `setSidePins is not a function`) y en `KapiSelect` (Shift + click falla contra el código base); los tests DOM de `KapiChecklist` y del panel se escribieron junto con el componente. GREEN: ui 273 archivos / 3131 tests; typecheck, lint y formato OK. Visual: 350 pasan, cambia 1 captura (`light-fundamentos-props`, la referencia suma `KapiChecklist`). Chromium sobre gestion (1280×800): panel con buscador enfocado al abrir, tres listas, Shift + click oculta un tramo, flecha + Espacio alterna, Escape devuelve el foco a «Columnas», sin errores de consola; se corrigió el alto (se salía por abajo) y el buscador aplastado por el flex.
- L5 Risk: item 3 (el menú «Columnas» pasa de `role="menu"`/`menuitemcheckbox` a `role="dialog"` con listas `listbox`; callbacks iguales; no publicado).
- L6 (2026-11-04) User: "dale si" (autoriza S2 y S3). T1 en commit 6b8f5cd.
- L7 T2: RED observado (5 tests de la barra fallan: sin "Recargar", sin `toolbarActions`, `toolbar` función no se llama; `useAsyncTasks` inexistente). GREEN: KapiTable 81 tests, useAsyncTasks 5, publicApi 8; typecheck y lint OK. El menú contextual de la tabla se abre con doble click derecho (comportamiento previo de `contextMenu`). Risk: item 3 (comparte el render de la barra y el menú contextual con `toolbar`/`contextMenu`; test "sin las props nuevas la barra no cambia").
- L8 T3: RED observado (`fabPanelPlacement is not a function`; 5 tests DOM del panel fallan sin `panel`). GREEN: ui 275 archivos / 3150 tests; typecheck, lint y formato OK. Visual: 350 pasan, cambia `light-overlays-grow` (la tarjeta del demo suma el modo panel). Chromium sobre el demo compilado: panel con foco en el buscador, se acomoda abajo-izquierda tras arrastrar el botón; desplegable Exportar con título, PDF deja el botón ocupado y el pedido lleva 30 filas y las columnas visibles. Risk: item 3 (`KapiFab` comparte el manejo de abierto con el speed-dial, ahora controlable; `DEFAULT_FAB_LABELS` suma `close`; test "sin panel sigue siendo un botón de acción").
