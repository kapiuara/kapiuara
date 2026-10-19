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
- **ESLint flat** solo con `rules-of-hooks` + `exhaustive-deps` (reglas de React-Compiler apagadas) + Prettier.

## Convenciones de `@capy/ui`

- **Tokens CSS `--capy-*` bajo `.capy-suave`.** Todo color/espaciado/movimiento sale de ahí. No hardcodear valores: usar el token.
- **Lógica pura separada:** cada componente con lógica no trivial tiene su `*Logic.ts` testeado con vitest. El `.tsx` orquesta DOM, el `Logic` decide.
- **Barrels por categoría** (inputs, data, navigation, overlays, layout, display, feedback).
- **Atomic / container-presentational.** Contenido rico siempre por props (nada atado a un módulo de negocio).
- **Copy e identificadores en inglés** en el código; la UI del design system va en español neutro.

### Sistema de movimiento (una sola fuente de verdad)

- Tokens: `--capy-ease`, `--capy-dur-fast|base|slow`. **Toda** duración/curva deriva de ahí (no hay cubic-bezier ni `0.2s` sueltos). Excepciones intencionales: micro-press `0.08s`, loops (spinner), delays.
- La animación es **intrínseca al componente y siempre activa**; no depende de la llamada.
- Switch de accesibilidad: `data-motion="reduced"` en `.capy-suave` (vía `useCapyThemeState`, persistido) + `@media (prefers-reduced-motion)` del SO. Un gate CSS al tope de `suave.css` apaga todo con `!important`.
- Indicador deslizante (rail, tabs, panel): **un solo motor**, `useSlidingIndicator` + `slidingIndicatorLogic.ts`. Cero duplicación. Primer posicionamiento sin transición (`is-ready`), luego anima.

## Flujo de trabajo

- **Gate:** `pnpm check` (desde `capy/` o por paquete). En `@capy/ui` = typecheck + lint + format:check + test; en `@capy/access` = typecheck + test; en `@capy/tokens` = typecheck. Debe quedar verde antes de cerrar.
- **CI:** `.github/workflows/ci.yml` corre en cada push y PR: `pnpm install --frozen-lockfile` + `pnpm check` + `pnpm build`. La versión de pnpm sale de `packageManager` del `package.json` raíz.
- **Demo de ui:** `pnpm --filter @capy/ui dev` → `localhost:5174` (puerto fijo con `strictPort`).
- Seguimiento de features en `odd/tasks/*.md` (un doc por feature: objetivo, tareas, evidencia).

## Gotchas (te ahorran horas)

- **"Bug visual" en el demo → sospechar HMR antes que el código.** Si un select no muestra el valor, un dropdown abre detached, o un cambio CSS no se refleja: casi siempre es **HMR congelado** (pasó con dos `pnpm dev` a la vez). Chequear que haya UN solo dev server, mirar el tail de su log, y **reproducir headless en server fresco** antes de tocar nada. El `strictPort: true` del demo existe para que un segundo `pnpm dev` falle fuerte en vez de forkear.
- (Entorno de dev) `rg` con match resaltado puede corromper la salida en esta terminal → usar `rg --color never`. `sd` interpreta strings que empiezan con `--` como flags → usar `sd -s` o el editor.
