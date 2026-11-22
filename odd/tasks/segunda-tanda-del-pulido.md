# Segunda tanda del pulido

## Objetivo

Cerrar los tres ítems que el usuario difirió a propósito cuando se entregó
`odd/tasks/pulido-tras-prueba-del-demo.md` (PR #107, mergeado en `7b41ae1`):

1. Medir la animación del modal con instrumentación real, y actuar según lo medido.
2. Resize del panel derecho (`KapiContextSlot`) con mínimo y máximo.
3. Selección por condición libre del usuario y asíncrona en `KapiTable`.

## Problema

### El modal: lo medido contradijo el reporte, dos veces

El usuario reportó "lag" en la animación `growFrom`. La medición en Chromium real
(headless, demo en `localhost:5174` y build de producción en `dist-demo`) dice que **no hay
problema de rendimiento**:

| | DEV (vite) | PROD (build minificado) |
|---|---|---|
| JS bloqueante del click | 0,3 ms | 0,4 ms |
| click → `<dialog open>` (medido EN la página) | 13,5 ms | 5,4 ms |
| frames en la ventana 0–320 ms | 19 | 19 |
| gap mediano entre frames | 16,7 ms | 16,7 ms |
| frames perdidos (>24 ms) | **0** | **0** |
| long tasks tras el click | ninguna | ninguna |

Los gaps son `[16.7, 16.7, 16.6, 16.8, …]`: diecinueve clavados en 60 fps.

**Dos mediciones intermedias fueron mal interpretadas y quedan anotadas para no repetirlas:**

- Una primera corrida dio "100,7 ms de click a `dialog[open]`" y dos long tasks de 86 ms y
  71 ms. Era ruido del instrumento: el round-trip de Playwright (`waitForSelector`) y el
  asentamiento de la pestaña. Al disparar el click **dentro** de la página con
  `performance.now()` a los dos lados, el costo real es 0,4 ms. **Regla: para medir
  latencia de interacción, el click va dentro de `page.evaluate`, no por el driver.**
- Una sonda de scroll-lock movió `scroller.scrollTop` por JS y dio `moved: true`, de donde
  se concluyó —mal— que el lock estaba roto. `overflow: hidden` no impide el scroll
  programático. Con la rueda sobre el scrim, que es el gesto real, el fondo **no se mueve**:
  `102 → 102 → 102`. El `<dialog>` es modal y captura el input. **Regla: el scroll-lock se
  prueba con `mouse.wheel`, nunca con `scrollTop`.**

La causa real del "lo noto en el fondo" sí apareció al muestrear la escena frame por frame:
las **dos capas del mismo gesto corren a distinta velocidad**.

| t (ms) | scrim opacity | card opacity | card scaleX |
|---|---|---|---|
| 115 | 0 | 0 | 0,35 |
| 192 | 0,623 | 0,209 | 0,486 |
| 251 | 0,979 | 0,744 | 0,833 |
| 284 | **1 — listo** | 0,872 | 0,917 |
| 351 | 1 | 0,983 | 0,989 |
| 418 | 1 | 1 | **1 — listo** |

`.kapi-modal-overlay` usa `kapi-fade var(--kapi-dur-fast)` (150 ms) y
`.kapi-modal--origin` usa `kapi-origin-pop var(--kapi-dur-base)` (280 ms). El fondo
aterriza a los ~170 ms y queda quieto mientras el card se arrastra otros ~130 ms en un
reptar del 8 % (0,917 → 1,0) que la curva de ease estira al final. La escena no termina
hasta ~300 ms después de que el diálogo existe. Eso se percibe como lentitud del conjunto
aunque cada frame llegue a horario.

Y el arranque en `scale(0.35)` es el outlier del repo: `kapi-pop`, la animación estándar
del sistema (`kapi.css:3356`), arranca en `scale(0.96)` — un recorrido del 4 % contra el
65 % de `kapi-origin-pop`. Escalar el card al 35 % escala también su texto, que en la
primera mitad es un borrón ilegible estirándose.

**Decisión del usuario (consultada con las tres opciones y sus costos): subir la escala
inicial, sin tocar la duración ni los tokens.** No se saca `growFrom` (la medición
desmiente la premisa "si da lag, saquémosla") ni se acorta a `--kapi-dur-fast` (mismo
recorrido en la mitad de tiempo se siente más brusco, y rompe la coherencia con el resto de
los overlays).

### Hallazgos nuevos, FUERA del alcance autorizado

Aparecieron midiendo y se anotan sin tocarlos, porque un hallazgo no autoriza ampliar el
alcance:

- **Desalineación de duraciones scrim/card** (150 ms contra 280 ms) en un mismo gesto. Subir
  la escala inicial la vuelve casi imperceptible (el reptar final pasa de 0,917→1,0 a
  0,98→1,0), pero la desalineación sigue ahí.
- **El cierre no tiene animación del card.** Hay una sola regla `[data-closing]` para el
  modal (`kapi.css:1379`) y es del scrim. Medido: el overlay desaparece completo en menos de
  57 ms. Apertura ~300 ms, cierre ~0. Decidir aparte si el cierre merece simetría.

### El panel: ya existe el resize, en otro componente

`KapiContextPanel` **ya implementa** resize con mínimo y máximo (`resizable`, `minWidth` 200,
`maxWidth` 420, `role="separator"` con `aria-valuemin/max/now`, teclado con flechas), y su
lógica pura (`contextPanelLogic.ts`) son wrappers de `offcanvasResize.ts`, que también usa
`KapiOffcanvas`. `KapiContextSlot` no tiene nada de eso: su ancho está **fijo en 258px
duplicado en tres reglas** (`kapi.css:906`, `:916`, `:959`), sin token ni variable, y con
`transition: width` activa (`:909`), que arrastrando produce lag real.

O sea: la tarea NO es escribir un motor de resize, es **reusar el que ya está** y
desduplicar el ancho.

### La selección: "seleccionar todo" ya está resuelto; lo que falta es otra cosa

`selectionPresets.match` es `(row: T) => boolean`, síncrono y por fila
(`KapiTable.tsx:249-260`), y el contador se calcula en cada render contra `selectableRows`
(`:719-732`). La prop `dataset` (`KapiTableDataset`, PR #105) **ya cubre** "seleccionar todo
lo que hay en el servidor": la tabla ofrece el gesto y el número, y "todas" es un modo del
consumidor, porque `selectedIds` no puede representar "todos" sin tener los ids.
`odd/tasks/seleccion-por-condicion.md` quedó desactualizado en ese punto (sigue diciendo
"sigue pendiente").

Lo que falta de verdad es que **el contador y el match de una condición puedan venir del
servidor**, y eso no cabe en `match: (row) => boolean`. El precedente async del repo es
`loadOptions(query, { signal })` + `loadDelay` + `reloadKey` + `createLoadSequencer`
(`asyncSelectLogic.ts`), que usan `KapiSelect` y `KapiFacetedSearch`. La tabla hoy no tiene
**ningún** camino asíncrono ni estado de carga/error.

Restricción explícita del usuario sobre este ítem: «tampoco quiero algo difícil de mantener
a futuro».

## Alcance autorizado

T1 y T2 de abajo. **T3 está bloqueada esperando una decisión de producto** (ver su sección).
En particular, fuera de alcance: la desalineación scrim/card, la animación de cierre del
modal, y cualquier cambio a `KapiContextPanel` o `KapiOffcanvas` más allá de reusar su
lógica pura.

## Modo TDD

No hay configuración de TDD en el repo, y que existan tests no lo activa (regla del
protocolo ODD). Modo resuelto: **apagado**, con verificación funcional ordinaria. Fuente: la
misma resolución de `pulido-tras-prueba-del-demo.md`. Runner: `CI=true pnpm check` desde la
raíz. Los tests se escriben junto al comportamiento, que es la convención del repo.

## Checks aplicables

- `CI=true pnpm check` (typecheck + lint + format + vitest en los tres paquetes).
- `CI=true pnpm --filter @kapiuara/ui test:visual` en T1 y T2, dentro de la imagen Docker
  fijada. Toda baseline que se mueva se **mide antes de aceptarla**: cambio real son miles de
  píxeles con delta mediano alto; un flake es un puñado con delta menor a 4.
- Medición en Chromium real para T1 y T2, con las dos reglas de instrumentación anotadas
  arriba. Un arreglo visual **no** queda verificado por `pnpm check`: jsdom no hace layout.

## Entrega

Forecast: ~600 líneas autoradas, por encima del presupuesto de ~400. Estrategia elegida:
`auto-chain` con **`stacked-to-main`**, porque las dos rebanadas son independientes de
verdad (no comparten archivos ni baselines) y cada una entra sola:

| PR | Tareas | Forecast |
|---|---|---|
| A | T1 (modal) + T2 (resize del slot) | ~300 líneas |
| B | T3 (selección async) | ~250 líneas |

## Tareas

- [x] **T1 · El card del modal arranca cerca de su tamaño final.**
      `kapi-origin-pop`: `scale(0.35)` → `scale(0.88)`. Sin tocar la duración, los tokens, ni
      `kapi-pop`. Entra en el CHANGELOG como *Cambiado*, porque cambia lo que se ve en todo
      modal con `growFrom` ya publicado.
      Ruta: **inline** (una regla de CSS y una entrada de CHANGELOG; no hay investigación ni
      diseño abierto).
      Checks: medición del reptar final en Chromium (de 0,917→1,0 a ~0,98→1,0) + `pnpm check`
      + `test:visual` (la ruta `overlays/grow` y `overlays/dialogos` capturan la primera
      pantalla, el modal está cerrado ahí, así que probablemente NO mueva baselines: hay que
      verificarlo, no suponerlo).

- [x] **T2 · `KapiContextSlot` redimensionable con mínimo y máximo.**
      Reusa `offcanvasResize.ts` (no escribe motor nuevo), desduplica el ancho de 258px de
      las tres reglas CSS a una variable, apaga `transition: width` mientras se arrastra
      (`is-resizing`, como hace `KapiOffcanvas`), y deja el drawer móvil intacto. API según
      la convención del repo (`X`/`defaultX`/`onXChange`).
      Ruta: **delegada a un writer** (gatillo: 2+ archivos no triviales — `.tsx`, CSS, lógica,
      tests, `publicApi.test.ts`).
      Checks: `pnpm check` + medición del arrastre y del clamp en Chromium + `test:visual`.

- [x] **T3 · Condición remota en la selección de `KapiTable`.** Decisión resuelta (ver abajo):
      la tabla NO aprende async. `KapiTableSelectionPreset` pasa a ser una unión de dos formas
      excluyentes —local (`match`) o remota (`count` + `onSelect`)— más `pending`, con
      `@ts-expect-error` en el `.types.test.tsx` fijando que no se puedan mezclar.
      Ruta: **delegada a un writer** (gatillo: 2+ archivos no triviales).
      Checks: `pnpm check` + medición del menú en Chromium + `test:visual`.

- [x] **T4 · `collapsedMode="none"` en `KapiContextSlot`.** Reportado por el usuario con una
      captura: con el panel plegado quedan **dos gestos para lo mismo pegados** —el botón propio
      del consumidor («Mostrar resumen», que `RightPanelDemo` ya dibuja porque controla `open`) y
      la tira de 44px del componente con su `«`—. Hoy `collapsedMode` es `"hidden" | "mini"`
      (`navigation/panelMiniLogic.ts`) y los dos dejan la tira; el botón de reabrir se renderiza
      **sin condición**. El valor nuevo no deja nada (ancho 0) y el gesto de reabrir es del
      consumidor. **Trampa a documentar:** con `"none"` y `open` no controlado, el panel se pliega
      y no hay forma de volver a abrirlo — es una puerta de una sola dirección.
      Ruta: **delegada a un writer**, junto con el cierre de `pending` (un solo dueño de
      `CHANGELOG.md` evita que dos writers se pisen).
      Checks: `pnpm check` + medición en Chromium del plegado con `none`, del drawer móvil y de
      que `"hidden"` no haya cambiado + `test:visual`.

      **HECHA, auditado el 2026-11-22.** Entró en `8a57c29` («KapiContextSlot redimensionable y
      con collapsedMode none»): `KapiContextSlot.tsx:63` declara
      `collapsedMode?: KapiPanelCollapsedMode | "none"` y `:228-229` lo resuelve con `resolveMini`
      y `resolveGone`. La casilla quedó sin marcar.

## Evidencia

| Tarea | Commit | Qué se verificó y cómo |
|---|---|---|
| T1 | (pendiente) | Muestreo frame por frame en Chromium, misma instrumentación que el diagnóstico. En el instante en que el scrim aterriza (t≈295 ms) el card pasó de `scaleX 0.917` a **0.978**: el reptar final cayó de **8,3 % a 2,2 %**. Timeline nuevo: `0.88 → 0.885 → 0.905 → 0.958 → 0.978 → 0.993 → 1.0`. Cero errores de página. |
| T3 | (pendiente) | Medido en Chromium en `#/data/tabla-seleccion`. El menú lista `Derecho (3)`, `Primer año (3)`, `Sexto año (0)` con `aria-disabled=true`, y el remoto **`Todas las inscriptas (1240)`**: muestra el número del servidor y **no** el conteo de las filas. Al clickearlo aparece «Resuelta en el servidor: 1240 seleccionadas» y **`selectedIds` queda intacto** (checkboxes marcados en el `tbody`: **0**). Cero errores de página. **Hallazgo que corrigió el diseño:** `pending` era **invisible** —el demo lo encendía después del clic y clickear cierra el menú, así que el spinner se dibujaba en un menú cerrado; medición literal: `{"itemPresente": false, "spinnerEnPagina": false}`—. Se fijó la semántica «el número todavía no llegó»: el ítem va **sin** contador mientras está pendiente, porque el único momento observable es con el menú abierto y el número en camino. |
| T2 (lado izq.) | (pendiente) | El usuario preguntó si el panel de navegación del rail es el mismo componente: **sí**, `demo/App.tsx:141` usa `KapiContextSlot` con el `side="left"` por default, y el CSS del separador ya contemplaba los dos lados. Cableado y medido a 1500×900: rail 92 + panel 258 + main 1150 = **1500 exacto**; la manija queda en `x=339,w=10`, o sea el borde **derecho**, que es lo correcto para `side="left"`. Arrastre: panel 258 → **363**, y `main` reacomoda (`x` 350→455, ancho 1150→**1045**), con la suma siempre en 1500 y **0 px** de solape y de recorte. Clamp máximo **420**. Convivencia con el plegado, medida en los dos órdenes: sin arrastrar, 258 → **44** (`is-collapsed`, separador **fuera del DOM**) → 258; arrastrando al máximo primero, 420 → **44** (el plegado le gana a la variable inline `--kapi-ctxslot-w: 420px`) → **420** (recuerda el ancho arrastrado). |
| T2 | (pendiente) | Medido en Chromium a 1400×900 en `#/estructura/panel-derecho`, con dev server **recién arrancado** (ver abajo). Separador: 10×558 px, `x=1116` dentro del slot (`x=1115`, ancho 258), así que `overflow: hidden` **no** lo recorta; visible. ARIA completo: `valuenow 258`, `valuemin 220`, `valuemax 460`, nombre «Redimensionar panel», `aria-orientation vertical`, `tabindex 0`. Arrastre: 258 → **405 px**, `--kapi-ctxslot-w` queda en `405px`, el `__inner` sigue en 405 y el **recorte es 0 px** (la trampa del ancho duplicado, cubierta). Durante el arrastre: `is-resizing: true` y `transition-property: **none**` (la trampa del lag, cubierta). Clamp: arrastrando 600 px más allá del máximo queda en **460**; 900 px más allá del mínimo queda en **220**; `aria-valuenow` acompaña. Teclado: el separador toma foco (`activeElement` con `role="separator"`), 2× ArrowLeft mueve 31,5 px (paso ≈15,75 ≈ 16) y 30× ArrowRight clampea en 220. Móvil 390×844: drawer en **300 px `fixed`** y **sin separador** — intacto. Cero errores de página. |

## Decisión de T3, resuelta

Se le plantearon al usuario cuatro caminos con sus costos; devolvió la decisión («¿vos cómo lo
harías?»). **Resuelto: la tabla sigue síncrona y el consumidor manda**, con el razonamiento:

- El design system tiene **cero dependencias de runtime** por decisión del repo y no es dueño de la
  red. Un componente que aborta pedidos y maneja carreras se mete en la capa de aplicación.
- El precedente de `KapiSelect`/`KapiFacetedSearch` **no aplica**: ahí el async es inherente al
  widget porque el usuario tipea adentro de él y el componente es dueño del query. En la tabla, la
  condición y el dataset son del consumidor. Copiar el patrón sería quedarse con la forma y perder
  la razón.
- **Ya se decidió esto una vez:** cuando `selectedIds` no pudo representar «todas» sin tener los
  ids, la salida fue `dataset` —la tabla ofrece el gesto y el número, el modo vive en el consumidor—.
  Agregar `resolve()` async contradiría esa decisión dos PRs después.
- Un preset con `match` **y** `resolve` tiene dos modos: hay que documentar cuál gana, testear las
  cuatro combinaciones y sostener aborto, carrera y error. Eso es lo que el usuario llamó «difícil
  de mantener».

**Y la condición libre del usuario NO va en la tabla.** Ya existe: es `KapiFacetedSearch`, con el
vocabulario de operadores del PR #86. Un constructor de condiciones en la cabecera dejaría **dos
constructores de condiciones en la misma pantalla**, con dos UIs, dos validaciones y dos
traducciones haciendo lo mismo. El gesto que falta no es «armame otra condición» sino «seleccioná
todo lo que coincide con el filtro que ya tengo puesto», y eso se compone con las facetas más
`dataset`. Si se quiere el constructor libre, va en las facetas y es un PR propio.

**La trampa que apareció al escribir el tipo:** si `count` dice 1240 pero el clic resuelve con las
12 filas que la tabla conoce, la UI miente. Por eso el contador remoto **no puede venir solo**: un
preset tiene dos formas excluyentes (`match` local, o `count` + `onSelect` remotos), fijadas en una
unión para que lo impida el compilador y defendidas con `@ts-expect-error` en el `.types.test.tsx`.

## Dos reglas de instrumentación que esta tanda dejó

1. **Para medir latencia de interacción, el click va DENTRO de `page.evaluate`**, no por el driver:
   el round-trip de Playwright infló un costo real de 0,4 ms a 100,7 ms, y el asentamiento de la
   pestaña agregó dos long tasks falsas de 86 ms y 71 ms.
2. **El scroll-lock se prueba con `mouse.wheel`, nunca moviendo `scrollTop`**: `overflow: hidden` no
   impide el scroll programático, y esa sonda hizo concluir —mal— que el lock estaba roto.
3. **Y el gotcha del repo se cobró otra:** `pkill -f "vite --config vite.demo.config.ts"` no mató el
   proceso (la forma real es `node …/vite.js --config vite.demo.config.ts`), así que la primera
   medición de T2 corrió contra el **server viejo** y dio «no hay separador». Matar por PID o con
   `pkill -9 -f vite.demo.config.ts`, y confirmar que el puerto queda en 000 antes de rearrancar.

## Próximo paso

T3 delegada. Al volver: entrada de CHANGELOG de T1, commits por unidad de trabajo (los hunks de
`kapi.css` ya están separados: 0-2 son T2, el 3 es T1), `test:visual` en Docker midiendo toda
baseline que se mueva, y el PR.
