# Migración del Portal UCU de Mantine a `@kapiuara/ui`

Objetivo: el Portal UCU deja de depender de Mantine y se dibuja con `@kapiuara/ui`, **sin cambiar
un píxel** del diseño actual. El árbitro es el gate visual del portal, no el criterio de nadie.

- **Repos**: `ucu/portal` (rama `feature/20430-piloto-kapiuara`, ticket Redmine #20430) y este.
- **Estado de la librería**: `0.30.0` publicada. Lo de este tramo está en `main` sin publicar.
- **Gate**: `frontend/e2e/baseline-visual.spec.js`, 21 capturas, viewport 1366×900,
  tolerancia **120 píxeles absolutos**, `workers: 1`.

## Dónde está

Corrida completa del gate el 2026-11-30 (`E2E_BASE_URL=http://localhost:5173`, 3,3 min):
**9 capturas pasan, 7 fallan por píxeles, 1 murió con el navegador y 4 no llegaron a correr.**

|                                          |                                         |
| ---------------------------------------- | --------------------------------------- |
| Archivos del portal que importan Mantine | **6 de producción** + 11 de test        |
| Lo mismo antes de empezar                | 34                                      |
| Suite del portal                         | 373 / 373                               |
| `eslint --max-warnings 0`                | limpio                                  |
| `vite build`                             | OK                                      |
| Gate visual                              | 9 pasan · 7 fallan · 5 sin medir        |
| Commits en la rama del portal            | 39 sobre `origin/develop`, ya empujados |

Píxeles por ruta, medidos. El límite es **120**:

| Ruta                  | Diferencia | Qué es                                                             |
| --------------------- | ---------- | ------------------------------------------------------------------ |
| `/admin/sesiones`     | 139        | residuo del ítem activo de la barra lateral                        |
| `/admin`              | 151        | ídem + borde derecho de la cabecera                                |
| `/admin/aplicaciones` | 157        | ídem, y además la página mide 997px de alto donde la base mide 996 |
| `/admin/contrasenas`  | 159        | sin diagnosticar                                                   |
| `/admin/dominios`     | 4438       | sin diagnosticar; sospecha de anchos de columna                    |
| `/admin/usuarios`     | 2149       | **estructural**: anchos de columna                                 |
| `/admin/usuarios/:id` | 5518       | **estructural**: anchos de columna                                 |

**Cinco rutas nunca se midieron**: `/admin/atributos`, `/admin/metodos-auth`, `/admin/reportes`,
`/admin/migraciones` y `/admin/parametros`. En `/admin/atributos` el navegador se cerró solo en
medio de la captura (`Target page, context or browser has been closed`) y Playwright abortó el
resto; con 16 GB de RAM repartidos entre 20 contenedores y varios agentes, es carga de la máquina y
no del código. **El primer paso al retomar es correr el gate con la máquina descargada**: hasta
entonces no se sabe si esas cinco pasan.

Las cuatro primeras de la tabla están a menos de 40 píxeles de pasar. `/admin/dominios` y las dos de
usuarios no se cierran con un valor.

## Pendientes en el portal

### 1. El bloque de infraestructura — sale junto o no sale

Estos cinco son lo único de producción que todavía importa Mantine, y se apagan en un solo
movimiento porque dependen entre sí:

- `frontend/src/main.jsx` — `MantineProvider`, `ModalsProvider`, `Notifications` y los tres CSS.
- `frontend/src/theme/theme.js` — `createTheme` + `virtualColor`.
- `frontend/src/components/PuenteDeTemaKapi.jsx` — lee el esquema de Mantine y lo escribe en Kapi.
- `frontend/src/components/ui/ColorSchemeToggle.jsx` — **escribe** el esquema; es el que manda hoy.
- `frontend/src/test/render.jsx` — envuelve en los dos proveedores.

**Ya no hay bloqueante.** El que había: ningún token `--ucu-*` existía en CSS estático, los generaba
`cssVariablesResolver` de `theme.js` en tiempo de ejecución, así que sacar `MantineProvider` apagaba
el tema entero. Eso se resolvió con `frontend/src/theme/ucuVars.js`, que los emite como hoja propia
desde el mismo `tokens.js`, con 5 tests. Verificación: como los valores salen de la misma fuente, el
gate visual **no se movió ni un píxel** al instalarlo.

Orden: `ColorSchemeToggle` pasa a escribir `data-theme` (lo que lee `KapiRoot`) → `PuenteDeTemaKapi`
se borra → `main.jsx` pierde los proveedores y los CSS → `theme.js` queda sólo con lo que use
`ucuVars.js` → `render.jsx` envuelve sólo en `KapiRoot`.

### 2. `Paginacion.jsx` — decisión de producto, no de código

`frontend/src/components/ui/Paginacion.jsx` sigue con el `Pagination` de Mantine. **No hay
paginación numerada en toda la librería**: `KapiPagination` dibuja un rango con cuatro flechas
(«1–20 de 340»), no botones numerados. Y las firmas no se parecen:

|        | Mantine (lo que pasan los 5 llamadores) | `KapiPagination`                             |
| ------ | --------------------------------------- | -------------------------------------------- |
| página | `value`                                 | `page`                                       |
| cambio | `onChange`                              | `onChange`                                   |
| total  | `total` = cantidad de **páginas**       | `total` = cantidad de **filas** + `pageSize` |

Tres caminos: adoptar el rango con flechas (cambia el diseño), escribir la numerada en el portal, o
agregarla a la librería. **No la reimplementé a propósito**: las páginas que la usan son justo las
que todavía fallan el gate, así que no hay regla con la cual medir si quedó exacta.

### 3. Los 11 archivos de test que envuelven en `MantineProvider`

`AppCard.test.jsx`, `ErrorBoundary.test.jsx`, `rutas-protegidas.test.jsx`, `Esqueleto.test.jsx`,
`TablaResponsive.test.jsx`, `Aplicaciones.test.jsx`, `Inicio.test.jsx`, `Parametros.test.jsx`,
`Reportes.test.jsx`, `UsuarioDetalle.test.jsx`, `RestablecerClave.test.jsx`.

Mecánico una vez que cae `render.jsx`. Dos usan `Table` de Mantine como fixture y uno mockea
`@mantine/notifications`: esos tres piden un reemplazo, no un borrado.

### 4. Los píxeles que quedan

**Las tres rutas a menos de 40.** El residuo de `/admin` son tres bandas medidas:

```
y  72- 84   x 16-223   56 px
y  99-111   x 16-223   56 px
y  27- 34   x 1226-1313  39 px
```

Las dos primeras son la curva de arriba y la de abajo de la primera pastilla de navegación: el
medio recto coincide, los bordes no. Aparecieron recién con `line-height: 1.45` en `.ucu-sidenav`
(`ucu.css:3521`), que es lo que bajó esa ruta de 2054 a 151. La caja del ítem está declarada en dos
lugares — `height: 40px` en `.ucu-sidenav` (`ucu.css:1398`) y el `padding: 8px 12px` en
`.kapi .ucu-sidenav` (`ucu.css:2974`) — y el interlineado nuevo recentra el texto moviendo esos
bordes. Fijar la caja para que el texto se recentre sin mover la pastilla vale ~112 píxeles
repartidos en las tres rutas, y podría pasarlas a las tres.

La tercera banda es el borde derecho de la cabecera. Con `gap: 7px` los dos huecos del grupo quedan
un píxel cortos cada uno; forzar 8px llevó `/admin` de 151 a **554**, porque entonces el grupo queda
2px ancho de más. El 7 se queda.

**Las dos estructurales.** `KapiSheet` y la `Table` de Mantine reparten los anchos de columna
distinto: en `/admin/usuarios` el contenido de cada columna arranca en otra `x`. Medido en
`y 360-390`, el identificador monoespaciado y la insignia «Activo» caen ~6px a la izquierda de la
línea base. No es un valor: es cómo se distribuye el ancho. O se le da control de anchos a
`KapiSheet`, o se resella la línea base de esas dos rutas.

### 5. Desinstalar

Recién cuando no quede ningún import: sacar `@mantine/core`, `@mantine/hooks`, `@mantine/form`,
`@mantine/modals`, `@mantine/notifications` y `@mantine/dates` del `package.json`. Los reemplazos
propios ya existen y están en uso: `hooks/useAlternar.js`, `hooks/useFormulario.js`,
`hooks/useMovimientoReducido.js`.

## Pendientes en la librería

### Huecos encontrados usándola en serio

Están documentados en `packages/ui/docs/huecos-migracion-mantine.md`. Los cinco de este tramo:

1. **Un botón que es enlace queda subrayado.** `KapiButton render={<Link/>}` da
   `<a class="kapi-btn">`, y `.kapi-btn` no apaga el subrayado del navegador. El `Button` de Mantine
   sí lo hacía. Hoy el portal lo tapa con `.kapi a.kapi-btn { text-decoration: none; }`.
2. **`KapiTooltip` no tiene flecha.** Mantine traía `withArrow` + `arrowSize`. No hay equivalente.
3. **`span.kapi-tip` rompe layouts.** El globo envuelve al disparador en un `inline-flex`, así que
   donde el hijo era un flex item que se estiraba, deja de estirarse.
4. **`KapiMenuButton` no expone ranura para su `<button>` interno.** Para tocarlo hay que escribir
   `.ucu-user-btn .kapi-btn`, que es acoplarse a la estructura.
5. **Su chevron es `size={15} strokeWidth={2.2}`**, y el de lucide por defecto es 16 / 2. Un píxel
   de glifo que, con el grupo anclado a la derecha, corre todo lo que tiene al lado. Y **no se
   arregla por CSS**: `stroke-width` se escala con el viewBox y adelgaza el trazo (medido: 166 → 646).
   El portal lo resolvió con `chevron={false}` y su propio `<ChevronDown size={16}/>`.

### Publicar

Las entradas de este tramo están escritas dentro de `## 0.30.0`, que **ya está publicada**. Al
liberar: mover a un `## 0.31.0` nuevo, subir `packages/ui/package.json`, y commitear con el patrón
de `3bb021d2` (`chore: preparar @kapiuara/ui X.Y.Z … para publicar`). No hay backports: el consumidor
va a la última o no va.

Lo que entra en esa versión y todavía no está publicado: `KapiAppFrame` con `before` y `contentId`
(`0ad0cf84`), la hoja `mantine-compat.css` y los codemods de traducción.

## Cómo retomar desde otra PC

```bash
# 1. El portal, en la rama
cd ucu/portal && git checkout feature/20430-piloto-kapiuara

# 2. La librería, enlazada local (NO está publicada todavía)
cd kapiuara && pnpm install && pnpm --filter @kapiuara/ui build

# 3. Levantar el portal. DOS compose distintos, y no dan lo mismo:
cd ucu/tilt && tilt up            # el stack completo: sirve https://portal.ucu.local por Traefik
cd ucu/portal && docker compose -f docker/compose.yaml up -d   # sólo el portal, en localhost:5173
# NUNCA con -v en ninguno de los dos: el Postgres de dev hospeda SEIS bases

# 4. El gate — con la URL explícita, ver la trampa de abajo
cd frontend && E2E_BASE_URL=http://localhost:5173 npx playwright test e2e/baseline-visual.spec.js

# 5. El resto
npx vitest run && npx eslint src --max-warnings 0 && npx vite build
```

En este repo: una sola corrida de `pnpm check` o `pnpm test:visual` a la vez.

## Trampas que ya costaron tiempo

- **`portal.ucu.local` devuelve 404 cuando el portal se levanta con su propio compose, y Traefik
  está bien.** Hay dos stacks: `ucu/tilt/base-ucu/portal/compose.yaml` levanta
  `ucu-dev-portal-front` con las etiquetas de Traefik y en la red `traefik-public`, y ahí el
  hostname funciona. `ucu/portal/docker/compose.yaml` levanta `portal-frontend` en su propia red,
  **sin etiquetas**, así que Traefik no tiene nada que rutear y contesta su 404. El `baseURL` por
  defecto del gate es `https://portal.ucu.local`, así que con el segundo stack arriba hay que
  correrlo con `E2E_BASE_URL=http://localhost:5173`; si no, mide ~98000 píxeles contra la página de
  error de Traefik y parece una regresión de CSS que no existe.
- **Correr una sonda de Playwright borra `test-results/`.** Los PNG de diferencia que se usan para
  medir se van con ella; hay que regenerarlos después.
- **Una caja de línea más chica empuja el texto hacia ABAJO** cuando el ítem es flex centrado con
  alto fijo. Va al revés de lo que parece. Barrido en `.ucu-sidenav`: 1.4 → 2054, **1.45 → 151**,
  1.5 → 151, 1.55 → 2054.
- **Mapear los tokens en bloque empeora todo.** `.kapi { --kapi-ink: var(--ucu-text); … }` subió las
  cuatro rutas de admin a la vez (151→334, 139→321, 2146→2350, 5518→5715): Kapi usa esas tintas
  donde la línea base no tiene `--ucu-text`. Las anulaciones van por componente.
- **Mantine 7 compila los nombres de clase a hashes** (`m_4addd315`), así que `.mantine-NavLink-*`
  no se puede grepear en el `styles.css` compilado. Lo único legible ahí son las custom properties.
- **Medir, no estimar.** Leer el PNG de diferencia con PIL y agrupar las filas contiguas en bandas
  `(y0-y1, x0-x1, cantidad)` ordenadas por tamaño nombra al culpable en una corrida. Y para saber
  qué regla gana, recorrer `document.styleSheets` en Playwright filtrando por
  `e.matches(r.selectorText)`: razonar sobre especificidad falló tres veces, la sonda acertó siempre.

## Lo que NO hay que hacer

- **No desplegar el portal nuevo en kapiuara**: el usuario lo quiere ver y testear antes.
- **No publicar `@kapiuara/ui`** hasta que la migración esté completa; va todo junto.
- **No `npm`**, siempre `pnpm`.
- **No tocar `ucugestionfront`.**
- En el portal: nunca `git add -A` ni `git add .`; el mensaje de commit es exactamente `ref #20430`.
