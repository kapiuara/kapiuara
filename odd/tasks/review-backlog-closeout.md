# Cierre del review backlog — `@kapiuara/ui`

**Objetivo:** cerrar todo lo que quedó abierto en los docs de seguimiento: las tandas
B, C2 y D del review de 2026-10-16, los pendientes reales de `motion-unification.md`
y de `kapiuara-liveness-select-portal.md`, y poner los docs desactualizados al día para
que el seguimiento vuelva a ser confiable.

**Problema:** 5 de 36 docs tienen items sin tachar, pero 4 de ellos reportan como
pendiente trabajo que ya está en `main` (nombres `V2*` previos al renombre, `react-select`
que ya no está en el lockfile, `preserveModules` registrado como "rechazado" cuando
`vite.config.ts:21` lo tiene activado). Un doc que miente es peor que no tener doc:
obliga a verificar los otros 30 contra el código antes de confiar en ellos.

**Por qué:** el gate (`pnpm check`) protege el código pero nada protege los docs, así
que la desincronización es silenciosa y acumulativa.

**Autorizado por:** Nico ("hacelo en el orden que mejor te parezca completo", 2026-10-23).

**TDD:** off (design system). Fuente: `odd/tasks/ui-review-backlog.md` y el resto de los
docs del repo. Runner: `vitest` (`pnpm check` = typecheck + lint + format:check + test).

**RDD:** off (decidido global, leído con `gentle-ai review mode status`). Sin ceremonia de
review; checks funcionales ordinarios por tarea.

**Topología:** un writer por tarea, serializado. Sin writers en paralelo.

**Estrategia de entrega:** `ask-on-risk`. Forecast inicial: ~1.400 líneas autoradas
(supera el presupuesto de ~400), así que se parte en slices y se pregunta la estrategia
de chain antes del primer commit que cruce el presupuesto.

## Alcance autorizado

`packages/ui/src`, `packages/ui/demo`, `odd/tasks/*.md`, `packages/ui/PROGRESS.md`,
`packages/ui/odd-colors-badge-card.md`. Sin dependencias nuevas. Sin tocar
`@kapiuara/access` ni `@kapiuara/tokens`.

## Tareas

- [x] T1 — **Docs al día** (riesgo cero, sin código). `odd-colors-badge-card.md` → todo
      hecho (verificado: tokens `-fg`/`-border` por rol en `suave.css`, `badgeClasses` +
      `KapiuaraBadgeTone` en `KapiuaraBadge.tsx`, `avatarLogic.ts` + test, `density="card"` en
      `KapiuaraTable.tsx:310`, `PersonasCardDemo.tsx`). `kapiuara-liveness-select-portal.md` →
      tachar lo hecho (KapiuaraSelect propio, 4 call sites, `react-select` fuera del lockfile,
      tokens de movimiento, `useSlidingIndicator`, zonas fijas del rail, `KapiuaraPanelGroup`)
      y corregir la nota de `preserveModules`. `kapiuara-components-parity.md` → corregir
      "repo sin git" y los nombres `V2*`/`.v2-suave`. `PROGRESS.md` → marcarlo como
      snapshot histórico del 2026-10-14 o reemplazarlo por un puntero a los docs vivos.
- [x] T2 — **Tanda B: foco visible + teclado en overlays custom** (HIGH, a11y).
      `KapiuaraSwitch` `:focus-visible`; `KapiuaraTooltip` `:focus-within` + `aria-describedby`;
      teclado/Escape/flechas/retorno de foco en `KapiuaraDropdown`, `KapiuaraContextMenu`,
      `KapiuaraAccountMenu`, `KapiuaraTour`; `KapiuaraPhotoView` (thumb como `<button>`, viewer con
      `role="dialog"` + Escape + retorno de foco). Tests DOM con `renderSuave` + `axe`.
- [x] T3 — **Tanda C2: correctness**. `KapiuaraSelect` multi re-medir; `KapiuaraAutocomplete`
      flash + flip/clamp; `KapiuaraDatePicker` `focusout` + desync en modo controlado;
      `KapiuaraPhotoView` salto de radio (999→24) + rect viejo en scroll/resize;
      `KapiuaraContextMenu` alto estimado + colisión de `key`.
