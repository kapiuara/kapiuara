# Pantallas del demo alcanzables navegando

## Objetivo

Que las 10 pantallas del grupo `Pantallas` se alcancen con clicks. Hoy 9 de 10 solo
se alcanzan escribiendo `#/pantallas/<id>` a mano en la barra del navegador.

## Problema

`demo/App.tsx:121-122`:

```tsx
const panel = screen ? (
  screen.panel
) : (
  <KapiContextSlot ...>{group.sections.map(...)}</KapiContextSlot>
);
```

Cuando el grupo es `pantallas`, `screen` existe y el panel se reemplaza por el panel
propio de la pantalla. **La lista de secciones del catálogo nunca se dibuja para ese
grupo.** Y `goGroup` (`App.tsx:53-56`) navega siempre a `sections[0]`, que es `portal`.

`PortalPanel` y `PortalView` no llaman nunca a `ctx.go`, así que `portal` es un
callejón sin salida. Estado real de las 10 secciones navegando solo con clicks:

- **Alcanzable:** `portal`.
- **Sin ningún enlace entrante:** `acta`, `inscripcion`, `chat`.
- **Enlazadas solo desde pantallas que ya son inalcanzables:** `docente` (desde
  `ActaPanel`), y el tronco `personas`, `persona`, `tramites-inicio`, `tramites`,
  `tramite`.

**El rail es inocente.** `KapiRail` no recorta ni esconde ítems: no tiene `maxVisible`
ni agrupación colapsable, el fade de `useScrollEdves` es una máscara visual, y los 10
grupos se dibujan siempre. El problema es del panel del grupo `pantallas`.

### Por qué ningún gate lo vio

`visual/catalogRoutes.ts` parsea `demo/catalog.tsx` y `visual/openRoute.ts:21` abre
cada ruta con `page.goto("/#/${group}/${section}")`. **El gate entra por hash, nunca
por el rail ni por clicks**, así que las 10 pantallas tienen captura y gate de
accesibilidad, y ninguno de los dos puede detectar que son inalcanzables.

Es el mismo patrón que la captura recortada al viewport documentada hoy en `CLAUDE.md`:
el gate solo cubre lo que efectivamente ejercita.

## Diseño

**No se inventa una navegación nueva.** `ScreenCtx` ya tiene un canal de chrome del
demo que **las 10 pantallas ya dibujan**: `railToggle: ReactNode`. Se renombra a
`demoChrome` y pasa a contener el selector de pantallas **más** el checkbox del rail.

Ventaja decisiva: ninguna pantalla puede olvidarse de dibujarlo, porque las 10 ya
renderizan ese nodo hoy. Una pantalla nueva que siga el patrón lo hereda.

El selector es un `KapiMenuButton` con un `KapiMenuItem` por sección del grupo
`pantallas`, **derivado de `CATALOG`** (no una lista escrita a mano, que podría
desincronizarse). Es un control de una fila, así que el panel propio de cada pantalla
queda intacto debajo.

Se eligió `KapiMenuButton` y no un `KapiSelect` por convención del repo: el valor de un
`KapiSelect` es un valor, y esto es navegación. `KapiMenuItem` es la única forma de ítem
de menú del sistema.

### Lo que NO se hace

- No se mete la lista del catálogo dentro del panel de cada pantalla: ensuciaría el
  panel realista que es justamente lo que la pantalla demuestra.
- No se cambia `goGroup`: `portal` sigue siendo la entrada del grupo, y ahora tiene
  salida.
- No se tocan `packages/tokens` ni `src/` del design system. **Es un arreglo del demo.**

## Alcance autorizado

- `packages/ui/demo/views/screens/screenCtx.ts` (renombre del campo)
- `packages/ui/demo/App.tsx` (arma el chrome con el selector)
- Un componente nuevo del demo para el selector
- Los call sites de `railToggle` (~10 archivos, renombre mecánico)
- `packages/ui/demo/views/screens/**/*.test.tsx` (pasan `railToggle: null`)
- Un test nuevo de alcanzabilidad
- Las baselines de `visual/__screenshots__/` de las rutas de `pantallas`

## Restricciones

- Copy de UI en español neutro con tuteo; identificadores y comentarios en inglés.
- El demo tiene que seguir determinista (sin `Date.now()` ni azar): lo exige la
  regresión visual.
- `exactOptionalPropertyTypes` activo.
- El selector se deriva de `CATALOG`, nunca de una lista duplicada.

## Criterios de aceptación

