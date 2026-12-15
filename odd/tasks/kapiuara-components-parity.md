# @kapiuara/ui — paridad de componentes (completar el design system)

**Objetivo:** llevar `@kapiuara/ui` al nivel de un design system maduro (MUI/Chakra/Radix/shadcn) agregando los componentes que faltan, priorizando los que ya existen como markup suelto en las pantallas (formalizarlos = mejor código + paridad).

**Estándar por componente (acceptance):** TS tipado + exportado, CSS bajo `.kapiuara-suave` con tokens + dark mode (reusar lo existente, no duplicar), lógica pura separada + vitest cuando haya lógica, barrel export en su categoría + `src/index.ts`, demo navegable en el catálogo. `pnpm check` + `pnpm build:demo` verdes. No romper pantallas existentes.

**Nota:** el repo está bajo git (remoto `github.com/nicolas-arquiel/kapiuara`, 32 PRs mergeados). Mirror Engram: el seguimiento vive en este archivo.

## Inventario existente (no duplicar)

Inputs: Button, IconButton, Input, Field, Select, Checkbox, Radio, Switch, Segmented, DatePicker, FileUpload, CheckCard.
Data: Table. Display: Avatar, Badge. Feedback: Alert, Fab, Skeleton, Toast, Tour.
Overlays: Modal, Confirm, Offcanvas(+Stack), Dropdown, Tooltip, ContextMenu, Loading, PhotoView, ShapeSheet.
Layout: Shell, Rail, ContextSlot. Navigation: Wizard, ContextPanel, CollapsiblePanel.

## Ola 1 — estructurales (ya hay CSS/markup suelto) ✅ HECHA (218 tests, build verde)

- [x] KapiuaraTabs — `navigation/KapiuaraTabs.tsx` + `tabsLogic.ts`/test. Reusa `.kapiuara-tabs`/`.kapiuara-tab`. Bonus: roving tabindex + flechas/Home/End.
- [x] KapiuaraProgress — `feedback/KapiuaraProgress.tsx` + `progressLogic.ts`/test. Lineal + `variant="circle"` (SVG). CSS `.kapiuara-progress*` nuevo (4 tonos, 3 tamaños, reduced-motion).
- [x] KapiuaraCard — `layout/KapiuaraCard.tsx` + `cardLogic.ts`/test. API doble: props (`title`/`actions`/`footer`/`flush`) y compuesta (`KapiuaraCardHeader/Body/Footer`).
- [x] KapiuaraStat — `display/KapiuaraStat.tsx` + `statLogic.ts`/test. Reusa `.kapiuara-statcard`; agrega `--{tone}`.
- [x] KapiuaraBreadcrumb — `navigation/KapiuaraBreadcrumb.tsx` + `breadcrumbLogic.ts`/test. Reusa `.kapiuara-breadcrumb`.
- [x] KapiuaraTimeline — `display/KapiuaraTimeline.tsx` + `timelineLogic.ts`/test. CSS `.kapiuara-timeline*` nuevo (el `.scr-tl` era sólo del demo).
- Catálogo: grupo nuevo "Display" (Stat+Timeline); Tabs/Breadcrumb→Navegación; Progress→Feedback; Card→Layout. No se tocaron pantallas.
- Pendiente de ojo: render visual (SVG ring, flush card, íconos en tabs), dark mode, tonos de Stat.

## Ola 2 — utilitarios ✅ HECHA (242 tests, build verde)

- [x] KapiuaraPagination — `data/KapiuaraPagination.tsx`. Reusa `computePagination` + `.kapiuara-tablefoot` (CSS de librería).
- [x] KapiuaraAccordion — `navigation/KapiuaraAccordion.tsx` + `accordionLogic.ts`/test. single/multi, controlado o no, anim grid-rows + reduced-motion.
- [x] KapiuaraEmpty — `feedback/KapiuaraEmpty.tsx`. CSS `.kapiuara-empty*` propio (el `.scr__empty` era demo-only).
- [x] KapiuaraDescriptionList — `display/KapiuaraDescriptionList.tsx` + test. CSS `.kapiuara-dl*` (soporta columnas; `.kapiuara-kv` era sólo inline).
- [x] KapiuaraDivider — `layout/KapiuaraDivider.tsx` + test. Reusa `.kapiuara-divider`; agrega vertical + con label.
- [x] KapiuaraTag — `display/KapiuaraTag.tsx` + `tagLogic.ts`/test. Chip removible (× con `removeLabel`), tonos/tamaños como Badge.
- Catálogo: Paginación→Data, Acordeón→Navegación, Estado vacío→Feedback, Divisor→Layout, "Descripción y tags"→Display.

