# Motion unification — `@kapiuara/ui`

**Objetivo:** una sola fuente de verdad para el movimiento, intrínseco al componente, siempre activo, y UN switch de accesibilidad que lo apaga todo desde un lugar. Pedido de Nico: "consistencia, una sola fuente de verdad, siempre activo, que no haya que hacer mil cosas para que ande". Autorizado "hacelo todo" (migración completa, no incremental) el 2026-10-16.

**TDD:** off (demo/design-system; se valida con `pnpm check` + QA headless en localhost:5174). Runner: vitest.

## Hallazgos del audit (2026-10-16)

- Tokens compartidos `--kapiuara-ease`, `--kapiuara-dur-fast/base/slow` existen (suave.css:21-24) pero se usan en **4 lugares**; ~35 sitios tienen duración/curva hardcodeadas (3 cubic-bezier distintos repetidos). `--kapiuara-dur-slow` sin uso.
- Offcanvas tiene tokens PROPIOS (`--kapiuara-offc-ease`, `--kapiuara-offc-dur-in/out`).
- ContextPanel no anima al abrir: la transición está solo en `.is-collapsed` (navigation.css:468-473); al desplegar cae al base sin transición → salta. Fix: transición en `.kapiuara-ctxpanel` base + mantener contenido montado (opacity) como hace KapiuaraContextSlot.
- NO hay switch global. reduced-motion parcheado por archivo (15), con agujeros + bug de especificidad: PhotoView y ShapeSheet siguen animando bajo reduced-motion (overlays.css:36-40/63-68 sin scope pierde contra la regla base anidada).
- PhotoView: por código está acotado a min(280px, vw-32, vh-32); el blancazo gigante NO es por "sin imagen" (no hay branch imagen/iniciales) → sospecha: rect mal calculado por ancestro con `transform`/`filter`, o CSS viejo. Bugs reales: salto de radio (thumbnail 11px cuadrado vs fly 999px), reduced-motion inefectivo, tokens hardcodeados.
- Sin exit animation al desmontar: Modal/Confirm/Loading, SplitModal, CommandPalette, Dropdown, ContextMenu, AccountMenu, Select/Autocomplete popups, legacy .kapiuara-off, DatePicker, Tour, Bulk/Unsaved bars, Annotation. (Toasts sí tienen exit.)
- Hook-point del switch: `data-motion="reduced"` en `.kapiuara-suave` (KapiuaraShell.tsx:55-59) vía `useKapiuaraThemeState` (hooks/useKapiuaraTheme.ts), con MOTION_KEY persistido; catch-all CSS que apaga todo; OR con el `prefers-reduced-motion` del SO; paths JS (KapiuaraModal.tsx:43-45, KapiuaraPhotoView.tsx:96-98) leen el atributo.

## Tareas

