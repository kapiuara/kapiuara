# CLAUDE.md — capy

Guía para trabajar en este monorepo (humanos y asistentes). Para el layout de
paquetes y los comandos, ver `MONOREPO.md`. Acá van los **fundamentos, decisiones
tomadas y cosas a tener en cuenta** que no se deducen leyendo el código.

## Qué es

Monorepo pnpm con los paquetes compartidos del ecosistema `capy`:

- `@capy/ui` — design system **Suave** (React 19). Es el paquete maduro y el 1er consumidor real.
- `@capy/access` — motor de permisos headless (core + nav + contexto React + `<Can>`), patrón puerto/adaptador.
- `@capy/tokens` — semilla de design tokens. **Por ahora `@capy/ui` mantiene su propia copia** en `suave.css`; `@capy/tokens` se adopta recién cuando la API se estabilice.

## Decisiones (el porqué)

- **`capy` es un nombre provisorio y NO se puede usar como marca definitiva:** choca con Capy.ai (plataforma de agentes de código) y HappyCapy, y el scope `@capy` en npm y el usuario `capy` en GitHub ya están tomados. Los scopes `@capy/*` quedan solo como nombre de trabajo hasta elegir uno nuevo. Antes se había descartado "bunny" por choque con bunny.net/CDN. Lo específico de UCU va a `@ucu/*`, fuera de este repo.
- **Design system compartido, no copiado.** Suave se distribuye como paquete versionado, NO se copia la carpeta a cada sistema. Consumidores: ucugestión primero, trámites después.
- **Publicación pendiente.** El repo es privado en GitHub y todavía no hay registry: el nombre/scope definitivo está por decidirse (la marca necesita un nombre único). Mientras tanto todos los paquetes quedan `private: true`, sin changesets ni `publishConfig`.
- **TypeScript fijado en 6.0.3.** `typescript-eslint` no soporta TS7 todavía. No subir TS sin verificar el soporte del linter.
- **Cero dependencias de runtime** en `@capy/ui` salvo `react` y `lucide-react`. Antes de agregar una dep, extender lo nativo (ej: se extendió una tabla propia en vez de adoptar `@tanstack/react-table`).
- **ESLint flat** solo con `rules-of-hooks` + `exhaustive-deps` (reglas de React-Compiler apagadas) + Prettier, igual en todos los paquetes (`@capy/tokens` sin los plugins de React).
- **Sin `@layer` en el CSS de Suave (por ahora).** Envolverlo en `@layer capy` haría que los resets sin capa del host (`button`, `a`, `*`, Bootstrap) le ganen a Suave sin importar la especificidad, invertiría los `!important` (el gate de movimiento y las reglas móviles de CapyTable dejarían de poder pisarse) y un `.capy-suave{--capy-primary}` sin capa del host le ganaría al tema oscuro. Además el CSS co-locado importado desde JS necesitaría un wrap por archivo o PostCSS. Se decide aparte.
  - **Entrada opt-in con capa:** `@capy/ui/styles.layered.css` (`dist/suave.layered.css`, generado en el build por `scripts/layer-css.mjs`; la transformación pura vive en `scripts/layerCss.mjs`, testeada) es el mismo CSS dentro de `@layer capy`, con `@charset`/`@import` subidos fuera de la capa. Es para hosts que quieren que sus reglas ganen sin pelear especificidad; a cambio aplican los costos de arriba: las reglas sin capa del host le ganan siempre y los `!important` se invierten (el gate de movimiento y las reglas móviles de CapyTable pierden su prioridad frente a `!important` sin capa). La entrada por defecto (`styles.css`) no cambia.

## Convenciones de `@capy/ui`

- **Tokens CSS `--capy-*` bajo `.capy-suave`.** Todo color/espaciado/movimiento sale de ahí. No hardcodear valores: usar el token.
  - Familias (definidas en el bloque de tokens de `suave.css`; las que cambian con el tema tienen override en `.capy-suave[data-theme="dark"]`): superficies/tinta/estado, movimiento (`--capy-ease`, `--capy-dur-*`), capas (`--capy-z-*`), tamaños de control (`--capy-ctl-h*`, `--capy-tap`), espaciado `--capy-space-N` (N × 2px), tipografía `--capy-fs-*` (`3xs`…`4xl` + `caption`/`body`/`ctl-lg`), radios `--capy-radius-*` (`xs`…`xl`, `inner`/`ctl-sm`/`group`, `pill`; `--capy-radius` = 16px), sombras `--capy-shadow-*` (una por receta), anillos de foco `--capy-ring*` (color-mix del estado, sin override) y scrims `--capy-scrim*` / `--capy-edge-shade`.
  - Las sombras y scrims son violeta en claro y **negro neutro en oscuro**: un componente nuevo usa un token existente o agrega uno con su override oscuro; nunca un `box-shadow` suelto ni un override `[data-theme="dark"]` por componente.
  - Crudos a propósito: bordes y hairlines de 1/1.5/2px, anchos y offsets de outline, anillos geométricos con color de token (`0 0 0 2px var(--capy-card)`), el spotlight de 9999px del tour, el scrollbar de 10px, z-index locales 0–4, los `calc` del offcanvas, espaciados impares (1/3/5/7/9/11/13/15/17px) y negativos, y tamaños sueltos poco frecuentes.
