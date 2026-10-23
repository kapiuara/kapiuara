# @capy/ui — paridad de componentes (completar el design system)

**Objetivo:** llevar `@capy/ui` al nivel de un design system maduro (MUI/Chakra/Radix/shadcn) agregando los componentes que faltan, priorizando los que ya existen como markup suelto en las pantallas (formalizarlos = mejor código + paridad).

**Estándar por componente (acceptance):** TS tipado + exportado, CSS bajo `.capy-suave` con tokens + dark mode (reusar lo existente, no duplicar), lógica pura separada + vitest cuando haya lógica, barrel export en su categoría + `src/index.ts`, demo navegable en el catálogo. `pnpm check` + `pnpm build:demo` verdes. No romper pantallas existentes.

**Nota:** el repo está bajo git (remoto `github.com/nicolas-arquiel/capy`, 32 PRs mergeados). Mirror Engram: el seguimiento vive en este archivo.

## Inventario existente (no duplicar)
Inputs: Button, IconButton, Input, Field, Select, Checkbox, Radio, Switch, Segmented, DatePicker, FileUpload, CheckCard.
Data: Table. Display: Avatar, Badge. Feedback: Alert, Fab, Skeleton, Toast, Tour.
Overlays: Modal, Confirm, Offcanvas(+Stack), Dropdown, Tooltip, ContextMenu, Loading, PhotoView, ShapeSheet.
Layout: Shell, Rail, ContextSlot. Navigation: Wizard, ContextPanel, CollapsiblePanel.

## Ola 1 — estructurales (ya hay CSS/markup suelto) ✅ HECHA (218 tests, build verde)
- [x] CapyTabs — `navigation/CapyTabs.tsx` + `tabsLogic.ts`/test. Reusa `.capy-tabs`/`.capy-tab`. Bonus: roving tabindex + flechas/Home/End.
- [x] CapyProgress — `feedback/CapyProgress.tsx` + `progressLogic.ts`/test. Lineal + `variant="circle"` (SVG). CSS `.capy-progress*` nuevo (4 tonos, 3 tamaños, reduced-motion).
- [x] CapyCard — `layout/CapyCard.tsx` + `cardLogic.ts`/test. API doble: props (`title`/`actions`/`footer`/`flush`) y compuesta (`CapyCardHeader/Body/Footer`).
- [x] CapyStat — `display/CapyStat.tsx` + `statLogic.ts`/test. Reusa `.capy-statcard`; agrega `--{tone}`.
- [x] CapyBreadcrumb — `navigation/CapyBreadcrumb.tsx` + `breadcrumbLogic.ts`/test. Reusa `.capy-breadcrumb`.
- [x] CapyTimeline — `display/CapyTimeline.tsx` + `timelineLogic.ts`/test. CSS `.capy-timeline*` nuevo (el `.scr-tl` era sólo del demo).
- Catálogo: grupo nuevo "Display" (Stat+Timeline); Tabs/Breadcrumb→Navegación; Progress→Feedback; Card→Layout. No se tocaron pantallas.
- Pendiente de ojo: render visual (SVG ring, flush card, íconos en tabs), dark mode, tonos de Stat.

## Ola 2 — utilitarios ✅ HECHA (242 tests, build verde)
- [x] CapyPagination — `data/CapyPagination.tsx`. Reusa `computePagination` + `.capy-tablefoot` (CSS de librería).
- [x] CapyAccordion — `navigation/CapyAccordion.tsx` + `accordionLogic.ts`/test. single/multi, controlado o no, anim grid-rows + reduced-motion.
- [x] CapyEmpty — `feedback/CapyEmpty.tsx`. CSS `.capy-empty*` propio (el `.scr__empty` era demo-only).
- [x] CapyDescriptionList — `display/CapyDescriptionList.tsx` + test. CSS `.capy-dl*` (soporta columnas; `.capy-kv` era sólo inline).
- [x] CapyDivider — `layout/CapyDivider.tsx` + test. Reusa `.capy-divider`; agrega vertical + con label.
- [x] CapyTag — `display/CapyTag.tsx` + `tagLogic.ts`/test. Chip removible (× con `removeLabel`), tonos/tamaños como Badge.
- Catálogo: Paginación→Data, Acordeón→Navegación, Estado vacío→Feedback, Divisor→Layout, "Descripción y tags"→Display.