- [x] T1 — Backbone (HECHO, verificado headless). `motion: auto|reduced` en useKapiuaraThemeState + MOTION_KEY persistido; `data-motion="reduced"` en el root (KapiuaraShell); regla CSS única al tope de suave.css que apaga toda animación/transición (via `@media prefers-reduced-motion` del SO + `[data-motion="reduced"]` in-app), `!important` → de paso mata el bug de especificidad de PhotoView/ShapeSheet; toggle "Movimiento" (Automático/Reducido) en ConfigDemo; `KapiuaraMotion` exportado en el barrel. 561 tests verdes. QA: data-motion null→reduced→null y transición 0.15s→1e-05s→0.15s. PENDIENTE menor: que los paths JS (KapiuaraModal grow, KapiuaraPhotoView FLIP) lean el flag para saltarse el setup (hoy la CSS igual los hace instantáneos, así que es sólo ahorro de trabajo, no visual).
- [x] T2 — Unificar tokens (HECHO, verificado headless: fast=0.15s base=0.28s slow=0.4s ease=cubic-bezier(0.4,0,0.2,1) resuelven en `.kapiuara-suave`):
  - [x] Tanda 1 — EASES: las 3 cubic-bezier custom `(0.2,0.8,0.2,1)`/`(0.16,0.84,0.44,1)`/`(0.2,0.84,0.4,1)` → `var(--kapiuara-ease)` en los 6 archivos (sd modo literal). Queda sólo la definición de `--kapiuara-ease`. Check verde, 561 tests.
  - [x] Tanda 1b — OFFCANVAS sin tokens propios: `--kapiuara-offc-ease: var(--kapiuara-ease)`, `--kapiuara-offc-dur-in: var(--kapiuara-dur-slow)`, `--kapiuara-offc-dur-out: var(--kapiuara-dur-base)`; backdrop-exit y resize-handle tokenizados. Deriva 100% de la fuente compartida. (Timing pasa de .34/.24 a .4/.28 — un pelín más lento, mismo feel.)
  - [x] Tanda 2 — DURACIONES en suave.css (~35 sitios) a `--kapiuara-dur-fast/base/slow`. Snap por cercanía (±.05s en algunos). `--kapiuara-dur-slow` ya tiene uso (Offcanvas). Check verde.
  - [x] Tanda 2b — DURACIONES en CSS de componentes (navigation, KapiuaraPageHeader, inputsExtra, FilterChips, Select, CommandPalette, AccessCard, feedback, Table, SplitModal, Modal, Autocomplete, Annotation, UnsavedBar, BulkBar) a `--kapiuara-dur-fast/base`. Mapeo: 0.1/.12/.14/.15/.18/.2 → fast; .22/.3 → base. SE DEJARON intencionalmente: 0.08s (micro-press), 0.8s/2.4s (loops spinner), fallbacks del Offcanvas, 0.01ms (gate reduced-motion), 0s. 561 tests verdes.
