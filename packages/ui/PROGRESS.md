# Progreso de @kapiuara/ui — snapshot histórico archivado

> **Archivado.** Este documento es un snapshot del 2026-10-14, anterior al renombre a `Kapiuara` (cuando el proyecto se llamaba "ds-suave" y usaba `V2*` / `.v2-suave`). **No lo uses como estado actual.**

## Fuentes vigentes

- `odd/tasks/*.md`: seguimiento por feature. **No está en este repo**: vive en el repositorio privado de notas internas (ver CLAUDE.md), porque nombra a la institución y su hoja de ruta.
- `packages/ui/CHANGELOG.md`: qué se publicó.
- `CLAUDE.md` (raíz): decisiones vigentes. Por ejemplo, el scope es `@kapiuara/*` y `kapiuara` es un nombre de trabajo provisorio, así que la recomendación de scope institucional de abajo quedó superada.

Estado real al 2026-10-23: 186 archivos de test (1877 casos, medidos con `vitest run`), el repo está en GitHub y lleva 32 PRs mergeados.

---

## Snapshot histórico

## ds-suave — Progreso (build autónomo 2026-10-14, noche)

> **Nombre provisional.** `ds-suave` es placeholder; el nombre real se decide después (no se creó repo git ni GitLab).

Design system "Suave" extraído del `src/layouts/v2` del primer front que lo usó, como proyecto separado en **React 19 + TypeScript + Vite**. Librería propia, **CSS nativo** (tokens = custom properties), componentes de comportamiento sobre **`<dialog>` nativo** (sin Radix ni libs externas de UI).

### Cómo correrlo

- `pnpm install`
- `pnpm dev` → demo/playground (catálogo agrupado por tema + vistas de ejemplo).
- `pnpm build` → librería. `pnpm build:demo` → demo. `pnpm test` → Vitest. `pnpm typecheck`.

### Estado

#### ✅ Fase 0 — Scaffold (hecho)

Tooling, estilos portados (`src/styles/suave.css`, todo bajo `.v2-suave`), shell **composable** (`V2Shell` + `V2Rail` + `V2ContextSlot`; rail y panel opcionales, funciona sin rail), hooks base (`useDragScroll`, `useGlobalRightClick`, `useV2Theme`, `useMediaQuery`), `V2Button`, `V2ContextMenu`, demo responsive. Pipeline verde.

#### ✅ Fase 1 — Porteo de componentes (hecho)

Los 6 grupos portados a TS, ensamblados y con **build verde**: `typecheck` sin errores, **148 tests**, `pnpm build` (lib `suave.js` ~75 kB + `suave.css` ~66 kB + tipos `.d.ts`) y `pnpm build:demo` compilan. Cero dependencias nuevas.

- **inputs** (11): Button, IconButton, Input, Field, Checkbox, Radio, Switch, CheckCard, Select, DatePicker, FileUpload, Segmented.
- **overlays** (9): ContextMenu, Dropdown, Tooltip, PhotoView, ShapeSheet, Modal, Confirm, Loading, **Offcanvas apilable**.
- **data**: Table (sorting por header, checkbox indeterminado, selección controlable, virtualización).
- **feedback**: Toast (`useSyncExternalStore` + warning), Alert, Skeleton, Fab, Tour genérico.
- **navigation**: Wizard, ContextPanel parametrizado, CollapsiblePanel, useUnsavedGuard.
- Catálogo del demo agrupado por tema; helpers de portal unificados en `src/hooks/suaveRoot.ts`; CSS co-locado junto en `dist/suave.css`.

Mejoras aplicadas al portar (del inventario): Escape + focus-trap + scroll-lock en modales (sobre `<dialog>` nativo); offcanvas sobre `<dialog>` con **stack multinivel** (API imperativa `useV2OffcanvasPanel` + declarativa); toast con variante `warning`; FileUpload con `onChange`; DatePicker controlado; FAB con clamp al viewport; PhotoView con fallback sin transición; props en inglés (`variant`/`message`) como contrato.

#### ✅ Fase 2 — Vistas de ejemplo (hecho)

Sección **"Pantallas"** del demo: **Personas (listado)** y **Detalle de persona**, con el shell real (rail + panel + animaciones), usando los componentes desde `@suave`. Navegación por hash; "Ver" abre el detalle; se puede ver **sin rail** con `?rail=0` o el toggle. El detalle muestra el **offcanvas apilable multinivel** (Ver ficha → Ver plan), `V2Confirm` + `v2toast`.

#### ✅ Fase 3 — Tooling: ESLint + Prettier + TS6 (2026-10-15)