- [x] T4 — **Tanda D: tokens / polish** (LOW-MED). `ease`/`ease-out` → `var(--kapiuara-ease)`
      (~40 sitios, respetando la excepción documentada de fades); sombras/scrims repetidos
      → tokens; hex sueltos (`#6f6c87`→ink-3, `#e4e0f3`→border, rings índigo→`color-mix`);
      `UnsavedBar`/`BulkBar` a `size="sm"`; borrar la regla muerta de reduced-motion de
      `PhotoView`; a11y LOW sueltos (roving tabindex en `KapiuaraSegmented`).
- [x] T5 — **`KapiuaraScrollArea` + `useScrollEdges`** (único pendiente limpio de liveness).
      Edge-fade con `mask-image` en vez de chevrons, eje X o Y, fade sólo del lado que
      tiene más contenido, click en el borde para paginar. Integrar en `KapiuaraTabs`
      (scrollear el tab activo a la vista). Lógica pura en `scrollEdgesLogic.ts` + tests.
- [x] T6 — **Motion T5: exit animations** de los overlays que hoy desmontan sin salida,
      derivando la duración del CSS (como ya hace `KapiuaraOffcanvas` con `maxTransitionMs`).

## Contradicción a resolver en T4

`motion-unification.md` T4 dice que `PhotoView` "sigue animando bajo reduced-motion";
`ui-review-backlog.md` item D dice "PhotoView regla reduced-motion muerta (borrar)".
Se decide leyendo el CSS y el gate, no eligiendo un doc.

## Criterios de aceptación

- `pnpm check` verde (typecheck + lint + format:check + test) después de cada tarea.
- `pnpm --filter @kapiuara/ui build:demo` verde antes de cerrar.
- Ningún componente nuevo sin JSDoc por prop (lo exige `propsDocCoverage.test.mjs`).
- Cero dependencias de runtime nuevas.
- Regresión visual: `test:visual` sólo dentro de la imagen fijada de Playwright; si T4/T5
  cambian capturas, regenerar baselines ahí y commitear los PNG.

## Progreso

- **T1 HECHO.** Ruta: delegada (writer). Trigger: regla de writer (4 docs). Los 4 docs
  quedaron al día. `odd-colors-badge-card.md`: 6/6 tachadas, naming `V2*` → `Kapiuara*`.
  `kapiuara-liveness-select-portal.md`: 7 cajas tachadas, Wave 2 cerrada, nota de
  `preserveModules` corregida; `KapiuaraScrollArea`/`useScrollEdges` quedan sin tachar y
  apuntan a T5 de este doc. `kapiuara-components-parity.md`: nota "repo sin git" y naming
  corregidos, 0 cajas tocadas (sus 2 items son opcionales). `PROGRESS.md`: banner de
  snapshot archivado (2026-10-14, pre-renombre) + los 5 pendientes heredados preservados.
- **Micro-interacciones (Wave 3 de liveness) quedan sin tachar a propósito:** hay
  evidencia del hover lift (`suave.css:1453`) y del guard de reduced-motion, pero no de
  entradas de menú/overlay, acordeón ni checks/switches, y el CHANGELOG no las menciona.
  Falta una auditoría; no se tacha lo que no se verificó.

## Hallazgos que cambian el alcance planeado

1. **La tanda B es mucho más chica de lo que dice el doc.** Tooltip, Dropdown,
   ContextMenu, AccountMenu, Tour y PhotoView ya tienen teclado, ARIA y retorno de foco
   correctos, todos reusando `menuKeyboardLogic`, con 4 a 10 tests cada uno y test de
   `axe`. Gaps reales: (a) `KapiuaraSwitch` sin `:focus-visible` — el input está oculto con
   `opacity:0` (`suave.css:1983`) y el track no tiene regla; copiar el patrón de
   `.kapiuara-check` (`:1972`); (b) anillos sin tematizar en `.kapiuara-menu__item`,
   `.kapiuara-ctxmenu__item` standalone y botones del Tour; (c) `KapiuaraContextMenu` con
   `role="menu"` sin nombre accesible; (d) Escape global apilado.
