# Motion unification — `@capy/ui`

**Objetivo:** una sola fuente de verdad para el movimiento, intrínseco al componente, siempre activo, y UN switch de accesibilidad que lo apaga todo desde un lugar. Pedido de Nico: "consistencia, una sola fuente de verdad, siempre activo, que no haya que hacer mil cosas para que ande". Autorizado "hacelo todo" (migración completa, no incremental) el 2026-10-16.

**TDD:** off (demo/design-system; se valida con `pnpm check` + QA headless en localhost:5174). Runner: vitest.

## Hallazgos del audit (2026-10-16)
- Tokens compartidos `--capy-ease`, `--capy-dur-fast/base/slow` existen (suave.css:21-24) pero se usan en **4 lugares**; ~35 sitios tienen duración/curva hardcodeadas (3 cubic-bezier distintos repetidos). `--capy-dur-slow` sin uso.
- Offcanvas tiene tokens PROPIOS (`--capy-offc-ease`, `--capy-offc-dur-in/out`).
- ContextPanel no anima al abrir: la transición está solo en `.is-collapsed` (navigation.css:468-473); al desplegar cae al base sin transición → salta. Fix: transición en `.capy-ctxpanel` base + mantener contenido montado (opacity) como hace CapyContextSlot.
- NO hay switch global. reduced-motion parcheado por archivo (15), con agujeros + bug de especificidad: PhotoView y ShapeSheet siguen animando bajo reduced-motion (overlays.css:36-40/63-68 sin scope pierde contra la regla base anidada).
- PhotoView: por código está acotado a min(280px, vw-32, vh-32); el blancazo gigante NO es por "sin imagen" (no hay branch imagen/iniciales) → sospecha: rect mal calculado por ancestro con `transform`/`filter`, o CSS viejo. Bugs reales: salto de radio (thumbnail 11px cuadrado vs fly 999px), reduced-motion inefectivo, tokens hardcodeados.
- Sin exit animation al desmontar: Modal/Confirm/Loading, SplitModal, CommandPalette, Dropdown, ContextMenu, AccountMenu, Select/Autocomplete popups, legacy .capy-off, DatePicker, Tour, Bulk/Unsaved bars, Annotation. (Toasts sí tienen exit.)
- Hook-point del switch: `data-motion="reduced"` en `.capy-suave` (CapyShell.tsx:55-59) vía `useCapyThemeState` (hooks/useCapyTheme.ts), con MOTION_KEY persistido; catch-all CSS que apaga todo; OR con el `prefers-reduced-motion` del SO; paths JS (CapyModal.tsx:43-45, CapyPhotoView.tsx:96-98) leen el atributo.

## Tareas
- [x] T1 — Backbone (HECHO, verificado headless). `motion: auto|reduced` en useCapyThemeState + MOTION_KEY persistido; `data-motion="reduced"` en el root (CapyShell); regla CSS única al tope de suave.css que apaga toda animación/transición (via `@media prefers-reduced-motion` del SO + `[data-motion="reduced"]` in-app), `!important` → de paso mata el bug de especificidad de PhotoView/ShapeSheet; toggle "Movimiento" (Automático/Reducido) en ConfigDemo; `CapyMotion` exportado en el barrel. 561 tests verdes. QA: data-motion null→reduced→null y transición 0.15s→1e-05s→0.15s. PENDIENTE menor: que los paths JS (CapyModal grow, CapyPhotoView FLIP) lean el flag para saltarse el setup (hoy la CSS igual los hace instantáneos, así que es sólo ahorro de trabajo, no visual).
- [x] T2 — Unificar tokens (HECHO, verificado headless: fast=0.15s base=0.28s slow=0.4s ease=cubic-bezier(0.4,0,0.2,1) resuelven en `.capy-suave`):
  - [x] Tanda 1 — EASES: las 3 cubic-bezier custom `(0.2,0.8,0.2,1)`/`(0.16,0.84,0.44,1)`/`(0.2,0.84,0.4,1)` → `var(--capy-ease)` en los 6 archivos (sd modo literal). Queda sólo la definición de `--capy-ease`. Check verde, 561 tests.
  - [x] Tanda 1b — OFFCANVAS sin tokens propios: `--capy-offc-ease: var(--capy-ease)`, `--capy-offc-dur-in: var(--capy-dur-slow)`, `--capy-offc-dur-out: var(--capy-dur-base)`; backdrop-exit y resize-handle tokenizados. Deriva 100% de la fuente compartida. (Timing pasa de .34/.24 a .4/.28 — un pelín más lento, mismo feel.)
  - [x] Tanda 2 — DURACIONES en suave.css (~35 sitios) a `--capy-dur-fast/base/slow`. Snap por cercanía (±.05s en algunos). `--capy-dur-slow` ya tiene uso (Offcanvas). Check verde.
  - [x] Tanda 2b — DURACIONES en CSS de componentes (navigation, CapyPageHeader, inputsExtra, FilterChips, Select, CommandPalette, AccessCard, feedback, Table, SplitModal, Modal, Autocomplete, Annotation, UnsavedBar, BulkBar) a `--capy-dur-fast/base`. Mapeo: 0.1/.12/.14/.15/.18/.2 → fast; .22/.3 → base. SE DEJARON intencionalmente: 0.08s (micro-press), 0.8s/2.4s (loops spinner), fallbacks del Offcanvas, 0.01ms (gate reduced-motion), 0s. 561 tests verdes.