- **Lógica pura separada:** cada componente con lógica no trivial tiene su `*Logic.ts` testeado con vitest. El `.tsx` orquesta DOM, el `Logic` decide.
- **Barrels por categoría** (inputs, data, navigation, overlays, layout, display, feedback).
- **Atomic / container-presentational.** Contenido rico siempre por props (nada atado a un módulo de negocio).
- **Copy e identificadores en inglés** en el código; la UI del design system va en español neutro. Incluye nombres de props y sus valores (`mode="date"`, `variant`, `message`).
- **Textos por locale:** un componente nuevo con copy propio exporta `DEFAULT_<X>_LABELS`, acepta `labels?: Partial<…>`, suma su clave a `CapyLabelRegistry` (`components/locale/labelRegistry.ts`) y resuelve con `useLabels("<clave>", DEFAULT_…, labels)` en el tope del componente (es un hook: nunca dentro del JSX ni después de un `return`). Precedencia: defaults < `CapyLocaleProvider` < prop. Una prop de texto suelta previa (`cancelLabel`, `aria-label`…) se conserva sin default y gana: `prop ?? tx.clave` para props string; `prop === undefined ? tx.clave : prop` para props ReactNode (`null` no renderiza). Copy compartido entre componentes va en una clave común (`link`: aviso de pestaña nueva). Copy en español neutro con tuteo (`Elige`, `revisa`), nunca voseo.
- **`ref` como prop (React 19):** nada de `forwardRef`; cada componente declara `ref?: Ref<HTMLXElement>` en sus props y lo pasa al elemento nativo (CapyInput mantiene sus sobrecargas input/textarea).
- **JSDoc en cada prop pública:** una línea de JSDoc por prop del tipo `XxxProps` (con `@default` cuando el default no se ve en la desestructuración; `@deprecated` si corresponde), en un tipo de varias líneas (TS no asocia JSDoc a miembros de un tipo de una sola línea). Es la fuente de la vista "Referencia de props" del demo, que se genera desde el código (`scripts/propsDoc.mjs` + módulo virtual `virtual:capy-props-doc`): no se escriben tablas de props a mano. Lo exige `scripts/propsDocCoverage.test.mjs` (parte de `pnpm check`): una prop propia sin descripción lo pone en rojo y la lista.
- **Solo exports nombrados:** nada de `export default` en `src/` (lo bloquea ESLint con `no-restricted-syntax`).
- **Booleanos con estilo nativo:** `disabled`, `multiple`, `clearable`, `searchable`, `loading`; nunca `isX` como prop pública (los predicados `isRowSelectable(row)` son funciones, no flags).
- **Passthrough nativo:** todo componente acepta `className`/`style`/`id`; con raíz plana, `Omit<HTMLAttributes<El>, claves propias> & Props` y `{...rest}` ANTES de las props propias (rol, ARIA y handlers no se pisan; `className` se une con `joinClasses`). Handlers propios encadenados: primero el del consumidor; si hace `preventDefault`, se saltea el comportamiento interno. Portaleados o compuestos: `CapyRootProps` (`components/rootProps.ts`) en la superficie visible, documentada en el JSDoc. Si una prop propia choca con un atributo nativo (`title`, `popover`, `prefix`, `onToggle`, `onChange`…), se omite del tipo nativo.
- **Contrato de campo:** todo control acepta `name`, `onBlur`, `ref` al enfocable e `invalid`/`required` (prop o `CapyField`). Ver "Formularios" en `packages/ui/README.md`.
- **Abrir y cerrar (overlays):** todo overlay descartable (modal, confirm, popover, offcanvas, split modal, command palette, tour, account menu, menú contextual, canvas form) es controlado con `open: boolean` + `onClose()`; Escape, fondo, X y Cancelar llaman a `onClose`, que es requerido si el usuario puede cerrar. Nada de `onCancel`/`onDismiss` ni de montaje condicional como contrato (el componente decide montar según `open`). `CapyConfirm` suma `onConfirm`. `CapyOffcanvasStack` es imperativo (`push`/`close`).
- **Estado controlado `X`:** `X` / `defaultX` / `onXChange(x)`. Paneles persistentes: `open`/`defaultOpen`/`onOpenChange(open)` (ContextSlot, PanelGroup); plegables: `collapsed`/`defaultCollapsed`/`onCollapsedChange(collapsed)` (CollapsiblePanel, ContextPanel). Nada de `onToggle` para estado.
- **Valor de un control:** el valor principal de un control que elige valores es `value`/`defaultValue`/`onChange(value)` (Select, DatePicker, Segmented, FilterChips, Dropdown, Rating, Slider, Tabs…).
- **Listas de navegación:** `activeId` + `onSelect(id)` (acción: la app es dueña del id activo, normalmente desde el router). Rail, PanelGroup, ContextPanel, listas de PanelItem.
- **Tipos exportados con prefijo `Capy`:** todo tipo de los barrels lleva `Capy` (`CapyMenuItem`, `CapyPopoverSide`…), igual que los componentes.
- **Convención de `onChange`:** los inputs de valor llaman `onChange(value)` con el valor ya tipado (Select: `string | null` o `string[]` según `multiple`; DatePicker: `Date | null`); los wrappers de un control nativo (CapyInput, CapyTextarea, CapySwitch, CapyCheckbox…) pasan el evento `onChange(event)`; CapyAutocomplete usa `onChange(text)` + `onSelect(option)` y CapyMaskedInput `onValueChange`.