2. **Escape global (confirmado).** `KapiuaraAccountMenu.tsx:155` y `KapiuaraTour.tsx:141`
   escuchan `keydown` en `document` sin `preventDefault`. `KapiuaraModal` usa `<dialog>`
   nativo con `showModal()`, así que Escape también dispara su `cancel`: con un account
   menu abierto dentro de un modal, Escape cierra los dos. `KapiuaraPhotoView.tsx:209` ya
   resuelve bien el patrón (`preventDefault` y después `close`).
3. **T4 es 4 sitios, no ~40.** De 47 easings crudos en CSS, sólo 4 son movimiento
   (`feedback.css:182`, `navigation.css:277`, `navigation.css:469`,
   `KapiuaraSelect.css:171`). Los otros 43 son fades/opacidad, y `CLAUDE.md` los acepta
   explícitamente. Convertir los 40 rompería la convención documentada.
4. **Los hex sueltos del item D ya no existen.** 0 matches de `#6f6c87` y `#e4e0f3`.
5. **La contradicción de PhotoView se resuelve: los dos docs estaban viejos.**
   `suave.css:2752` tiene todo el movimiento con `var(--kapiuara-ease)` y el fade con
   keyword (permitido); no hay regla muerta de reduced-motion que borrar, y
   `KapiuaraPhotoView.tsx:77` ya resuelve reduced-motion con `photoCloseFallbackDelay`. Lo
   que queda de PhotoView es correctness (radio 999→24, rect viejo en scroll/resize),
   que vive en T3.

## Nota de entorno