## Ola 3 — inputs que faltan ✅ HECHA (281 tests, build verde)

- [x] KapiuaraTextarea — `inputs/KapiuaraTextarea.tsx` + `textareaLogic.ts`/test. Autosize + maxRows. (tipo `KapiuaraTextareaFieldProps` por choque con `KapiuaraTextareaProps` de KapiuaraInput.)
- [x] KapiuaraSlider — `inputs/KapiuaraSlider.tsx` + `sliderLogic.ts`/test. Range con valor snappeado al step, 4 tonos.
- [x] KapiuaraNumberStepper — `inputs/KapiuaraNumberStepper.tsx` + `numberStepLogic.ts`/test. Tipeo libre, commit clamped en blur/Enter; +/- y flechas.
- [x] KapiuaraRating — `inputs/KapiuaraRating.tsx` + `ratingLogic.ts`/test. Estrellas (lucide), allowHalf, role=slider interactivo / role=img read-only.
- CSS nuevo en `inputs/inputsExtra.css` (sólo tokens → dark mode automático). Demo: "Textarea, slider y rating" en grupo Inputs.

## Extras (pedidos puntuales del usuario) ✅

- [x] KapiuaraAccountMenu — `layout/KapiuaraAccountMenu.tsx`. Popover del botón "Cuenta" del rail (header usuario, Notificaciones+badge, Mi perfil, Configuración, Tema/Fuente vía useKapiuaraThemeState, Cerrar sesión). Reusa `.kapiuara-acct*` ya en librería. Cableado en demo/App.tsx. Portado del front original `AccountMenu.jsx`.
- [x] KapiuaraSplitModal — `overlays/KapiuaraSplitModal.tsx` + `splitModalLayout.ts`/test. Modal con `aside` configurable (side/width/title/footer/open/onClose) lado a lado, scroll independiente, colapsa a columna <900px. Sin aside = idéntico a KapiuaraModal (`display:contents`). Reusa chrome de KapiuaraModal. Patrón "Desglose" (#95/#96).

## Estado: COMPLETO — 18 componentes nuevos (3 olas + 2 extras). 287 tests, pnpm check + build:demo verdes.

Pendiente SOLO de revisión visual del usuario (dark mode, slider thumb, half-star, autosize, split layout/colapso). Mirror Engram pendiente (ambiguous_project).
Deuda conocida pre-existente: `.kapiuara-modal__foot` usa `#fcfbff` hardcodeado (no token) → footer de modales puede verse raro en dark mode. Afecta a TODOS los modales, no sólo SplitModal.

## Ajuste DataDemo (#98/#99) ✅

- [x] KapiuaraTable `card?: boolean` (default false) → `.kapiuara-table-shell--card` con look de `.kapiuara-card` (bg/radio/sombra, overflow hidden, padding). Footer contenido con divisor. No toca las 4 pantallas consumidoras (ninguna pasa `card`; PersonasListView ya tiene su propia card).
- [x] Loading con skeleton reusando `KapiuaraSkeleton`: `loadingRows?: number` (default 5). `isLoading` mantiene el thead y renderiza N filas skeleton (barra 14px/radio 6; flex col en %, resto en px cap por width; check 16px, expander vacío, acciones barra chica). `loadingRows={0}` vuelve al spinner viejo. Empty intacto.
- [x] DataDemo: todas las tablas top-level con `card`; la de carga con `loadingRows={5}`. 287 tests, build:demo verde.
- Pendiente de ojo: look de la card + footer, anchos de las barras skeleton sobre `--kapiuara-surface`, dark mode, sticky header dentro de `overflow:hidden`.

## Ronda paridad catálogo (QA visual contra gestion /v2/componentes) ✅

- [x] Tabla → tabs (DataDemo): 10 variantes en pestañas (KapiuaraTabs) en vez de apiladas.
- [x] KapiuaraTable expandible ASYNC: renderSubComponent monta sólo al abrir (lazy, línea 574) → consulta + skeleton hasta resolver. Tab "Expandible async" (cuentas → subcuentas). Control del consumidor.
- [x] Apoyo de card en demos: `demo/views/DemoCard.tsx` + `demo-card.css` compartidos; InputsDemo (11 secciones) y NavigationDemo los usan. Se acabó lo "pelado". DemoPage NO envuelve en card (por eso faltaba).
- [x] Inputs: fusionado InputsExtra → una sola página ordenada (texto, texto largo, selects c/ opciones ricas, fechas/horas, opciones, segmentado, archivos, slider, stepper, rating). Las fechas/selects estaban pero enterradas. InputsExtraDemo borrado.
- [x] FAB demo (FeedbackDemo): controles posición/draggable/single-vs-speed-dial (como Flotantes de gestion). Componente ya tenía todo.
- [x] Offcanvas: ancho regulable (demo) + desglose COMO OFFCANVAS (no modal) + `side` 4 bordes (right default/left/top/bottom, `height` para top/bottom, helper `offcanvasSide.ts` +10 tests, stacking left espejado, top/bottom sin push). Stack pasa side/height solo (spread).
- [x] Modales demo: tamaños sm/md/lg/full + offcanvas + "desde el botón" (helper `originFromRect` en dialogUtils, `.kapiuara-modal--origin` ya existía). Sin tocar mecánica del modal.
- [x] Panel Personas (ScreenPanels ListPanel): buscador + Nueva persona + Requiere atención (badge 4) + recientes filtrables, como el front original #105. KapiuaraContextPanel ya era parametrizable.
- [x] KapiuaraContextPanel/KapiuaraContextSlot `side: left|right` (default left): placement por order flex, borde correcto, chevron flip. Demo con toggle en NavigationDemo.
- 296 tests, build:demo verde.

## Ronda "hacé todo eso" ✅ (349 tests, build verde)

- [x] KapiuaraIconTile (display): cuadrado tintado, `tone` + `soft` + `size`. Solid = fill tono + ícono contrastante (dark-mode safe, modelo KpiCard). +logic+test.
- [x] KapiuaraAvatarGroup (display): avatares solapados + "+N", reusa KapiuaraAvatar. +logic+test.
- [x] Links externos first-class: KapiuaraRailItem y KapiuaraContextPanelItem ganan `href`/`external`/`newTab` → `<a target=_blank rel=noopener>` + ícono ExternalLink. Items button sin cambios.
- [x] KapiuaraAccessCard (layout): port de AccesoDirectoCard, `href|onClick`, external → ExternalLink vs ChevronRight. +logic+test. Demo nueva ExternalNavDemo.
- [x] KapiuaraCountdown (feedback): chip con tono por umbral (far/near/overdue), tick 1s, SSR-safe. countdownLogic +33 tests.
- [x] Grupo "Hooks / Utilidades" en catálogo: HooksDemo (useKapiuaraThemeState, useUnsavedGuard, useMediaQuery, useDragScroll). useUnsavedGuard sacado de NavigationDemo.
- [x] Catálogo reordenado (flujo tipo gestion, SIN aplanar a 12: se mantiene agrupación por categoría que escala mejor; kapiuara es superset). Fundamentos→Inputs→Data→Navegación→Overlays→Feedback→Display→Layout→Hooks→Config→Pantallas.
- Barrels por categoría actualizados (display/layout/feedback index.ts). Writers NO tocaron index.ts/catalog.tsx (consolidación en una sola pasada para evitar clobber sin git).

## Ronda CanvasForm + Autocomplete ✅ (381 tests, build verde)

- [x] KapiuaraCanvasForm (overlays): form dentro de KapiuaraOffcanvas, footer Guardar/Cancelar, submit async con estado busy (bloquea cierre/backdrop/Escape mientras guarda). Footer submitea el form del body vía `type=submit form={id}`. Zero-dep (sin RHF). canvasFormLogic +test. Demo "Formulario en offcanvas" (overlays).
- [x] KapiuaraAutocomplete<T> (inputs): typeahead free-text, options sync O loadOptions async (debounce 250ms + guard de respuestas stale vía request-id). Teclado ARIA combobox (↑↓ wrap, Enter, Esc), loading/empty. autocompleteLogic +26 tests. Demo "Autocompletado" (inputs, sync + async).
- Barrels overlays/inputs + 2 secciones en catálogo (consolidación en una pasada).

## Pasada QA de código ✅ (385 tests)

- Revisión CSS nuevo: CERO colores hardcodeados → dark mode OK por tokens. Anillo de AvatarGroup = color de card (convencional, se usa dentro de cards). IconTile: solid tone bg + tone-fg, OK.
- [x] FIX Autocomplete dropdown: se recortaba (absolute). Ahora portaleado al root `.kapiuara-suave` (`resolveSuaveRoot`), `position:fixed`, z-index 9999, reposiciona en scroll(capture)+resize. menuPositionFrom() +4 tests. Consistente con KapiuaraSelect.
- LIMITACIÓN conocida (compartida con KapiuaraSelect): un dropdown portaleado al root queda DEBAJO de un `<dialog>` top-layer (KapiuaraModal/KapiuaraOffcanvas usan showModal). O sea Autocomplete DENTRO de un offcanvas/modal (p.ej. en KapiuaraCanvasForm) renderiza el menú detrás. No bitea en el demo (no se usa así). Fix real = portalear al top-layer del dialog; pendiente si se necesita autocomplete-en-offcanvas.

## Pendiente (nice-to-have, no pedido)

- [x] Reorden LITERAL a 12 secciones planas (si el user lo prefiere al agrupado por categoría). **CERRADO SIN HACER, por decisión (2026-10-24).** El usuario delegó el criterio ("si lo ves necesario hacelo") y no es necesario, por tres razones concretas: (1) el encabezado de esta sección ya lo dice, es **"no pedido"** — fue una idea anotada por quien implementó, no un pedido del usuario; (2) **no existe ninguna lista literal de 12 secciones** en este doc ni en el resto, así que el "LITERAL" era hipotético y no hay orden dictado que respetar; (3) el catálogo hoy tiene 13 grupos y 53 secciones, y aplanarlas a 12 entradas implicaría meter ~4 demos por entrada y perder el agrupamiento por categoría, que es el patrón de MUI, Chakra y Radix justamente porque con esa cantidad la navegación plana se vuelve peor. Si en algún momento querés un orden plano específico, el pedido sería la lista concreta de secciones, no el reorden en abstracto.
- [x] Autocomplete dentro de dialog top-layer (si hace falta). **YA FUNCIONABA; lo que faltaba era la prueba (2026-10-24).** `KapiAutocomplete` portalea su menú a `resolveKapiRoot(anchor)` (`src/hooks/kapiRoot.ts`), que ante un `dialog[open]` ancestro devuelve **el dialog** justamente porque está en la top layer: portalear al `.kapi` hermano dejaría el menú pintado debajo y sin poder clickearse, y el z-index no sirve de nada contra la top layer. `KapiSelect` usa el mismo helper. El hueco real era de cobertura: `kapiRoot.test.ts` tenía 2 tests y **ninguno** cubría la rama del dialog, que es la razón de ser del helper. Se agregaron: dos unitarios (prefiere el dialog abierto sobre el ancestro `.kapi`; ignora un dialog cerrado) y uno de integración en `KapiAutocomplete.test.tsx` que monta el combo dentro de un `<dialog open>`, abre el menú y exige que el listbox quede dentro del dialog, con axe limpio.
- Pendiente pasada VISUAL del user en browser (dark mode, animaciones de los 4 lados del offcanvas, grow-from-button del modal, tick del countdown).

## Nota useUnsavedGuard (NO es bug)

Es guard de `beforeunload` (recargar/cerrar pestaña). Por diseño NO frena navegación interna (su doc lo dice). "Me deja cambiar de pestaña" = esperado; probar con F5.

## Rename V2 → Kapiuara ✅ (codemod, 402 tests, build verde)

- Decisión del user: prefijo `Kapiuara` (sobre "sin prefijo" y "diferir"). El `V2` era herencia del "v2 Suave" viejo, sin sentido en librería nueva. Ver memoria [[kapiuara-naming-convention]].
- Codemod ~6200 ocurrencias: `v2toast→kapiuaraToast`, `v2sel→kapiuarasel`, `V2→Kapiuara`, `v2-→kapiuara-` (clases `.kapiuara-*`, tokens `--kapiuara-*`, scope `.kapiuara-suave`) + rename de archivos `*V2*→*Kapiuara*` (ojo: `useV2Theme.ts` no empieza con V2, se renombró aparte). Snapshot pre-rename en scratchpad. Comentario en `@kapiuara/access` nav.ts actualizado.
- Paquete `@kapiuara/ui` sin cambios. Todo nuevo usa `Kapiuara`/`kapiuara-`/`--kapiuara-`.

## Correcciones de demo/pantallas ✅

- [x] Feedback partido en 7 secciones del panel (Toasts y alertas / Skeleton / Cuenta regresiva / Flotantes / Tour / Progress / Estado vacío), cada bloque con DemoCard. Antes era un cajón de sastre.
- [x] Desglose REAL (companion): corregida la copy engañosa; `KapiuaraOffcanvas` ahora tiene prop `companion` (drawer + panel adyacente al lado, un solo `<dialog>`, main no se remonta). Demo = "Nuevo movimiento de caja" + Desglose.
- [x] Primitivas de layout `KapiuaraStack`/`KapiuaraCluster`/`KapiuaraGrid` (layout intrínseco, clases `kapiuara-*x` sin colisión). Demo en Layout.
- [x] Panel del detalle: sacado "Listado" redundante (quedaba "← Volver al listado").
- [x] BUG colapsar ContextPanel: el demo seteaba un `msg` que no se renderizaba → ahora colapsa de verdad (toggle a strip con "Expandir panel").

## UX backlog (user pidió "metele todo", orden elegido)

1. [x] Unsaved guard + barra: `useUnsavedGuard(dirty)` → `confirmLeave()`/`dialogProps` (reusa KapiuaraConfirm) frena nav interna + cierre de modal; `KapiuaraUnsavedBar`. Router-agnóstico (la app engancha confirmLeave en su nav).
2. [ ] Demo "acta de trámite" usando el guard (en curso, wave 2).
3. [ ] Command palette Ctrl+K reusable + atajos (en curso, wave 2).
4. [x] Pulidos: KapiuaraRail separadores + variante `compact` (icon-only + tooltip solo ahí); KapiuaraStat con icono-avatar (reusa KapiuaraIconTile); animación de colapso del panel de carrera.

- Cola (no arrancado): componente "término anotado" (hover→info); jerarquía z-index tokenizada + contrato de personalización por tokens/params; hover-collapse estilo Gmail; FAB grow-from-button; decisión recencia (mock vs `useRecent`).

## Verificación

`pnpm check` (typecheck+lint+format+test) + `pnpm build:demo` tras cada ola. Wave 1 = 417 tests verde. Acta+palette = 437 tests verde.

## Fix tooltip amarillo ✅ (2026-10-15)

- [x] `KapiuaraCountdown` usaba `title={title}` nativo → el SO lo pintaba amarillo-crema (lo que el user vio como "amarillo del rail label"). No era el rail ni un token. Fix: `<KapiuaraTooltip label>` (ink oscuro) + `aria-label`. Gotcha: headless Chrome NO renderiza tooltips de `title` nativo (por eso no salía en QA). Convención: en una librería, NUNCA `title=` para tooltips informativos → `KapiuaraTooltip`.

## Tanda autónoma (2026-10-15 noche) — control total del user, sin preguntas

Decisiones de arquitectura tomadas sin el user (las revisa mañana):

- **Persistencia opt-in**: nuevo `usePersistentState<T>(key, initial, opts?)` (localStorage SSR-safe, try/catch, versionable). Sin `storageKey` → estado en memoria (DS puro, sin sorpresas de storage).
- **Recientes = UX, NO autorización** (respuesta a la consulta repetida del user): `useRecent<T>` guarda lista capada/deduplicada de `{id,label,meta?}` en localStorage. El id es sólo un puntero: la app DEBE re-chequear permisos al abrir (server o `@kapiuara/access`). Si el user manosea el localStorage e inyecta un id prohibido, el guard lo niega igual que tipear la URL. Demo muestra el patrón: filtrar recientes por `can(view, entity)` antes de render → ids prohibidos/tampered caen solos. Hook en la librería + gating en el ejemplo.
- **Tabla**: visibilidad de columnas (menú "Columnas", `hideable`/`alwaysVisible`, controlado-o-interno como sort/selección) + resize de columnas (handle en el borde del `<th>`, `columnWidths` controlado-o-interno, respeta sticky offsets). Persistencia vía `storageKey` en el demo con `usePersistentState`.
- **Offcanvas resize**: prop `resizable` + handle en el borde interno que actualiza la CSS var de ancho; `minWidth`/`maxWidth`/`onResize`; persistible.
- **Animación grow-from-button**: hook `useGrowOrigin` que captura el rect del disparador y setea `transform-origin` para que modal/FAB crezcan DESDE el botón.

### Disciplina no-git (último-que-escribe-pisa)

Cada writer dueño de SUS archivos de componente + un archivo de demo NUEVO. NADIE toca barrels (`index.ts`) ni `catalog.tsx` ni `suave.css` global → los consolido yo. Estilos en el CSS propio del componente.

### Olas

- **Wave A ✅ (467 tests verde, build verde, verificado en browser)**:
  - [x] Hooks: `usePersistentState<T>(key|null, initial, {version?})` (localStorage SSR-safe, key null = memoria pura) + `useRecent(key, {max?})` → `{recents, push, remove, clear}`, dedupe/cap. Demo `RecentDemo` prueba el filtro de permisos: "Guardados: 3 · visibles: 2 · 1 oculto por permiso" (id `x-` guardado pero filtrado). Barrel hooks wireado.
  - [x] Tabla: `columnToggle` (menú "Columnas" con checklist role=menuitemcheckbox, `hideable`/no-hideable), `resizableColumns` (handle role=separator, pointer + flechas 16px), props controlado-o-interno (`columnVisibility`/`columnWidths` + defaults + onChange). tableLogic: `visibleColumnsOf`/`toggleColumnVisibility`/`clampColumnWidth`/`effectiveColumnWidth`/`resizeColumn` + tipos `ColumnVisibility`/`ColumnWidths`. Sticky offsets respetan ancho efectivo. Demo `TableToolsDemo`. Barrel data wireado.
  - [x] Offcanvas: `resizable`/`minWidth`/`maxWidth`/`onResize`; handle en borde interno (role=separator), pointer-capture + flechas, clase `is-resizing` saca transición, oculto en ≤768px. Logic `offcanvasResize.ts` (12 tests). Demo `OffcanvasResizeDemo`. Props sobre `KapiuaraOffcanvasProps` (barrel sin cambios).
- **Wave B ✅ (479 tests verde, build verde, verificado en browser)**:
  - [x] Grow-from-button: hook `useGrowOrigin()` → `{origin, capture(e), clear()}`; `KapiuaraModal` prop `growFrom?: GrowOrigin|null` mide la card en useLayoutEffect, setea `--kapiuara-grow-x/y` y clase `.kapiuara-modal--grow` (scale 0.85→1 desde el origen del botón), reduced-motion safe. Pulido FAB: speed-dial crece desde el rincón (`.kapiuara-fab-wrap--{br,bl,tr,tl}`). Logic `growOriginLogic.ts` (5 tests). Demo `GrowDemo` (modal 3 posiciones + FAB 4 placements). Barrel hooks wireado. Verificado: `--kapiuara-grow-x: 408px` calculado por click; FAB abre Editar/Copiar/Compartir.
  - [x] `KapiuaraAnnotation` (display): término resaltado inline, hover/focus → tooltip (reusa `KapiuaraTooltip`) o popover rico (title+body, flip arriba/abajo, aria-describedby, Escape). Props `underline`/`tone`/`onClick`/`popover`. Logic `annotationLogic.ts` (7 tests). Demo `AnnotationDemo` (párrafo con términos + variantes). Barrel display wireado. Caveat: wrapper inline-flex → término muy largo no wrapea (estilo en suave.css).
  - [x] Persistencia real cableada en `TableToolsDemo` (visibilidad + anchos vía `usePersistentState`, botón "Restablecer columnas").
- **Wave C ✅ (485 tests verde, build verde, verificado en browser)**:
  - [x] Shift-click rango en tabla: ancla = última fila toggleada sin Shift; Shift+clic aplica el estado al bloque contiguo en `allIds`. `tableLogic`: `rangeBetween`/`applyRangeSelection`. Prop `rangeSelect?: boolean` (default true, solo dispara con Shift). Checkbox pasó a `onClick` (shiftKey confiable). Teclado sin regresión. Demo `TableSelectionDemo` (controlado). Verificado: ancla fila 2 + Shift fila 6 = "5 seleccionadas".
  - [x] Demo responsive `ResponsiveDemo` (grupo Layout): selector Mobile 375 / Tablet 768 / Notebook 1280 / Fluido; marco con `container-type: inline-size` + `@container` → KPIs 1/2/4 col, tabla→cards en mobile, form apila. Readout `useMediaQuery(SHELL_MOBILE_QUERY)` aparte. Verificado mobile (1 col + cards) y tablet (2 col).
  - [x] Fix typecheck demo: `onSelectionChange` entrega `(string|number)[]` (K=keyof T widening) → cast en el demo.
- **Pendiente real (lo dejo documentado, NO lo adiviné)**: "hover-collapse estilo Gmail del title" es ambiguo entre (a) rail compacto icon-only que se EXPANDE al hover mostrando labels (variante `hover-expand` de `KapiuaraRail`), o (b) títulos/headers truncados con ellipsis que revelan el texto completo al hover. Recomiendo (a). Lo define el user mañana.
- Pendiente consolidación: persistencia del demo de offcanvas (tiene `onResize`, falta conectar a `usePersistentState`).
- Consolidación: yo cableo barrels + catalog + persistencia de demos, verifico verde, screenshots.

## Altas posteriores al barrido (2026-10-24)

Auditoría del inventario contra el objetivo del doc (nivel MUI/Chakra/Radix/shadcn) a pedido del usuario: "y del lado visual? nos queda algún componente?". De 92 componentes, lo único que un Radix/shadcn tendría y acá faltaba de verdad era poco, y varios "faltantes" sólo cambian de nombre (Separator es `KapiDivider`, Sheet es `KapiOffcanvas`, Combobox es `KapiAutocomplete` + `KapiSelect searchable`, Toggle es `KapiSwitch`/`KapiSegmented`, NavigationMenu es `KapiRail`/`KapiPanelGroup`). **Charts queda afuera por decisión tomada**: sumaría una dependencia de runtime contra la regla de "cero deps salvo react y lucide-react".

- [x] **`.kapi-code` y `.kapi-kbd`** como primitivas de texto. El disparador era concreto: `TypographyDemo.tsx` dibujaba `<code>` y `<kbd>` con **estilos inline**, y no había clase compartida para ninguno de los dos (87 de los 89 `<code>` del demo estaban pelados). Se agregó el token `--kapi-font-mono` y las dos clases al lado de `.kapi-muted`/`.kapi-strong`. Los valores inline mapeaban exacto a tokens existentes (12,5px = `--kapi-fs-sm`, 6px = `--kapi-radius-xs`), y la prueba de que el reemplazo fue fiel es que **la baseline de tipografía no se movió**. El kbd dentro de `KapiInput` se dejó aparte a propósito (ver `CLAUDE.md`).
- [x] **`KapiCalendar`**, calendario de un mes siempre visible. La idea inicial era "exportar `KapiCalendarGrid`", y leyendo el código **estaba mal**: sus props son un protocolo interno entre los dos pickers (`labels` requerido sin default, `focusRequest` como contador-nonce, sin `value`/`onChange`), así que exportarlo habría publicado eso como API pública. Se hizo un wrapper fino con la API que manda el repo: `value`/`defaultValue`/`onChange`, `month`/`defaultMonth`/`onMonthChange`, `labels` por `useLabels("calendar", …)`, passthrough nativo y `ref` como prop. Reusa `DEFAULT_CALENDAR_LABELS` y `localizedCalendarLabels`, más el chrome y la grilla existentes: cero CSS nuevo. 7 tests (mes inicial, elegir, navegar, controlado, passthrough, axe) y sección en el demo de inputs. La única baseline que cambió fue `light-referencia-props.png`, porque esa pantalla se genera del JSDoc y ahora incluye el componente nuevo.