- Desde cualquiera de las 10 pantallas se puede navegar a las otras 9 con clicks.
- El selector marca la pantalla activa.
- Un test falla si una pantalla del grupo deja de ofrecer el selector.
- `CI=true pnpm check` verde.
- `test:visual` verde con las baselines de `pantallas` actualizadas.

## Checks

- `CI=true pnpm check`
- `CI=true pnpm --filter @kapiuara/ui test:visual:update` en Docker

## Entrega

Estrategia: `single-pr`. Forecast ~350 líneas, de las cuales buena parte es renombre
mecánico. Si se pasa, se parte en (1) renombre del canal + selector, (2) tests.

## Tareas

- [x] **T1** — Renombrar `railToggle` → `demoChrome` en `ScreenCtx` y sus ~10 call
      sites, sin cambiar comportamiento. Ruta: delegada (renombre mecánico amplio).
- [x] **T2** — Componente del selector de pantallas, derivado de `CATALOG`, y armado
      del chrome en `App.tsx`. Ruta: delegada.
- [x] **T3** — Test de alcanzabilidad: por cada sección del grupo `pantallas`,
      renderizar el demo en esa ruta y afirmar que el selector está y lista las 10.
      Ruta: delegada (es el test que habría agarrado este bug).
- [x] **T4** — Baselines visuales de las rutas de `pantallas` y gate de a11y.
      Ruta: inline (correr el script en Docker y mirar el diff).

## Progreso

Creado 2026-10-27. Rama `fix/pantallas-alcanzables` desde `main` en `10e6264`.
Diagnóstico hecho por un explorador delegado (disparador de mapeo: el camino
catálogo → rail → panel → `renderScreen` cruza más de 15 archivos).

## Cierre

2026-10-27. Commits: `3838f02` (renombre `railToggle` → `demoChrome`), `5444237`
(selector + test de alcanzabilidad), `9f4a6d5` (el selector una sola vez, en el panel,
y anuncia la pantalla actual), más la regla del panel plegado.

`CI=true pnpm check` verde: **2376 tests** en `@kapiuara/ui`. `test:visual`: 216 verdes,
**ninguna baseline movida**.

### Correcciones sobre la primera entrega

1. **Selector duplicado.** El escritor reportó que 4 pantallas dibujan `demoChrome` dos
   veces (`PortalPanel:48` + `PortalView:128`, `InscripcionPanel:29` +
   `InscripcionView:354`, y el par de `personas`/`persona` que el CSS tapa). Se corrigió
   de raíz: el selector salió del canal por pantalla y se dibuja **una sola vez** desde
   `App.tsx`, arriba de `screen.panel`. No con `display:none`, que deja el nodo duplicado
   en el DOM —dos botones con el mismo nombre accesible, que axe y un lector sí ven— y
   deja el bug latente para la pantalla 11. El test pasó de `getAllByRole(...)[0]` a
   `getByRole`, que falla si aparece un segundo.
2. **Accesibilidad.** El check del ítem activo era `aria-hidden`, así que no se anunciaba
   cuál es la pantalla actual: ahora lleva `.kapi-sr-only`. Y el `aria-label` del
   disparador tapaba el texto visible (WCAG 2.5.3): pasó a `Pantalla: <label>`.
3. **Panel plegado.** `.demo-panel` recorta con `overflow:hidden` y el slot va de 258px a
   44px, así que el selector quedaba **cortado**, no escondido. Regla nueva en
   `demo.css` con `:has()` (ya usado en `kapi.css:2423,2430`). Verificado con una foto de
   página completa: queda la tira de 44px con el botón de reabrir, sin botón mutilado.

### Hallazgo: el panel y el rail NO tienen cobertura visual

`KapiShell.tsx:86` dibuja `{panel}` como **hermano** de `<main class="kapi-content">`
(línea 91), y `catalog.spec.ts:18` captura `main.kapi-content`. Entonces **el panel y el
rail quedan fuera de las 214 capturas de ruta**: los cubre sólo `shell.png`, en una única
ruta (`estructura/shell`) y dos temas.

Por eso este cambio movió el panel en las 10 pantallas y la suite dio 216 verdes sin
mover un píxel. La navegación del demo nunca tuvo cobertura visual; no se rompió ahora.

Es el tercer caso del mismo día de "el gate sólo cubre lo que ejercita": la captura
recortada al viewport, el gate que entra por hash en vez de por clicks, y este.
Documentado en `CLAUDE.md`.

### Queda afuera, a propósito

El checkbox del rail se dibuja **dos veces** en `portal` e `inscripcion` (header y panel).
Es preexistente, se ve en la foto de página completa, y es un trabajo aparte: tocarlo
mueve las capturas de `main.kapi-content` de esas dos rutas.
