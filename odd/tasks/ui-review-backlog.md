# UI review backlog — `@capy/ui`

**Objetivo:** resolver TODO el backlog del review de 2026-10-16 (a11y, contraste, correctness, tokens). Autorizado por Nico ("dale hacelo todo").

**TDD:** off (design-system; `pnpm check` + QA headless en localhost:5174). Runner: vitest.

**Topología:** un writer por tanda, serializado (sin writers en paralelo). Verificar + commit + push por tanda.

## Tandas
- [x] A — **Contraste / tokens -fg** (HIGH) — HECHO (commit 3bcdc85). Controles de acento usan `var(--capy-<acento>-fg)`; AccessCard tonos al color base; tooltip queda #fff. Verificado headless: `.capy-btn--primary` en dark → color #14121d sobre fondo primary. `pnpm check` verde. Filled controls hardcodean `color:#fff` → en dark el texto blanco queda sobre acentos pálidos (falla AA). Hay `--capy-primary-fg` y `--capy-{success,warning,danger,info}-fg` definidos y sin usar. Reemplazar `#fff` por el token -fg correspondiente. Incluye: suave.css (botones/badges/check/radio glyphs), CapyTable.css (barra indeterminada), CapyAccessCard.css (tonos usan `--capy-*-fg` → ícono/borde invisibles; usar el color base).
- [ ] B — **Foco visible + teclado en overlays custom** (HIGH). CapySwitch `:focus-visible`; CapyTooltip `:focus-within` + `aria-describedby`; teclado/Escape/flechas/retorno de foco en CapyDropdown, CapyContextMenu, CapyAccountMenu, CapyTour; CapyPhotoView (thumb como `<button>`, viewer con `role="dialog"`/Escape/foco).
- [~] C — **Correctness MED**. C1 HECHO (commit pendiente al cierre): CapyTour reset (firma de steps + ref), usePersistentState re-lee al cambiar `key` (loadedKey ref), CapyFileUpload filtra dropeados por `accept` (nuevo `matchesAccept` puro + test) y "0 KB"→"1 KB" sub-1KB, CapyPagination/Table disparan onPageChange al clampear, CapyNumberStepper stepea desde el draft tipeado + `decimals()` maneja notación `e-`. 586 tests verdes (sumó tests). **C2 PENDIENTE** (próxima sesión): CapySelect multi re-medir, CapyAutocomplete flash + flip/clamp, CapyDatePicker focusout + desync controlado, CapyPhotoView salto de radio (999→24) + rect viejo en scroll/resize, CapyContextMenu alto estimado + key colisiona.
- [ ] D — **Tokens / polish** (LOW-MED). `ease`/`ease-out` → `var(--capy-ease)` (~40 sitios); sombras/scrims repetidos → tokens `--capy-shadow-*`/`--capy-scrim`; hex sueltos (`#6f6c87`→ink-3, `#e4e0f3`→border, rings índigo→color-mix); UnsavedBar/BulkBar a `size="sm"`; PhotoView regla reduced-motion muerta (borrar); LOW a11y sueltos (CapySegmented roving, etc.).

## Follow-ups anotados
- Toasts/Tour/FAB usan `useSuaveRoot()` sin `from` (edge: toast con modal abierto).
- CapyOffcanvasStack: panelsRef lag en push+close mismo evento.

## Evidencia
- (por tanda)