- **ESLint 9 flat** (`eslint.config.js`) + **Prettier** configurados. Scripts nuevos: `lint`, `lint:fix`, `format`, `format:check`, `check`.
- **Bloqueante resuelto:** `typescript-eslint` NO soporta TS 7.0 (tira error; soporte TS≥7.1 trackeado en issue #10940, no liberado). Se **bajó `typescript` a ^6.0.3** — TS7 era reflejo del scaffold, su ventaja (velocidad de compilación del port nativo) es irrelevante para una lib chica y el tsconfig no usa nada TS7-only. Revisar bump cuando typescript-eslint saque soporte.
- ESLint con criterio **errores = problemas reales**: solo `react-hooks/rules-of-hooks` (error) + `exhaustive-deps` (warn). Las reglas nuevas era-React-Compiler de react-hooks v7 (`refs`, `set-state-in-effect`, purity, immutability…) van **apagadas**: enforzan un modelo (React Compiler) que no usamos. `no-unused-vars` ignora `^_`.
- `pnpm check` = **verde** (typecheck + lint 0 errores + format + 150 tests). Prettier normalizó 80/121 archivos (printWidth 110, sin trailing commas). Quedan 2 warnings advisory de `react-refresh` en barrels del demo (correctos, no bloquean).
- **Proyecto confirmado 100% standalone**: sin imports que escapen, sin `file:`/`link:`/`workspace:`, sin workspace padre, `node_modules` propio.

#### ✅ Fix: offcanvas en dev (StrictMode)

`V2Offcanvas`/`V2OffcanvasStack` no abrían en `pnpm dev` (solo en prod). Causa: en StrictMode el cleanup del doble montaje dispara un evento `close` asíncrono que llegaba tras el re-mount, y el handler lo tomaba como cierre del usuario → el padre ponía `open=false`. Fix de una línea en `useNativeDialog.ts` (`if (el.open) return` en `onClose`) + 2 tests de regresión. Verificado en Chromium (dev): abre 1 panel y 2 apilados.

### Estado final — TODO VERDE

- `pnpm typecheck` sin errores · **150 tests** · `pnpm build` (lib `suave.js` ~75 kB + `suave.css` ~66 kB + `.d.ts`) · `pnpm build:demo`. **Cero dependencias de UI externas.**
- **Screenshots** en `.preview/`: listado y detalle (1280 y 390, con y sin rail) + offcanvas apilado. (Los `offcanvas-dev-before_*` se pueden borrar.)
- Correr: `pnpm install` → `pnpm dev`.

### Pendientes menores / a revisar (mañana)

- **Tabla en mobile**: el botón "Ver" queda a la derecha (hay que arrastrar la tabla); atajos: "Recientes" del panel o menú ⋯. A futuro: columna de acción fija o layout de card en mobile.
- **Nit visual**: el selector de acento (arriba a la derecha) se ve como un rectángulo índigo sin ícono; pulir.
- **Mock del detalle** es genérico (todas las personas muestran las mismas materias/notas).
- **Campus** no filtra (el mock no lo modela).
- Páginas de demo importan por ruta relativa (compilan igual).

### Decisiones tomadas (ver también memoria del proyecto)

- Librería propia, no extensión de Bootstrap; CSS nativo; `<dialog>` nativo para overlays (sin Radix).
- Paquetes chicos opt-in (no un framework monolítico): UI, y a futuro permisos y auth (lógica).
- Rail NO obligatorio: el shell lo compone; funciona sin rail.
- Breadcrumb minimalista (el rail + panel dan ubicación).

### ⚠️ Decisiones pendientes para vos (mañana)

1. **Tabla potente**: ✅ HECHO (ver `packages/ui/odd/tasks/v2table-enhancements.md`). Veredicto previo: **NO adoptar `@tanstack/react-table`** (el ~95% de los call-sites reales solo necesita paginación + orden server). Se agregaron a la `V2Table` nativa las 4 piezas que faltaban, cero deps nuevas: (a) **footer de paginación** (`pagination`, presentacional/server — no corta filas), (b) **`manualSort`** (apaga el orden local cuando ordena el server), (c) **`isLoading`/`emptyMessage` + `isRowSelectable`** (saca la fila del "seleccionar todo" y deshabilita su checkbox), (d) **fila expandible** `renderSubComponent` (abre una sub-fila a ancho completo; sirve para anidar otra `V2Table`; deshabilitada bajo `virtual`). `pnpm check` verde (158 tests). Pendiente menor: verificar el look del footer/spinner/expander en el browser.
2. **Nombre** del paquete y scope: resuelto después: `@kapiuara/*`.
3. ~~ESLint/Prettier~~ ✅ HECHO (ver Fase 3). Nota: se bajó TypeScript a 6.x por incompatibilidad de typescript-eslint con TS7.
4. Componentes de dominio (CarreraPanel, AgentePanel, etc.) quedan como **ejemplos**, no como librería base.

_Actualizo este archivo a medida que avanzo._

### Pendientes heredados (sin verificar)

Pendientes menores del snapshot; no se comprobó si siguen vigentes.

- Tabla en mobile: el botón "Ver" queda a la derecha y hay que arrastrar la tabla.
- El selector de acento se ve como un rectángulo índigo sin ícono.
- El mock del detalle es genérico (todas las personas muestran las mismas materias y notas).
- Campus no filtra (el mock no lo modela).
- Las páginas de demo importan por ruta relativa.