### Sistema de movimiento (una sola fuente de verdad)

- Tokens: `--capy-ease`, `--capy-dur-fast|base|slow`. **Toda** duración deriva de ahí (no hay `0.2s`/`0.3s` sueltos, tampoco como fallback de `var()`). Excepciones intencionales: micro-press `0.08s`, duración de los loops (spinner `0.8s`, shimmer `1.4s`), delays.
- Curvas: los movimientos (transform, left/right, width/height) usan `var(--capy-ease)`. Para fades/opacidad hoy se aceptan los keywords `ease` / `ease-out` (p. ej. `capy-fade … ease-out`, opacidad del indicador). No agregar `cubic-bezier` sueltos.
- La animación es **intrínseca al componente y siempre activa**; no depende de la llamada.
- Switch de accesibilidad: `data-motion="reduced"` en `.capy-suave` (vía `useCapyThemeState`, persistido) + `@media (prefers-reduced-motion)` del SO. Un gate CSS al tope de `suave.css` apaga todo con `!important`, incluido el `::backdrop` de los `<dialog>`.
- Excepción del gate: los loops de carga (`.capy-spinner`, `.capy-table-spin`, `.capy-sk`) **no se congelan** (parecerían colgados): siguen `infinite` pero lentos (2.4s / 2.8s). Un loop nuevo se agrega a las dos listas de excepción del gate. Un solo keyframe de giro: `capy-spin`.
- En JS: **un solo helper**, `prefersReducedMotion(el?)` (`src/hooks/reducedMotion.ts`), que mira el SO **y** el `data-motion` del `.capy-suave` contenedor. No usar `matchMedia("(prefers-reduced-motion…)")` suelto.
- Salidas que esperan a la animación: se derivan del CSS (Offcanvas lee las duraciones computadas con `maxTransitionMs`; el toast se elimina en su `animationend`, con `TOAST_LEAVE_MS` solo como red de seguridad).
- Indicador deslizante (rail, tabs, ctxlist, segmented): **un solo motor**, `useSlidingIndicator` + `slidingIndicatorLogic.ts`, y **una sola regla CSS** compartida en `suave.css` (geometría, `is-visible`, `is-ready`); cada componente solo define radio/fondo/sombra. Primer posicionamiento sin transición (`is-ready`), luego anima.

### Rendimiento