- [x] T3 — ContextPanel: animación de apertura. CAUSA: `transition: width` vivía SOLO en `.is-collapsed`; React reusa el mismo `<aside>` (solo cambia la clase), así al cerrar la transición estaba presente (anima) pero al abrir caía al base sin transición (saltaba). FIX: moví `transition: width,padding var(--kapiuara-dur-base) var(--kapiuara-ease)` al base `.kapiuara-ctxpanel` (suave.css:1077) y saqué la de `.is-collapsed` (navigation.css). Reduced-motion lo cubre el gate global. Verificado a nivel propiedad computada (`transition-property: width, padding` en estado desplegado); NO pude manejar el colapso del demo controlado headless (3 toggles en la página: shell + instancia demo) → confirmación visual del movimiento queda para Nico. Check verde.
- [x] T4 — PhotoView: arreglar rect + salto de radio + reduced-motion. HECHO (PR #35, commit `0e2bce7`). No hizo falta reproducir el rect gigante en browser: la causa estaba a la vista en el código. (a) `borderRadius: 999` estaba hardcodeado asumiendo thumbnail circular, así que con un thumbnail cuadrado el vuelo arrancaba como píldora y saltaba → ahora lee el radio computado al abrir y `photoFlyStyle` lo recibe por parámetro, sin tocar el DOM. (b) El rect se capturaba una sola vez al abrir → ahora re-mide con `onViewportChange` y sólo actualiza si cambió, sin tocar la máquina de estados. (c) **Reduced-motion ya estaba bien**: `KapiuaraPhotoView.tsx:77` resuelve con `photoCloseFallbackDelay` y el movimiento en `suave.css:2752` ya usaba `var(--kapiuara-ease)`; no había ninguna regla muerta que borrar (ver también el item D de `ui-review-backlog.md`, que decía lo contrario).
- [x] T5 — exit animations de los overlays que hoy desmontan sin salida. HECHO (PR #38, commit `02e9ed9`). Un solo helper, `useExitPresence(open, ref)`, con su lógica pura en `exitPresenceLogic.ts`. La espera sale del CSS computado reusando `maxTransitionMs`, termina en el `animationend`/`transitionend` del propio elemento y deja el timer de red. Con salida: Modal, Confirm, SplitModal, Popover y AccountMenu. **Cero tests existentes tocados**, porque si no hay animación que esperar o hay reduced-motion cierra en el mismo commit. Quedan sin salida a propósito los diálogos imperativos (`KapiuaraDialogHost` desmonta apenas se resuelve el store) y `LoadingDialog`, que es bloqueante.

## Bugs del motor encontrados y arreglados

- [x] useSlidingIndicator: el indicador deslizante "bajaba desde el ítem viejo" al reaparecer. Causa: cuando el activo se iba de una lista (pasa a otra sección), `measure()` sacaba `is-visible` pero conservaba `is-ready` + la posición vieja; al volver, animaba el traslado desde ahí. Fix: al ocultar (`el` null) sacar también `is-ready` → la próxima aparición coloca el indicador de una (snap) en el ítem nuevo. Beneficia rail/tabs/panel (motor compartido). Verificado headless con los pasos de Nico (portal: Te toca a vos → Administrativo → Todos mis trámites): sección1 queda `is-ready:false` al perder el activo y reaparece en 117px sin deslizar. Check verde.

## Infra: dev server HMR roto (2026-10-16)

- SÍNTOMA: Nico reportaba que el select no mostraba el valor elegido y que un dropdown abría "en el lugar equivocado" (detached, arriba). En server limpio headless NINGUNO reproduce: elegir Arquitectura → trigger muestra "Arquitectura"; 2do select abre su menú con dx=0, gapY=6 bajo su disparador. El componente KapiuaraSelect está bien.
- CAUSA REAL: había DOS `pnpm dev` corriendo a la vez; el HMR quedó congelado (último update 05:23am) y Vite caía en silencio entre 5173/5174 (sin `server.port`). La pestaña de Nico (5174) estaba atada al server podrido → renderizaba JS/CSS viejo e inconsistente.
- FIX: maté los duplicados, dejé UN solo server, y fijé el demo a `server: { port: 5174, strictPort: true }` (vite.demo.config.ts) → un segundo `pnpm dev` ahora falla fuerte en vez de forkear y pisar el HMR. Nico: UN hard reload de localhost:5174.

## Bug del motor: slide entre listas distintas (2026-10-16)

- SÍNTOMA: al cambiar de categoría en el rail (ej. Navegación → Fundamentos) la lista del panel lateral se reemplaza y el indicador DESLIZABA desde la posición vieja hasta el nuevo activo, en vez de aparecer de una.
- CAUSA: `useSlidingIndicator` conservaba `is-ready` al cambiar `children` (deps), así que el cambio de transform se animaba aunque la lista fuera otra. El fix anterior solo cubría "el activo se va de la lista" (findActive null).
- FIX: `prevActiveRef` guarda el último nodo activo. En `measure`, si el nodo previo existe y quedó `!isConnected` (la lista se reemplazó), se saca `is-ready` → snap. Si sigue montado (misma lista, el activo se movió) → se mantiene → slide. Verificado headless (MutationObserver, reduced-motion off): categoría = is-ready off→transform→on (snap); within-list = is-ready on durante el cambio (slide). 577 tests verdes.

## Jerarquía de z-index (2026-10-16)

- Escala de tokens en suave.css: `--kapiuara-z-sticky(100)/drawer(500)/modal(1000)/dropdown(1500)/popover(1800)/toast(2000)/tooltip(2100)`. OJO: **dropdown va ARRIBA del modal** (un select/menú dentro de un modal legacy tiene que verse); al principio estaba al revés y se corrigió.
- [x] REMAPEO COMPLETO (2026-10-16): los 26 overlays globales migrados al token (25 CSS + 1 inline en KapiuaraAccountMenu.tsx). Bandas: sticky = pageheader/bulkbar/unsavedbar/fab; drawer = ctxslot (+backdrop/reopen con `-1`/`-2`) y off-overlay legacy; modal = modal-overlay legacy + loading/tour/photo con offsets `+5/+10/+20`; dropdown = select, autocomplete, `.kapiuara-menu`, `.kapiuara-pop`, datepicker, ctxmenu-backdrop, account-backdrop (ctxmenu y account panel en `+1`); toast = toasts; tooltip = tip-bubble/tip-hover/rail-tip. Los z-index LOCALES (0-4: celdas de tabla, píldoras de rail/tabs/segmented, grips de resize, número del wizard) NO se tocaron.
- Verificado headless en server FRESCO (el HMR viejo daba valores stale — gotcha del repo): toasts 2000, tip 2100, ctxmenu/acct 1501, photo 1020, loading 1005, tour 1010, select/autocomplete 1500, modal 1000, fab 100. Relaciones OK: select>modal, toast>modal, tooltip>menús. `pnpm check` verde (581 tests).
- CAMBIOS DE COMPORTAMIENTO (intencionales, mejoras): toasts pasan de 80 (enterrados bajo casi todo) a 2000 (visibles sobre modales); tooltips de 1000 (bajo el select 9999) a 2100 (arriba de todo). Casos de regresión sólo si dos overlays raros coexisten (photo vs ctxmenu, account vs modal legacy) → improbables.

## QA backlog de la ráfaga de Nico (fuera de movimiento, pendiente)

- [x] KapiuaraUnsavedBar: el footer quedó "gigante" vs la app real. HECHO (PR #36, commit `bbc7a23`): sus `KapiuaraButton` (y los de `KapiuaraBulkBar`) pasan a `size="sm"`, que era la causa del alto. **Ojo:** el cambio no aparece en ninguna captura del catálogo, así que no queda cubierto por la regresión visual; confirmar en pantalla.
- [x] useUnsavedGuard: demo con nav interna cableada. NO es bug del hook: `beforeunload` sólo cubre recarga/cierre de pestaña; la nav interna la cablea la app con `await confirmLeave()` (la librería no intercepta un router arbitrario). El rail del playground es nav global y no pasa por el guard → no frena. FIX: mini-rail de secciones en el demo cuya navegación pasa por `goTo`→`confirmLeave`; verificado headless (nav limpia pasa sin alerta, con cambios abre el confirm, Quedarme se queda, Descartar navega). 581 tests. Commit 3499020.
- [x] KapiuaraAccessCard: confirmar en pixeles si se ve "más oscura" (por CSS es --kapiuara-card blanco). **CONFIRMADO Y RESUELTO (2026-10-24).** Medido sobre la baseline que ya existía, `visual/__screenshots__/light-layout-external-nav.png`: se localizó la card por su borde (`--kapi-border` #e7e3f4, filas y=724 y y=784) y su interior es **83,2% #ffffff puro** (el resto es antialiasing de texto). O sea que el fondo siempre fue blanco, como decía el CSS. **La percepción tenía otra causa:** `.kapi-accesscard` nunca seteaba `box-shadow`, así que era una card blanca **plana** al lado de `.kapi-card`, que sí tiene `--kapi-shadow-card` — no se veía más oscura, se veía hundida. Y el CSS ya declaraba `box-shadow` en su `transition` sin que nada lo seteara nunca: código muerto que delataba la intención original. Fix: `.kapi-accesscard:hover` toma la misma elevación que `.kapi-card--interactive` (`--kapi-shadow-card-hover`) y el mismo `translateY(-2px)`, con `transform` sumado a la transición. Decisión de diseño reversible en una línea si no gusta.
- [x] KapiuaraPanelGroup: overflow en su demo — CAUSA: `.kapiuara-ctxpanel` tiene `height:100%` (panel de shell full-height) y dentro de la DemoCard estiraba a 800px (viewport) desbordando 229px. FIX: `height:auto` inline en el aside del demo (verificado headless: aside 308px, 64px de aire bajo la card; 581 tests). DECISIÓN abierta: ¿fundir el grupo plegable dentro de KapiuaraContextPanel?
- [x] Tabla: ejemplo virtualizado con inputs + seleccionable (demo). **HECHO (2026-10-24).** Ya existían por separado la pestaña "Virtualizada" (5.000 filas, `virtual` + `selectable`) y la "Editables" (inputs en celda); faltaba la combinación, que es la que tiene el filo: con `virtual` la fila se **desmonta** al salir del rango visible, así que el valor del input no puede vivir en la fila. Se extrajo la columna `noteColumn` a una sola definición, memoizada, y la combinación vive en su **propia** pestaña, "Virtualizada + editable", con el valor en el estado de la pantalla indexado por id. Va aparte a propósito: meterla en la pestaña "Virtualizada" contaminaba su instrumento de render-count, porque tipear invalida las celdas visibles (la celda depende del valor). Ese detalle lo señaló un finding consultivo de la revisión (`R3-virtual-columns-identity`). Lo prueba `demo/views/DataDemo.test.tsx` (3 tests): que virtualiza (dibuja un puñado de filas, no 5.000), que es seleccionable y editable a la vez, y que el valor tipeado sobrevive al desmontaje de la fila (se cambia de pestaña, que desmonta la tabla entera, y vuelve con el valor). Sobre baselines: mientras la tabla vivía en la pestaña "Virtualizada" no movía ninguna (el tab por defecto es "Completa"). Al mudarla a su **propia** pestaña, la barra de tabs cambió y sí movieron dos, `light-data-tabla.png` y `dark-data-tabla.png`: actualizadas y re-verificadas 67/67.
- [x] Pantalla /flujos/acta: la tabla no matchea los cambios de la app real de trámites (revisar). **CERRADO por decisión del usuario (2026-10-24)**, textual: _"lo de acta man es una demo no debe ser anda raro sol oes demo de como se veria pero n oalgo real en si"_. La premisa del ítem era comparar contra la app real de trámites, y la pantalla no pretende espejarla: es una demo de cómo se vería. Se verificó que no hubiera un defecto aparte de la comparación: `ActaDemo.tsx` renderiza, está cubierta por la baseline `light-flujos-acta.png` y pasa la regresión visual.

## Hecho hoy (antes de esta feature)

- Sombra sticky: solo la última columna fija la dibuja (is-sticky-last). 561 tests.
- Tabla "llenar alto": 20 filas con paginado real, sin vacío.
- KapiuaraAnnotation: `cursor: help` en hover (en vez del I-beam de texto).

## Consolidación del gate de lifts (2026-10-24)

Auditoría del switch de movimiento, a partir de un hover-lift nuevo en `KapiCard`. `CLAUDE.md`
promete dos disparadores (`data-motion="reduced"` in-app + `@media (prefers-reduced-motion)` del
SO), pero los `transform` de `:hover`/`:active` no lo cumplían: el gate global apaga las
**duraciones**, y un transform se aplica igual, de golpe.

Estado que se encontró (nomenclatura nueva, prefijo `kapi`):

| lift / press                                                             | cobertura previa                                   |
| ------------------------------------------------------------------------ | -------------------------------------------------- |
| `.kapi-btn:hover`, `.kapi-fab:hover` (`translateY(-1px)`)                | sólo el disparador del SO                          |
| `.kapi-btn:active`, `.kapi-qa:active`, `.kapi-fab:active` (`scale(.95)`) | sólo el disparador del SO                          |
| `.kapi-rail__item:active` (`scale(.95)`)                                 | sólo el SO, en un `@media` local de `KapiRail.css` |
| `.kapi-fab-main:active` (`scale(.93)`)                                   | **ninguna**                                        |
| `.kapi-stepper__btn:active` (`scale(.95)`)                               | **ninguna**                                        |

Ahora los 10 selectores (los de arriba, `.kapi-card--interactive:hover` y `.kapi-accesscard:hover`) viven en las **dos**
listas del gate del tope de `kapi.css`, que es su hogar documentado, y se apagan con
`transform: none !important` — el `!important` hace falta porque el gate precede a las reglas que
definen los lifts, y con igual especificidad ganaría el lift por orden. Se borraron el reset viejo
de `kapi.css` (que cubría 5 selectores y vivía lejos del gate), el `@media` local de `KapiRail.css`
y los dos de `KapiCard.css`. También se quitó `.kapi-card--interactive:active { translateY(0) }`,
redundante: `:hover:not(:active)` ya excluye el press.

Lo sostiene `src/styles/motionLifts.test.ts`: escanea todo el CSS, junta cada selector de
`:hover`/`:active` con un `transform` real (ignora `none`) y exige que esté en las dos listas. Se
verificó que puede fallar: un lift sin cobertura lo pone en rojo y lo nombra.

Evidencia: `pnpm check` verde (tokens 19, access 40, ui 1998 tests / 197 archivos), `build` y
`build:demo` verdes, regresión visual 67/67 con las baselines sin tocar (las capturas no toman
hover ni `:active`). El diff del CSS emitido contra `abf1a70` da exactamente 9 diferencias, todas
intencionales: las 5 reglas del hover-lift de la card y las 4 del movimiento de esta consolidación.