`pnpm` aborta sin TTY (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`) cuando quiere
recrear `node_modules`. Se destraba con `CI=true pnpm <script>`. No es un problema del
repo; pasaba antes de empezar esta feature.

## Evidencia

- **T1** — `pnpm check` verde con los 4 docs cambiados: **186 archivos de test, 1877
  tests pasando**, prettier `All matched files use Prettier code style!`, eslint
  `0 errors, 3 warnings` (los 3 preexistentes, en `demo/views/screens/index.tsx`,
  `demo/views/screens/shared.tsx` y `src/components/display/KapiuaraAnnotation.tsx:142`,
  archivos que la tarea no tocó). Corregido además un dato que el orquestador había
  pasado mal al writer: el banner de `PROGRESS.md` decía "181 archivos (~586 casos)";
  el gate mide 186 y 1877.
- **T1** — commit `2e3a3f0` (5 archivos, 238 líneas).
- **T2** — `CI=true pnpm check` verde, verificado por el orquestador además del writer:
  **188 archivos de test / 1883 tests pasando** (base: 186 / 1877, +6). eslint
  `0 errors, 3 warnings` (los mismos 3 preexistentes). prettier limpio.
  - Gap 1: `.kapiuara-switch input:focus-visible + .kapiuara-switch__track` en `suave.css:2012`,
    copiando el patrón de `.kapiuara-check`. Orden del DOM verificado en el `.tsx` antes de
    usar el selector de hermano adyacente.
  - Gap 2: anillos tematizados en `.kapiuara-menu__item` (~914) y `.kapiuara-ctxmenu__item`
    standalone (~994) con `outline-offset: -2px` (como `.kapiuara-acct__item`), y en
    `.kapiuara-tour__x` + `.kapiuara-tour__foot .kapiuara-btn` (~2546) con offset positivo. La regla
    de MenuButton en `overlays.css:130` quedó intacta y sigue ganando por especificidad.
    Sin reset genérico de `button:focus-visible`.
  - Gap 3: `KapiuaraContextMenuLabels` + `DEFAULT_CONTEXT_MENU_LABELS` + clave `contextMenu`
    en el registry; `aria-label={ariaLabel ?? tx.menu}`. Sin inventar prop `ariaLabel`.
  - Gap 4: Escape se consume en el `onKeyDown` del contenedor (`preventDefault` +
    `stopPropagation`) en `KapiuaraAccountMenu` y `KapiuaraTour`; el listener de `document`
    queda para el Escape con el foco afuera y ahora también hace `preventDefault`.
  - Tests nuevos: `KapiuaraSwitch.test.tsx` (tenía 0, ahora con `axe`), 2 casos en
    `KapiuaraContextMenu.test.tsx`, y `overlayStacking.test.tsx`.
  - **Límites de la prueba, declarados:** el caso del menú de cuenta dentro de un
    `KapiuaraModal` **falla sin el arreglo**, así que es guarda de regresión real. El del
    tour **pasa igual sin el arreglo** (el popover se portalea fuera del `<dialog>` y el
    `closest("dialog")` del polyfill de jsdom no lo ve): queda como smoke test y está
    comentado como tal en el archivo. jsdom no computa `:focus-visible`, así que el
    anillo del switch está verificado por estructura del DOM, no visualmente — la
    verificación visual real es la regresión de capturas.
- **T2** — commit `771dc97` (9 archivos, 196 líneas).
- **T3** — `CI=true pnpm check` verde, verificado por el orquestador: **188 archivos /
  1897 tests** (base 188 / 1883, +14). eslint `0 errors, 3 warnings` (los mismos 3).
  prettier limpio.
  - Bug 1: `KapiuaraContextMenu.tsx:118` usa `estimateMenuHeight(items)`, función pura
    exportada en `menuButtonLogic.ts` con constante por tipo de ítem (ítem 40,
    separador 9 = 1px + 2×4px, header 26, padding 14). El alto del header es una
    aproximación declarada: el `line-height` no está en el CSS. Es un _estimate_ y
    `usePlacement` re-mide igual, así que la aproximación es aceptable acá.
  - Bug 2: `key={it.label}` → ``key={`m${i}`}`` (`:155`), al estilo de `s${i}`/`h${i}`.
    `KapiuaraMenuItem` no tiene `id`, así que no había clave estable que preferir.
  - Bug 3: `photoFlyStyle` recibe `thumbRadius` (default `PHOTO_PILL_RADIUS` = 999) y
    sigue sin tocar el DOM; el componente lee el radio computado al abrir.
    `parseThumbRadius` (pura) resuelve px y porcentajes y cae a 999 si no puede leer.
  - Bug 4: con el visor abierto, un efecto re-mide el thumbnail vía `onViewportChange`
    (helper del repo) y sólo actualiza si el rect cambió (`sameRect`), así que no
    re-renderiza ni dispara la transición de apertura, y no toca la máquina de estados.
  - **Los 3 items "verify-first" ya estaban cerrados, no se tocó código que funciona:**
    `KapiuaraSelect` multi re-mide porque el ancla es `wrapRef` (el contenedor que crece con
    los chips) y `usePlacement.ts:109-110` lo observa con `ResizeObserver`, más un
    `useLayoutEffect` que llama a `updateMenu()`. `KapiuaraAutocomplete` no tiene flash
    porque `hideUntilPlaced` vale `true` por defecto (`usePlacement.ts:58`).
    `KapiuaraDatePicker` ya filtra con `focusLeaves` (`:182-183`) y sincroniza el valor
    controlado en render con `syncedKey`/`syncedMode` (~`:107-115`).
  - **Mutación verificada por el orquestador:** con `key={it.label}` restaurada, el test
    "dos ítems con la misma etiqueta no chocan de key" **falla** (React avisa
    "Encountered two children with the same key"). Es guarda de regresión real, no un
    test que pasa igual. Los tests de PhotoView los mutó el writer.
  - Límite declarado: el test del rect mockea `getBoundingClientRect` porque jsdom no
    tiene layout; prueba el cableado, no un reflow real.
- **T3** — commit `0e2bce7` (8 archivos).
- **T4** — ruta: inline (4 ediciones de una línea + 3 props). `CI=true pnpm check` verde:
  **188 archivos / 1897 tests**, eslint `0 errors, 3 warnings`, prettier limpio.
  - Easing de movimiento: los 4 sitios reales pasan a `var(--kapiuara-ease)`
    (`feedback.css:182` ancho de la barra de progreso, `navigation.css:277` y `:469`
    chevrons de accordion y panelgroup, `KapiuaraSelect.css:171` caret). Queda **cero**
    movimiento con keyword crudo. Los 43 restantes son fades/opacidad y se dejan como
    están porque `CLAUDE.md` los acepta explícitamente — el doc original pedía "~40
    sitios", que habría roto la convención.
  - `KapiuaraUnsavedBar` y `KapiuaraBulkBar`: sus `KapiuaraButton` pasan a `size="sm"` (el footer se
    veía gigante contra la app real). Prettier reacomodó la línea del botón primario.
  - **Ya estaban cerrados, nada que hacer:** sombras y scrims (0 `box-shadow` con
    `rgba()` literal, todo tokenizado), hex sueltos (0 matches de `#6f6c87` y
    `#e4e0f3`), roving tabindex de `KapiuaraSegmented` (`:129`, con `radiogroup`/`radio` y
    flechas), y la "regla muerta de reduced-motion" de PhotoView (no existe: no hay
    `KapiuaraPhotoView.css`, los estilos viven en `suave.css:2740-2768` y el movimiento ya
    usa `var(--kapiuara-ease)`).
  - **Check pendiente declarado:** bajar las barras a `sm` cambia píxeles, así que la
    regresión visual va a diferir. No se regeneraron baselines: `CLAUDE.md` exige
    hacerlo **sólo dentro de la imagen fijada de Playwright** (`visual/run.sh`), no con
    un Playwright local, y `test:visual` no es parte de `pnpm check`. Queda para la
    pasada visual antes del PR.