- **Build por módulo** (`preserveModules`): `dist/index.js` + un `.js`/`.d.ts` por archivo de `src`. Un consumidor paga solo lo que importa (CapyButton solo: ~0,6 kB min). `suave.css` sigue siendo único.
- **`"use client"` (React Server Components):** el build agrega la directiva a cada módulo de `dist` que importa `react` (componentes y hooks); la lógica pura y el barrel quedan sin ella, así un Server Component puede importar helpers y tipos. La decisión vive en `scripts/useClient.mjs` (testeada) y `scripts/check-use-client.mjs` hace fallar el build si falta. En `@capy/access`, la raíz (contexto y `<Can>`) lleva la directiva; `./core` y `./nav` no.
- **Posicionar overlays: un solo motor.** Toda la matemática de flip/clamp vive en `placePopover` (`components/overlays/popoverLogic.ts`, pura: ancla rect | punto | `null`, `flip` `auto|if-overflow|false`, `shift`, `mainMin`, `width`, `align: "auto"`, `dir`). En componentes se usa `usePlacement` (`hooks/usePlacement.ts`): mide ancla + flotante (o `estimate`), `onViewportChange` + `ResizeObserver`, guarda de igualdad y oculto hasta medir (`hideUntilPlaced: false` si el menú toma el foco al abrir: oculto no recibe foco). Cada componente declara sus opciones como constante (`SELECT_MENU_PLACEMENT`, `ACTION_MENU_PLACEMENT`, `TOUR_PLACEMENT`…); los helpers viejos (`placeMenu`, `placeActionMenu`, `popoverPosition`, `clampMenuPosition`…) son wrappers. Fuera de alcance: el arrastre del Fab. Ojo: un `DOMRect` trae `x`/`y`; el motor distingue punto de rect por `top`.
- **Reubicar overlays en scroll/resize:** siempre `onViewportChange(fn)` (`hooks/rafThrottle.ts`), ya incluido en `usePlacement`: un recálculo por frame, listeners pasivos, cleanup que cancela el frame. La medición inicial va sincrónica en el `useLayoutEffect`.
- **Valores de contexto memoizados** (ej. `useCapyThemeState`): un objeto nuevo por render re-renderiza a todos los consumidores.
- **Resize de columnas de CapyTable:** el borrador se pinta en el DOM por frame; `widths`/`onColumnWidthsChange` se confirman al soltar.
- **Sin conexión:** `useOnlineStatus()` + `CapyOfflineBanner` (feedback). `navigator.onLine` solo garantiza red local, no que el servidor responda.

## Flujo de trabajo

- **Gate:** `pnpm check` (desde `capy/` o por paquete). En `@capy/ui` y `@capy/access` = typecheck + lint + format:check + test; en `@capy/tokens` = typecheck + lint + format:check. Cada paquete tiene su `eslint.config.js`, `.prettierrc.json` y `.prettierignore` (copiados de `@capy/ui`, mismas versiones de devDeps: el lockfile no suma paquetes). Debe quedar verde antes de cerrar.
- **CI:** `.github/workflows/ci.yml` corre en cada push y PR: `pnpm install --frozen-lockfile` + `pnpm check` + `pnpm build` + `pnpm --filter @capy/ui build:demo` (un catálogo roto no mergea); sube `packages/ui/dist-demo` como artefacto `demo` (14 días, sin Pages: el repo es privado). Un segundo job, `visual`, corre la regresión visual dentro de la imagen de Playwright. La versión de pnpm sale de `packageManager` del `package.json` raíz.
- **Tests DOM:** además de los `*Logic.test.ts`, los `*.test.tsx` montan con `renderSuave` (`src/test/`, raíz `.capy-suave` + `user`) y chequean foco/ARIA/teclado y `await axe(container)` → `toHaveNoViolations()`. jsdom no trae `<dialog>`, `matchMedia`, `ResizeObserver` ni `scrollIntoView`: los polyfills están en `src/test/polyfills.ts` (breakpoints con `setMediaMatches`).
- **Regresión visual:** `pnpm --filter @capy/ui test:visual` compara capturas del demo compilado contra `packages/ui/visual/__screenshots__/` (Chromium 1280×800; claro en todo el catálogo, oscuro en un subconjunto). Corre dentro de la imagen fijada `mcr.microsoft.com/playwright:v1.63.0-noble` vía Docker (`visual/run.sh`), igual que el job `visual` del CI (que sube `visual-report` si falla). Cambio visual intencional → `test:visual:update` y commitear los PNG. Las baselines se regeneran **solo dentro de la imagen**, nunca con un Playwright local. No está en `pnpm check`.
- **Demo de ui:** `pnpm --filter @capy/ui dev` → `localhost:5174` (puerto fijo con `strictPort`).
- Seguimiento de features en `odd/tasks/*.md` (un doc por feature: objetivo, tareas, evidencia).

## Gotchas (te ahorran horas)

- **"Bug visual" en el demo → sospechar HMR antes que el código.** Si un select no muestra el valor, un dropdown abre detached, o un cambio CSS no se refleja: casi siempre es **HMR congelado** (pasó con dos `pnpm dev` a la vez). Chequear que haya UN solo dev server, mirar el tail de su log, y **reproducir headless en server fresco** antes de tocar nada. El `strictPort: true` del demo existe para que un segundo `pnpm dev` falle fuerte en vez de forkear.
- (Entorno de dev) `rg` con match resaltado puede corromper la salida en esta terminal → usar `rg --color never`. `sd` interpreta strings que empiezan con `--` como flags → usar `sd -s` o el editor.