- [x] T3 — ContextPanel: animación de apertura. CAUSA: `transition: width` vivía SOLO en `.is-collapsed`; React reusa el mismo `<aside>` (solo cambia la clase), así al cerrar la transición estaba presente (anima) pero al abrir caía al base sin transición (saltaba). FIX: moví `transition: width,padding var(--capy-dur-base) var(--capy-ease)` al base `.capy-ctxpanel` (suave.css:1077) y saqué la de `.is-collapsed` (navigation.css). Reduced-motion lo cubre el gate global. Verificado a nivel propiedad computada (`transition-property: width, padding` en estado desplegado); NO pude manejar el colapso del demo controlado headless (3 toggles en la página: shell + instancia demo) → confirmación visual del movimiento queda para Nico. Check verde.
- [ ] T4 — PhotoView: reproducir el rect gigante en browser, arreglar rect + salto de radio + reduced-motion.
- [ ] T5 — (después) exit animations de los overlays que hoy desmontan sin salida.

## Bugs del motor encontrados y arreglados
- [x] useSlidingIndicator: el indicador deslizante "bajaba desde el ítem viejo" al reaparecer. Causa: cuando el activo se iba de una lista (pasa a otra sección), `measure()` sacaba `is-visible` pero conservaba `is-ready` + la posición vieja; al volver, animaba el traslado desde ahí. Fix: al ocultar (`el` null) sacar también `is-ready` → la próxima aparición coloca el indicador de una (snap) en el ítem nuevo. Beneficia rail/tabs/panel (motor compartido). Verificado headless con los pasos de Nico (portal: Te toca a vos → Administrativo → Todos mis trámites): sección1 queda `is-ready:false` al perder el activo y reaparece en 117px sin deslizar. Check verde.

## Infra: dev server HMR roto (2026-10-16)
- SÍNTOMA: Nico reportaba que el select no mostraba el valor elegido y que un dropdown abría "en el lugar equivocado" (detached, arriba). En server limpio headless NINGUNO reproduce: elegir Arquitectura → trigger muestra "Arquitectura"; 2do select abre su menú con dx=0, gapY=6 bajo su disparador. El componente CapySelect está bien.
- CAUSA REAL: había DOS `pnpm dev` corriendo a la vez; el HMR quedó congelado (último update 05:23am) y Vite caía en silencio entre 5173/5174 (sin `server.port`). La pestaña de Nico (5174) estaba atada al server podrido → renderizaba JS/CSS viejo e inconsistente.
- FIX: maté los duplicados, dejé UN solo server, y fijé el demo a `server: { port: 5174, strictPort: true }` (vite.demo.config.ts) → un segundo `pnpm dev` ahora falla fuerte en vez de forkear y pisar el HMR. Nico: UN hard reload de localhost:5174.

## Bug del motor: slide entre listas distintas (2026-10-16)
- SÍNTOMA: al cambiar de categoría en el rail (ej. Navegación → Fundamentos) la lista del panel lateral se reemplaza y el indicador DESLIZABA desde la posición vieja hasta el nuevo activo, en vez de aparecer de una.
- CAUSA: `useSlidingIndicator` conservaba `is-ready` al cambiar `children` (deps), así que el cambio de transform se animaba aunque la lista fuera otra. El fix anterior solo cubría "el activo se va de la lista" (findActive null).
- FIX: `prevActiveRef` guarda el último nodo activo. En `measure`, si el nodo previo existe y quedó `!isConnected` (la lista se reemplazó), se saca `is-ready` → snap. Si sigue montado (misma lista, el activo se movió) → se mantiene → slide. Verificado headless (MutationObserver, reduced-motion off): categoría = is-ready off→transform→on (snap); within-list = is-ready on durante el cambio (slide). 577 tests verdes.

## Jerarquía de z-index (2026-10-16)
- Escala de tokens en suave.css: `--capy-z-sticky(100)/drawer(500)/dropdown(1000)/modal(1500)/popover(1800)/toast(2000)/tooltip(2100)`. Es el estándar de capas. Remapeo de overlays existentes = incremental y verificado (hay overlays dentro de overlays, ej. select dentro de modal), NO big-bang. 1er consumidor: CapyAnnotation portaleado (popover).

## QA backlog de la ráfaga de Nico (fuera de movimiento, pendiente)
- [ ] CapyUnsavedBar: el footer quedó "gigante" vs la app real — bajar padding/altura.
- [ ] useUnsavedGuard: corregir el copy de la demo (sí soporta nav interna/cierre de modal vía confirmLeave()).
- [ ] CapyAccessCard: confirmar en pixeles si se ve "más oscura" (por CSS es --capy-card blanco).
- [ ] CapyPanelGroup: overflow en su demo + DECISIÓN abierta: ¿fundir el grupo plegable dentro de CapyContextPanel?
- [ ] Tabla: ejemplo virtualizado con inputs + seleccionable (demo).
- [ ] Pantalla /flujos/acta: la tabla no matchea los cambios de la app real de trámites (revisar).

## Hecho hoy (antes de esta feature)
- Sombra sticky: solo la última columna fija la dibuja (is-sticky-last). 561 tests.
- Tabla "llenar alto": 20 filas con paginado real, sin vacío.
- CapyAnnotation: `cursor: help` en hover (en vez del I-beam de texto).
