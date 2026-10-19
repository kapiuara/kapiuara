# Auditoría UI — formularios primero (`@capy/ui`)

**Objetivo:** arreglar lo que encontró la auditoría del 2026-10-18, empezando por formularios. Rama `feat/ui-forms-audit`. Entrega: commits por tarea; push/MR los decide Nico.
**TDD:** lógica pura con vitest (RED→GREEN en `*Logic.ts`); el markup se valida con `pnpm check` + QA headless del demo (puerto 5175: el 5174 lo ocupa otro proyecto).

## Specs
- S1. Formularios (prioridad 1 de la auditoría): "`CapyField` con `useId` y un contexto que conecte label, ayuda, `aria-invalid` y `aria-required`; reenvío de `ref` en Select, DatePicker y Autocomplete; un `CapyForm` opcional."
- S2. Accesibilidad de Tooltip (foco, `aria-describedby`), Dropdown y ContextMenu (Escape, flechas, manejo del foco).
- S3. Táctil: `@media (pointer: coarse)` que lleve los objetivos a 44 px.
- S4. Tabla virtualizada: guardar el estado solo cuando cambia el rango visible y memoizar filas.
- S5. DateRangePicker e inputs con máscara (DNI, CUIT, moneda).
- S6. Tabla: filtros por columna, exportar CSV y modo tarjeta automático en mobile.
- S7. CSS: deduplicar `suave.css`, sacar `.capy-carrera*`, revisar clases sin uso.
- S8. Tema "sistema" con `prefers-color-scheme` y `labels` en los componentes con texto fijo.
- S9. Popover anclado como primitiva común; container queries en Card, Grid y PageHeader.
- Supuesto: el nombre `capy` se conserva por ahora (Nico: "por ahora conserva ese nombre").
- Abierto (decide Nico): tests de render con `@testing-library` + vitest-axe (cambia la filosofía de testear solo lógica); API de validación de `CapyForm`.

## Tareas
- [x] T1 S1 inline — contexto de `CapyField` (ids automáticos, label/ayuda/invalid/required al control), `aria-describedby` que suma en vez de pisar, `ref` en Select/DatePicker/Autocomplete. `CapyForm` queda para cuando se decida la API de validación.
- [x] T2 S2 delegated — Tooltip con foco de teclado, `aria-describedby` y Escape; Dropdown y ContextMenu con teclado (flechas/Home/End/Escape/Tab) y manejo del foco, sobre `menuKeyboardLogic.ts` compartido con MenuButton.
- [ ] T3 S3 inline
- [ ] T4 S4 inline
- [ ] T5..T9 S5–S9 (en orden)

## Log
- L1 (2026-10-18) Nico: "dale, arreglá lo de la librería empezando por formularios por ahora conserva ese nombre".
- L2 (2026-10-18) T1: `fieldLogic.ts` (joinIds, fieldIds, fieldControlProps, assignRef) RED→GREEN 9 tests. `CapyField` genera ids con `useId`, le pone id al label y los pasa por contexto (`useCapyField`); Input/Textarea/Autocomplete/Select/DatePicker los toman cuando no se envuelven solos; `aria-describedby` suma (antes la ayuda pisaba el del usuario); Select sin búsqueda (div) se nombra por `aria-labelledby`. `ref` como prop (React 19) en Select (elemento enfocable), DatePicker (input) y Autocomplete (alias de `inputRef`). `pnpm check` verde (595 tests; 3 warnings de lint preexistentes). QA headless (CDP, demo 5175, pestaña "Selects y fechas"): 6/6 campos con nombre (5 por `for`, 1 por `aria-labelledby`), ayuda y `aria-required` conectados; antes esos labels salían sin `for`. `CapyForm` pendiente de decidir la API de validación.
- L3 (2026-10-18) T2: `menuKeyboardLogic.ts` (menuKeyIntent, nextEnabledIndex, initialMenuFocus, focusedMenuIndex) y `tooltipDescribedBy` RED (módulo inexistente + 4 tests fallando) → GREEN; `nextMenuIndex` de MenuButton delega en `nextEnabledIndex` (sin duplicar). Tooltip: id con `useId`, el hijo único recibe `aria-describedby` sumado (`joinIds`), visible con `:hover` y `:has(:focus-visible)`, Escape lo descarta (`data-dismissed`) hasta salir/perder foco; sin keyframes ni duraciones nuevas. Dropdown: ArrowDown/Up en el chip abre, foco en la opción elegida (o la primera), flechas/Home/End, Escape cierra y devuelve el foco al chip, Tab cierra. ContextMenu: foco al primer ítem al montar, flechas saltan separadores, Escape cierra y devuelve el foco al elemento previo, separadores con `role="separator"`. Props públicas sin cambios. `pnpm check` verde (609 tests; 3 warnings de lint preexistentes). QA headless (CDP, demo 5175, `#/overlays/popovers` y `#/overlays/menu-contextual`): tooltip con Tab → opacidad 1 y `aria-describedby` apunta al `role=tooltip`, Escape → 0; dropdown abre con ArrowDown, foco "Todos"→"Activos"→End "Egresados", Escape cierra y foco vuelve al chip, Space elige; context menu foco "Acción uno", ArrowDown salta el separador, wrap en ambos sentidos, Escape cierra y el foco vuelve al botón que lo abrió.