## Ola 3 — inputs que faltan ✅ HECHA (281 tests, build verde)
- [x] CapyTextarea — `inputs/CapyTextarea.tsx` + `textareaLogic.ts`/test. Autosize + maxRows. (tipo `CapyTextareaFieldProps` por choque con `CapyTextareaProps` de CapyInput.)
- [x] CapySlider — `inputs/CapySlider.tsx` + `sliderLogic.ts`/test. Range con valor snappeado al step, 4 tonos.
- [x] CapyNumberStepper — `inputs/CapyNumberStepper.tsx` + `numberStepLogic.ts`/test. Tipeo libre, commit clamped en blur/Enter; +/- y flechas.
- [x] CapyRating — `inputs/CapyRating.tsx` + `ratingLogic.ts`/test. Estrellas (lucide), allowHalf, role=slider interactivo / role=img read-only.
- CSS nuevo en `inputs/inputsExtra.css` (sólo tokens → dark mode automático). Demo: "Textarea, slider y rating" en grupo Inputs.

## Extras (pedidos puntuales del usuario) ✅
- [x] CapyAccountMenu — `layout/CapyAccountMenu.tsx`. Popover del botón "Cuenta" del rail (header usuario, Notificaciones+badge, Mi perfil, Configuración, Tema/Fuente vía useCapyThemeState, Cerrar sesión). Reusa `.capy-acct*` ya en librería. Cableado en demo/App.tsx. Portado de ucu `AccountMenu.jsx`.
- [x] CapySplitModal — `overlays/CapySplitModal.tsx` + `splitModalLayout.ts`/test. Modal con `aside` configurable (side/width/title/footer/open/onClose) lado a lado, scroll independiente, colapsa a columna <900px. Sin aside = idéntico a CapyModal (`display:contents`). Reusa chrome de CapyModal. Patrón "Desglose" (#95/#96).

## Estado: COMPLETO — 18 componentes nuevos (3 olas + 2 extras). 287 tests, pnpm check + build:demo verdes.
Pendiente SOLO de revisión visual del usuario (dark mode, slider thumb, half-star, autosize, split layout/colapso). Mirror Engram pendiente (ambiguous_project).
Deuda conocida pre-existente: `.capy-modal__foot` usa `#fcfbff` hardcodeado (no token) → footer de modales puede verse raro en dark mode. Afecta a TODOS los modales, no sólo SplitModal.

## Ajuste DataDemo (#98/#99) ✅
- [x] CapyTable `card?: boolean` (default false) → `.capy-table-shell--card` con look de `.capy-card` (bg/radio/sombra, overflow hidden, padding). Footer contenido con divisor. No toca las 4 pantallas consumidoras (ninguna pasa `card`; PersonasListView ya tiene su propia card).
- [x] Loading con skeleton reusando `CapySkeleton`: `loadingRows?: number` (default 5). `isLoading` mantiene el thead y renderiza N filas skeleton (barra 14px/radio 6; flex col en %, resto en px cap por width; check 16px, expander vacío, acciones barra chica). `loadingRows={0}` vuelve al spinner viejo. Empty intacto.
- [x] DataDemo: todas las tablas top-level con `card`; la de carga con `loadingRows={5}`. 287 tests, build:demo verde.
- Pendiente de ojo: look de la card + footer, anchos de las barras skeleton sobre `--capy-surface`, dark mode, sticky header dentro de `overflow:hidden`.

## Ronda paridad catálogo (QA visual contra gestion /v2/componentes) ✅
- [x] Tabla → tabs (DataDemo): 10 variantes en pestañas (CapyTabs) en vez de apiladas.
- [x] CapyTable expandible ASYNC: renderSubComponent monta sólo al abrir (lazy, línea 574) → consulta + skeleton hasta resolver. Tab "Expandible async" (cuentas → subcuentas). Control del consumidor.
- [x] Apoyo de card en demos: `demo/views/DemoCard.tsx` + `demo-card.css` compartidos; InputsDemo (11 secciones) y NavigationDemo los usan. Se acabó lo "pelado". DemoPage NO envuelve en card (por eso faltaba).
- [x] Inputs: fusionado InputsExtra → una sola página ordenada (texto, texto largo, selects c/ opciones ricas, fechas/horas, opciones, segmentado, archivos, slider, stepper, rating). Las fechas/selects estaban pero enterradas. InputsExtraDemo borrado.
- [x] FAB demo (FeedbackDemo): controles posición/draggable/single-vs-speed-dial (como Flotantes de gestion). Componente ya tenía todo.
- [x] Offcanvas: ancho regulable (demo) + desglose COMO OFFCANVAS (no modal) + `side` 4 bordes (right default/left/top/bottom, `height` para top/bottom, helper `offcanvasSide.ts` +10 tests, stacking left espejado, top/bottom sin push). Stack pasa side/height solo (spread).
- [x] Modales demo: tamaños sm/md/lg/full + offcanvas + "desde el botón" (helper `originFromRect` en dialogUtils, `.capy-modal--origin` ya existía). Sin tocar mecánica del modal.
- [x] Panel Personas (ScreenPanels ListPanel): buscador + Nueva persona + Requiere atención (badge 4) + recientes filtrables, como ucu #105. CapyContextPanel ya era parametrizable.
- [x] CapyContextPanel/CapyContextSlot `side: left|right` (default left): placement por order flex, borde correcto, chevron flip. Demo con toggle en NavigationDemo.
- 296 tests, build:demo verde.

## Ronda "hacé todo eso" ✅ (349 tests, build verde)
- [x] CapyIconTile (display): cuadrado tintado, `tone` + `soft` + `size`. Solid = fill tono + ícono contrastante (dark-mode safe, modelo KpiCard). +logic+test.
- [x] CapyAvatarGroup (display): avatares solapados + "+N", reusa CapyAvatar. +logic+test.
- [x] Links externos first-class: CapyRailItem y CapyContextPanelItem ganan `href`/`external`/`newTab` → `<a target=_blank rel=noopener>` + ícono ExternalLink. Items button sin cambios.
- [x] CapyAccessCard (layout): port de AccesoDirectoCard, `href|onClick`, external → ExternalLink vs ChevronRight. +logic+test. Demo nueva ExternalNavDemo.
- [x] CapyCountdown (feedback): chip con tono por umbral (far/near/overdue), tick 1s, SSR-safe. countdownLogic +33 tests.
- [x] Grupo "Hooks / Utilidades" en catálogo: HooksDemo (useCapyThemeState, useUnsavedGuard, useMediaQuery, useDragScroll). useUnsavedGuard sacado de NavigationDemo.
- [x] Catálogo reordenado (flujo tipo gestion, SIN aplanar a 12: se mantiene agrupación por categoría que escala mejor; capy es superset). Fundamentos→Inputs→Data→Navegación→Overlays→Feedback→Display→Layout→Hooks→Config→Pantallas.
- Barrels por categoría actualizados (display/layout/feedback index.ts). Writers NO tocaron index.ts/catalog.tsx (consolidación en una sola pasada para evitar clobber sin git).

## Ronda CanvasForm + Autocomplete ✅ (381 tests, build verde)
- [x] CapyCanvasForm (overlays): form dentro de CapyOffcanvas, footer Guardar/Cancelar, submit async con estado busy (bloquea cierre/backdrop/Escape mientras guarda). Footer submitea el form del body vía `type=submit form={id}`. Zero-dep (sin RHF). canvasFormLogic +test. Demo "Formulario en offcanvas" (overlays).
- [x] CapyAutocomplete<T> (inputs): typeahead free-text, options sync O loadOptions async (debounce 250ms + guard de respuestas stale vía request-id). Teclado ARIA combobox (↑↓ wrap, Enter, Esc), loading/empty. autocompleteLogic +26 tests. Demo "Autocompletado" (inputs, sync + async).
- Barrels overlays/inputs + 2 secciones en catálogo (consolidación en una pasada).

## Pasada QA de código ✅ (385 tests)
- Revisión CSS nuevo: CERO colores hardcodeados → dark mode OK por tokens. Anillo de AvatarGroup = color de card (convencional, se usa dentro de cards). IconTile: solid tone bg + tone-fg, OK.
- [x] FIX Autocomplete dropdown: se recortaba (absolute). Ahora portaleado al root `.capy-suave` (`resolveSuaveRoot`), `position:fixed`, z-index 9999, reposiciona en scroll(capture)+resize. menuPositionFrom() +4 tests. Consistente con CapySelect.
- LIMITACIÓN conocida (compartida con CapySelect): un dropdown portaleado al root queda DEBAJO de un `<dialog>` top-layer (CapyModal/CapyOffcanvas usan showModal). O sea Autocomplete DENTRO de un offcanvas/modal (p.ej. en CapyCanvasForm) renderiza el menú detrás. No bitea en el demo (no se usa así). Fix real = portalear al top-layer del dialog; pendiente si se necesita autocomplete-en-offcanvas.

## Pendiente (nice-to-have, no pedido)
- [ ] Reorden LITERAL a 12 secciones planas (si el user lo prefiere al agrupado por categoría).
- [ ] Autocomplete dentro de dialog top-layer (si hace falta).
- Pendiente pasada VISUAL del user en browser (dark mode, animaciones de los 4 lados del offcanvas, grow-from-button del modal, tick del countdown).

## Nota useUnsavedGuard (NO es bug)
Es guard de `beforeunload` (recargar/cerrar pestaña). Por diseño NO frena navegación interna (su doc lo dice). "Me deja cambiar de pestaña" = esperado; probar con F5.

## Rename V2 → Capy ✅ (codemod, 402 tests, build verde)
- Decisión del user: prefijo `Capy` (sobre "sin prefijo" y "diferir"). El `V2` era herencia del "v2 Suave" viejo, sin sentido en librería nueva. Ver memoria [[capy-naming-convention]].
- Codemod ~6200 ocurrencias: `v2toast→capyToast`, `v2sel→capysel`, `V2→Capy`, `v2-→capy-` (clases `.capy-*`, tokens `--capy-*`, scope `.capy-suave`) + rename de archivos `*V2*→*Capy*` (ojo: `useV2Theme.ts` no empieza con V2, se renombró aparte). Snapshot pre-rename en scratchpad. Comentario en `@capy/access` nav.ts actualizado.
- Paquete `@capy/ui` sin cambios. Todo nuevo usa `Capy`/`capy-`/`--capy-`.

## Correcciones de demo/pantallas ✅
- [x] Feedback partido en 7 secciones del panel (Toasts y alertas / Skeleton / Cuenta regresiva / Flotantes / Tour / Progress / Estado vacío), cada bloque con DemoCard. Antes era un cajón de sastre.
- [x] Desglose REAL (companion): corregida la copy engañosa; `CapyOffcanvas` ahora tiene prop `companion` (drawer + panel adyacente al lado, un solo `<dialog>`, main no se remonta). Demo = "Nuevo movimiento de caja" + Desglose.
- [x] Primitivas de layout `CapyStack`/`CapyCluster`/`CapyGrid` (layout intrínseco, clases `capy-*x` sin colisión). Demo en Layout.
- [x] Panel del detalle: sacado "Listado" redundante (quedaba "← Volver al listado").
- [x] BUG colapsar ContextPanel: el demo seteaba un `msg` que no se renderizaba → ahora colapsa de verdad (toggle a strip con "Expandir panel").

## UX backlog (user pidió "metele todo", orden elegido)
1. [x] Unsaved guard + barra: `useUnsavedGuard(dirty)` → `confirmLeave()`/`dialogProps` (reusa CapyConfirm) frena nav interna + cierre de modal; `CapyUnsavedBar`. Router-agnóstico (la app engancha confirmLeave en su nav).
2. [ ] Demo "acta de trámite" usando el guard (en curso, wave 2).
3. [ ] Command palette Ctrl+K reusable + atajos (en curso, wave 2).
4. [x] Pulidos: CapyRail separadores + variante `compact` (icon-only + tooltip solo ahí); CapyStat con icono-avatar (reusa CapyIconTile); animación de colapso del panel de carrera.
- Cola (no arrancado): componente "término anotado" (hover→info); jerarquía z-index tokenizada + contrato de personalización por tokens/params; hover-collapse estilo Gmail; FAB grow-from-button; decisión recencia (mock vs `useRecent`).

## Verificación
`pnpm check` (typecheck+lint+format+test) + `pnpm build:demo` tras cada ola. Wave 1 = 417 tests verde. Acta+palette = 437 tests verde.

## Fix tooltip amarillo ✅ (2026-10-15)
- [x] `CapyCountdown` usaba `title={title}` nativo → el SO lo pintaba amarillo-crema (lo que el user vio como "amarillo del rail label"). No era el rail ni un token. Fix: `<CapyTooltip label>` (ink oscuro) + `aria-label`. Gotcha: headless Chrome NO renderiza tooltips de `title` nativo (por eso no salía en QA). Convención: en una librería, NUNCA `title=` para tooltips informativos → `CapyTooltip`.

## Tanda autónoma (2026-10-15 noche) — control total del user, sin preguntas
Decisiones de arquitectura tomadas sin el user (las revisa mañana):
- **Persistencia opt-in**: nuevo `usePersistentState<T>(key, initial, opts?)` (localStorage SSR-safe, try/catch, versionable). Sin `storageKey` → estado en memoria (DS puro, sin sorpresas de storage).
- **Recientes = UX, NO autorización** (respuesta a la consulta repetida del user): `useRecent<T>` guarda lista capada/deduplicada de `{id,label,meta?}` en localStorage. El id es sólo un puntero: la app DEBE re-chequear permisos al abrir (server o `@capy/access`). Si el user manosea el localStorage e inyecta un id prohibido, el guard lo niega igual que tipear la URL. Demo muestra el patrón: filtrar recientes por `can(view, entity)` antes de render → ids prohibidos/tampered caen solos. Hook en la librería + gating en el ejemplo.
- **Tabla**: visibilidad de columnas (menú "Columnas", `hideable`/`alwaysVisible`, controlado-o-interno como sort/selección) + resize de columnas (handle en el borde del `<th>`, `columnWidths` controlado-o-interno, respeta sticky offsets). Persistencia vía `storageKey` en el demo con `usePersistentState`.
- **Offcanvas resize**: prop `resizable` + handle en el borde interno que actualiza la CSS var de ancho; `minWidth`/`maxWidth`/`onResize`; persistible.
- **Animación grow-from-button**: hook `useGrowOrigin` que captura el rect del disparador y setea `transform-origin` para que modal/FAB crezcan DESDE el botón.

### Disciplina no-git (último-que-escribe-pisa)
Cada writer dueño de SUS archivos de componente + un archivo de demo NUEVO. NADIE toca barrels (`index.ts`) ni `catalog.tsx` ni `suave.css` global → los consolido yo. Estilos en el CSS propio del componente.

### Olas
- **Wave A ✅ (467 tests verde, build verde, verificado en browser)**:
  - [x] Hooks: `usePersistentState<T>(key|null, initial, {version?})` (localStorage SSR-safe, key null = memoria pura) + `useRecent(key, {max?})` → `{recents, push, remove, clear}`, dedupe/cap. Demo `RecentDemo` prueba el filtro de permisos: "Guardados: 3 · visibles: 2 · 1 oculto por permiso" (id `x-` guardado pero filtrado). Barrel hooks wireado.
  - [x] Tabla: `columnToggle` (menú "Columnas" con checklist role=menuitemcheckbox, `hideable`/no-hideable), `resizableColumns` (handle role=separator, pointer + flechas 16px), props controlado-o-interno (`columnVisibility`/`columnWidths` + defaults + onChange). tableLogic: `visibleColumnsOf`/`toggleColumnVisibility`/`clampColumnWidth`/`effectiveColumnWidth`/`resizeColumn` + tipos `ColumnVisibility`/`ColumnWidths`. Sticky offsets respetan ancho efectivo. Demo `TableToolsDemo`. Barrel data wireado.
  - [x] Offcanvas: `resizable`/`minWidth`/`maxWidth`/`onResize`; handle en borde interno (role=separator), pointer-capture + flechas, clase `is-resizing` saca transición, oculto en ≤768px. Logic `offcanvasResize.ts` (12 tests). Demo `OffcanvasResizeDemo`. Props sobre `CapyOffcanvasProps` (barrel sin cambios).
- **Wave B ✅ (479 tests verde, build verde, verificado en browser)**:
  - [x] Grow-from-button: hook `useGrowOrigin()` → `{origin, capture(e), clear()}`; `CapyModal` prop `growFrom?: GrowOrigin|null` mide la card en useLayoutEffect, setea `--capy-grow-x/y` y clase `.capy-modal--grow` (scale 0.85→1 desde el origen del botón), reduced-motion safe. Pulido FAB: speed-dial crece desde el rincón (`.capy-fab-wrap--{br,bl,tr,tl}`). Logic `growOriginLogic.ts` (5 tests). Demo `GrowDemo` (modal 3 posiciones + FAB 4 placements). Barrel hooks wireado. Verificado: `--capy-grow-x: 408px` calculado por click; FAB abre Editar/Copiar/Compartir.
  - [x] `CapyAnnotation` (display): término resaltado inline, hover/focus → tooltip (reusa `CapyTooltip`) o popover rico (title+body, flip arriba/abajo, aria-describedby, Escape). Props `underline`/`tone`/`onClick`/`popover`. Logic `annotationLogic.ts` (7 tests). Demo `AnnotationDemo` (párrafo con términos + variantes). Barrel display wireado. Caveat: wrapper inline-flex → término muy largo no wrapea (estilo en suave.css).
  - [x] Persistencia real cableada en `TableToolsDemo` (visibilidad + anchos vía `usePersistentState`, botón "Restablecer columnas").
- **Wave C ✅ (485 tests verde, build verde, verificado en browser)**:
  - [x] Shift-click rango en tabla: ancla = última fila toggleada sin Shift; Shift+clic aplica el estado al bloque contiguo en `allIds`. `tableLogic`: `rangeBetween`/`applyRangeSelection`. Prop `rangeSelect?: boolean` (default true, solo dispara con Shift). Checkbox pasó a `onClick` (shiftKey confiable). Teclado sin regresión. Demo `TableSelectionDemo` (controlado). Verificado: ancla fila 2 + Shift fila 6 = "5 seleccionadas".
  - [x] Demo responsive `ResponsiveDemo` (grupo Layout): selector Mobile 375 / Tablet 768 / Notebook 1280 / Fluido; marco con `container-type: inline-size` + `@container` → KPIs 1/2/4 col, tabla→cards en mobile, form apila. Readout `useMediaQuery(SHELL_MOBILE_QUERY)` aparte. Verificado mobile (1 col + cards) y tablet (2 col).
  - [x] Fix typecheck demo: `onSelectionChange` entrega `(string|number)[]` (K=keyof T widening) → cast en el demo.
- **Pendiente real (lo dejo documentado, NO lo adiviné)**: "hover-collapse estilo Gmail del title" es ambiguo entre (a) rail compacto icon-only que se EXPANDE al hover mostrando labels (variante `hover-expand` de `CapyRail`), o (b) títulos/headers truncados con ellipsis que revelan el texto completo al hover. Recomiendo (a). Lo define el user mañana.
- Pendiente consolidación: persistencia del demo de offcanvas (tiene `onResize`, falta conectar a `usePersistentState`).
- Consolidación: yo cableo barrels + catalog + persistencia de demos, verifico verde, screenshots.
