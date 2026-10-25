# UI review backlog — `@kapiuara/ui`

> **CERRADO el 2026-10-23.** Las 4 tandas (A, B, C, D) están hechas y mergeadas en `main`
> por la cadena de PRs #33–#38. El detalle por tarea, con evidencia y límites de prueba
> declarados, vive en `odd/tasks/review-backlog-closeout.md`.
>
> **Lo que más vale recordar de este backlog:** en las tres tandas que quedaban, el trabajo
> real resultó ser una fracción de lo que el doc pedía, y en el item D seguirlo literalmente
> **habría roto una convención documentada en `CLAUDE.md`**. Verificar cada item contra el
> código antes de trabajarlo no fue burocracia: evitó escribir código innecesario y romper
> una regla propia.

**Objetivo:** resolver TODO el backlog del review de 2026-10-16 (a11y, contraste, correctness, tokens). Autorizado por Nico ("dale hacelo todo").

**TDD:** off (design-system; `pnpm check` + QA headless en localhost:5174). Runner: vitest.

**Topología:** un writer por tanda, serializado (sin writers en paralelo). Verificar + commit + push por tanda.

## Tandas

- [x] A — **Contraste / tokens -fg** (HIGH) — HECHO (commit 3bcdc85). Controles de acento usan `var(--kapiuara-<acento>-fg)`; AccessCard tonos al color base; tooltip queda #fff. Verificado headless: `.kapiuara-btn--primary` en dark → color #14121d sobre fondo primary. `pnpm check` verde. Filled controls hardcodean `color:#fff` → en dark el texto blanco queda sobre acentos pálidos (falla AA). Hay `--kapiuara-primary-fg` y `--kapiuara-{success,warning,danger,info}-fg` definidos y sin usar. Reemplazar `#fff` por el token -fg correspondiente. Incluye: suave.css (botones/badges/check/radio glyphs), KapiuaraTable.css (barra indeterminada), KapiuaraAccessCard.css (tonos usan `--kapiuara-*-fg` → ícono/borde invisibles; usar el color base).
- [x] B — **Foco visible + teclado en overlays custom** (HIGH) — HECHO (PR #34, commit `771dc97`). El mapeo mostró que la mayor parte del item **ya estaba hecha**: teclado, ARIA y retorno de foco de KapiuaraDropdown, KapiuaraContextMenu, KapiuaraAccountMenu, KapiuaraTour y KapiuaraPhotoView ya eran correctos (los tres menús reusan `menuKeyboardLogic`), KapiuaraTooltip ya tenía `aria-describedby` fusionado y Escape para descartar, y el thumb de PhotoView ya era un `<button>` con el viewer en `role="dialog"` + Escape + retorno de foco. Quedaban 4 huecos reales, todos cerrados: (1) **KapiuaraSwitch sin foco visible** — el input está oculto con `opacity:0` y el track no tenía regla, así que no se veía qué switch estaba enfocado; era la única falla de a11y real del paquete. (2) Anillos sin tematizar en `.kapiuara-menu__item`, `.kapiuara-ctxmenu__item` standalone y botones del Tour. (3) `KapiuaraContextMenu` con `role="menu"` sin nombre accesible → clave `contextMenu` en el registry. (4) **Escape cerraba dos overlays apilados**: AccountMenu y Tour escuchaban en `document` sin `preventDefault` y `KapiuaraModal` usa `<dialog>` nativo, cuyo `cancel` también disparaba. Tests nuevos: `KapiuaraSwitch.test.tsx` (no tenía ninguno) y `overlayStacking.test.tsx`; el caso del menú dentro del modal falla sin el arreglo, el del tour es smoke test y está comentado como tal.
- [x] C — **Correctness MED**. C1 HECHO (commit pendiente al cierre): KapiuaraTour reset (firma de steps + ref), usePersistentState re-lee al cambiar `key` (loadedKey ref), KapiuaraFileUpload filtra dropeados por `accept` (nuevo `matchesAccept` puro + test) y "0 KB"→"1 KB" sub-1KB, KapiuaraPagination/Table disparan onPageChange al clampear, KapiuaraNumberStepper stepea desde el draft tipeado + `decimals()` maneja notación `e-`. 586 tests verdes (sumó tests). **C2 HECHO** (PR #35, commit `0e2bce7`). De los 5 items, **3 ya estaban cerrados** por el refactor del motor de posicionamiento y se verificaron uno por uno sin tocar código que funciona: `KapiuaraSelect` multi re-mide porque el ancla es el contenedor que crece con los chips y `usePlacement.ts:109-110` lo observa con `ResizeObserver`; `KapiuaraAutocomplete` no tiene flash porque `hideUntilPlaced` vale `true` por defecto; `KapiuaraDatePicker` ya filtra con `focusLeaves` y sincroniza el valor controlado en render. Los 4 bugs reales que quedaban: `KapiuaraContextMenu` estimaba el alto multiplicando TODOS los ítems por `ITEM_HEIGHT` ignorando que separadores y headers miden distinto → `estimateMenuHeight()` puro en `menuButtonLogic.ts`; `KapiuaraContextMenu` usaba `key={it.label}` y dos ítems con la misma etiqueta chocaban, haciendo que React reusara el nodo equivocado → key por índice (**verificado por mutación**: con la key vieja el test falla); y los dos de PhotoView (radio hardcodeado y rect viejo), detallados en `motion-unification.md` T4.
- [x] D — **Tokens / polish** (LOW-MED) — HECHO (PR #36, commit `bbc7a23`), pero **el item estaba mal planteado y seguirlo al pie de la letra habría roto la convención documentada**. Pedía `ease`/`ease-out` → `var(--kapiuara-ease)` en "~40 sitios": de los 47 easings crudos del CSS **sólo 4 son movimiento** (`feedback.css:182` ancho de la barra de progreso, `navigation.css:277` y `:469` chevrons, `KapiuaraSelect.css:171` caret). Los otros 43 son fades/opacidad, y `CLAUDE.md` acepta los keywords para eso de forma explícita. Se convirtieron los 4 y queda **cero** movimiento con keyword crudo. `UnsavedBar`/`BulkBar` a `size="sm"`. El resto del item **ya estaba cerrado** y se verificó antes de tocar nada: sombras y scrims (cero `box-shadow` con `rgba()` literal, todo tokenizado), hex sueltos (cero matches de `#6f6c87` y `#e4e0f3`), roving tabindex de `KapiuaraSegmented` (`:129`, con `radiogroup`/`radio` y flechas), y la "regla muerta de reduced-motion" de PhotoView, **que no existe**: no hay `KapiuaraPhotoView.css`, los estilos viven en `suave.css:2740-2768` y el movimiento ya usaba `var(--kapiuara-ease)`.

## Follow-ups anotados

- Toasts/Tour/FAB usan `useSuaveRoot()` sin `from` (edge: toast con modal abierto).
- KapiuaraOffcanvasStack: panelsRef lag en push+close mismo evento.

## Evidencia

- (por tanda)