- **T4** — commit `bbc7a23` (6 archivos).
- **T5** — `CI=true pnpm check` verde (verificado por el orquestador): **191 archivos /
  1943 tests** (base 188 / 1897, +46). eslint `0 errors, 3 warnings`. prettier limpio.
  `CI=true pnpm build` exit 0 con `"use client" verificado en dist (202 módulos)` y el
  CSS nuevo presente en `dist/suave.css` y `dist/suave.layered.css`. `build:demo` verde.
  - `scrollEdgesLogic.ts` (puro): `scrollEdges(metrics, tolerance = 1)` → `{start, end}`;
    la tolerancia cubre posiciones fraccionarias y el overscroll elástico. `pageSize` =
    85% del visible con mínimo 1px, `pageTarget` clampea a `[0, max]`, `revealTarget`
    mueve lo mínimo y alinea al inicio si el ítem no entra.
  - `useScrollEdges<E>(options?)`: `axis`, `tolerance`, `pageFraction`; devuelve `ref`,
    `edges`, `scrollByPage`, `reveal`, `update`. Recalcula **sólo** por
    `onViewportChange` + `ResizeObserver` (elemento e hijos directos); primera medición
    sincrónica en `useLayoutEffect`. Scroll programático suave salvo
    `prefersReducedMotion(el)` o `instant`.
  - `KapiuaraScrollArea`: raíz wrapper + viewport interno con `tabIndex=0`; fade por
    `mask-image` compartido (`.kapiuara-fade-x`/`.kapiuara-fade-y`) manejado con
    `data-edge-start`/`data-edge-end`; botones de paginado transparentes sólo del lado
    que tiene más, con `aria-label` desde el registry (clave `scrollArea`) y
    `tabIndex=-1` porque el viewport ya scrollea con flechas.
  - Tokens nuevos: `--kapiuara-scroll-fade: 32px` y `--kapiuara-mask-opaque: #000` (la máscara
    sólo usa alpha, así que no lleva override oscuro).
  - `KapiuaraTabs`: la tablist es el scroller, así que un callback ref alimenta el container
    de `useSlidingIndicator` **y** el ref de scroll; el motor del indicador y su CSS
    quedaron intactos. `reveal` del tab activo en layout effect, primera vez instantáneo.
    `tabs` queda fuera de las deps a propósito: con un array inline, la lista volvía
    sola después de un scroll manual. **Mutación verificada por el writer:** con `tabs`
    en las deps, el test se pone rojo.
  - **RTL queda afuera, declarado:** `scrollLeft` es negativo en RTL y no se pudo
    verificar por navegador, así que el logic está documentado como LTR-only. El fade y
    el paginado van a estar mal en RTL. Es una limitación conocida, no un olvido.
  - **Límites de prueba:** jsdom no tiene layout, así que la geometría está mockeada: los
    tests prueban lógica y cableado (atributos, llamadas a `scrollTo`, targets de
    paginado, reduced-motion), no que la máscara se vea bien, que el scroll suave anime,
    que el indicador deslizante quede alineado al scrollear la tablist, ni cómo reporta
    `scrollLeft` fraccionario un navegador real. Eso es pasada visual.
- **T5** — commit `dd5ae07` (15 archivos, 1045 líneas).
- **T6** — `CI=true pnpm check` verde (verificado por el orquestador): **193 archivos /
  1974 tests** (base 191 / 1943, +31). eslint `0 errors, 3 warnings`. prettier limpio.
  `pnpm build` ✓ con `"use client" verificado en dist (204 módulos)`.
  - Un solo helper, `useExitPresence(open, ref)`, con sus partes puras en
    `exitPresenceLogic.ts` (`nextExitPhase`, `exitWaitMs`, `EXIT_SAFETY_MARGIN_MS = 100`)
    y tests propios. La espera sale del CSS computado (el mayor entre animación y
    transición, vía el `maxTransitionMs` que ya existía), termina en el
    `animationend`/`transitionend` del propio elemento y usa el timer sólo de red.
  - **Cero tests existentes tocados**, y el motivo es de diseño: si el elemento no tiene
    animación que esperar o `prefersReducedMotion(el)` es true, cierra en el mismo
    commit. Por eso las aserciones de "desaparece ya" siguen siendo válidas. El
    presupuesto de tests del brief nunca entró en juego.
  - Con salida: `KapiuaraModal`, `KapiuaraConfirm` (envuelve a Modal), `KapiuaraSplitModal`,
    `KapiuaraPopover` (queda porteado y posicionado mientras cierra; `usePlacement` recibe
    `present` en vez de `open`) y `KapiuaraAccountMenu` (el menú va a `inert` y el backdrop a
    `pointer-events: none`; la lógica de Escape de `771dc97` quedó intacta y
    `overlayStacking.test.tsx` pasa).
  - CSS: `@keyframes kapiuara-fade-out` en `suave.css` y `kapiuara-popover-out` en
    `KapiuaraPopover.css`, los dos con `var(--kapiuara-dur-fast)` + `ease-in` (fade, keyword
    permitido). Ninguna prop pública cambió de firma.
  - **Sin salida a propósito, declarado:** los diálogos imperativos
    (`kapiuaraConfirm`/`kapiuaraAlert` vía `KapiuaraDialogHost`), porque el host desmonta el diálogo
    apenas se resuelve el store y `KapiuaraConfirm` nunca ve `open=false` — arreglarlo es
    otro cambio. `LoadingDialog`, que es bloqueante. Y no se tocó `useNativeDialog`: el
    `<dialog>` queda en la top layer durante la salida y el foco vuelve al disparador al
    final en vez de al principio.
  - **Límites de prueba:** jsdom no aplica CSS ni dispara eventos de animación. Hay un
    stub de `getComputedStyle` (150ms) y los `animationend` se disparan a mano, y el
    encabezado del archivo lo dice. Los tests prueban la máquina de estados, el origen
    del evento, el timer y el camino de reduced-motion; **no** prueban que los keyframes
    existan ni se vean bien, ni el comportamiento real del `<dialog>` nativo.

## Regresión visual (check que estaba declarado pendiente)

Corrida dentro de la imagen fijada de Playwright vía Docker, como exige `CLAUDE.md`
(nunca con un Playwright local). Primero se corrió **sin** actualizar, para mirar los
diffs antes de aceptarlos:

- 6 diffs sobre 67, **todos de T5 y todos intencionales**, verificados mirando las
  imágenes: `data/tabla` claro y oscuro (la fila de tabs ahora se desvanece en el borde
  final en vez de cortarse de golpe; el borde de inicio **no** se desvanece, correcto),
  `cáscara` claro y oscuro (la lista de componentes se corre una fila por la entrada
  nueva del catálogo), `referencia/props` (el componente nuevo entra en la referencia
  generada) y `layout/scroll-area` (vista nueva, sin baseline previa).
- Baselines regeneradas sólo después de esa verificación: 5 modificadas + 1 nueva.
  Re-corrida limpia: **67 passed**.
- **Dato a tener en cuenta:** el cambio de T4 (barras a `size="sm"`) **no aparece en
  ninguna captura**, así que esa parte no queda cubierta por la regresión visual.
- `packages/ui/test-results/` está en el `.gitignore`, así que los artefactos de la
  corrida no entran al commit.

## Evidencia (continuación)

- Commit de T6: `02e9ed9` (12 archivos, 485 líneas), reordenado desde `5bbcd25`.
- Commit de baselines: `1bb1e29`, reordenado desde `34a541d` para que viaje con T5.

## Entrega: cadena de PRs apilados

Estrategia elegida por el usuario: **stacked a `main`** (cada slice puede entrar solo).
Total de la rama: 50 archivos, +2214/−118 (~2332 líneas autoradas), muy por encima del
presupuesto de ~400, así que se partió en 6 PRs.

**Reordenamiento necesario:** el job `visual` de `.github/workflows/ci.yml` corre en cada
PR. Con la historia original, las baselines quedaban en el último commit, así que los PRs
de T5 y T6 habrían fallado el visual por baselines que todavía no habían llegado. Se movió
el commit de baselines para que viaje con T5, que es el que cambia los píxeles, y se
verificó corriendo `test:visual` en ese punto exacto: **67 passed sin T6 en el árbol**, lo
que confirma además que T6 no mueve un píxel en estado estable.

| PR  | Rama                        | Base                        | Presupuesto |
| --- | --------------------------- | --------------------------- | ----------- |
| #33 | `feat/docs-sync`            | `main`                      | 306 / 400   |
| #34 | `feat/a11y-focus-escape`    | `feat/docs-sync`            | 202 / 400   |
| #35 | `fix/contextmenu-photoview` | `feat/a11y-focus-escape`    | 237 / 400   |
| #36 | `refactor/motion-tokens`    | `fix/contextmenu-photoview` | 46 / 400    |
| #37 | `feat/scroll-area`          | `refactor/motion-tokens`    | **1050** ⚠️ |
| #38 | `feat/overlay-exit`         | `feat/scroll-area`          | **511** ⚠️  |

Los diffs de GitHub coinciden exactamente con la medición local en los 6: ninguno está
contaminado con trabajo de otro slice.

**`size:exception` recomendado para #37 y #38.** Se hizo una sola pasada honesta de
slicing, como manda la regla, y ningún corte cohesivo entra en 400:

- #37: de 1050 líneas, **470 son tests**. Partir el hook del componente dejaría
  `useScrollEdges` sin consumidor en `main` (código muerto) y el componente sin su
  integración con Tabs. La regla prohíbe explícitamente sacar tests para entrar.
- #38: de 511, ~300 son tests. Partirlo por overlay duplicaría la máquina de estados en
  cada componente, que es justo lo que el helper compartido evita.

**Verificación por punto de la cadena** (no sólo en la punta): se corrió la regresión
visual en el tip de cada slice — 66 passed en `771dc97`, `0e2bce7` y `bbc7a23` (66 es el
número correcto antes de que T5 sume su vista), y 67 en `1bb1e29` y en la punta. Así cada
PR de la cadena tiene CI verde por separado, no sólo el acumulado.

**Pendiente, decisión del usuario:** `origin/feat/api-selection` quedó mergeada en `main`
(PR #25) y es una rama muerta borrable. No se tocó.
