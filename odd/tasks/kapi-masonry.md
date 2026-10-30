# `KapiMasonry`: grilla de alturas distintas (estilo Pinterest)

## Objetivo

Una grilla donde cada tarjeta mide lo que mide y se empaquetan hacia arriba, sin filas de alto
uniforme. Pedido textual del usuario: «me falta algo tipo grid con distintos tamaños, por ejemplo
tipo Pinterest lo que hace o similar».

## Problema

`KapiGrid` no puede y no es cuestión de sumarle una prop. Es `auto-fit` + `minmax(min, 1fr)` o
`cols` fijas, y en las dos **todas las celdas de una fila comparten el alto de la fila**. Lo de
Pinterest es justamente que no hay filas.

## Lo nativo todavía no sirve (verificado, 2026-10-30)

El masonry nativo de CSS **no es usable** para un design system que se distribuye:

- El spec **abandonó** `grid-template-rows: masonry` y `display: masonry`. La sintaxis que quedó
  es **`display: grid-lanes`**.
- Safari 26.4 es el único que lo trae activado por defecto (iOS Safari 26.4 incluido), con un uso
  global reportado cerca del **7%**. Chrome, Edge y Firefox lo tienen **detrás de flag**.
- Una fuente afirma que Chrome 121+ y Safari 17.4+ ya lo traen; contradice al resto y se descarta.

Fuentes: [modern-css.com](https://modern-css.com/css-grid-lanes/),
[piccalilli](https://piccalil.li/blog/native-masonry-layouts-with-css-grid-lanes/),
[buildmvpfast](https://www.buildmvpfast.com/blog/css-grid-lanes-native-masonry-2026).

**Tampoco se hace progressive enhancement con `@supports`.** Tendría dos caminos de layout que
renderizan distinto según el navegador, y el gate visual corre **sólo Chromium**: el camino de
Safari quedaría sin probar. Dos layouts, uno sin gate, es una trampa de mantenimiento. Se elige un
solo camino, determinista, y se revisa cuando `grid-lanes` pase del 90% de soporte.

## Decisión: grid + `span` de filas medido

De los tres caminos posibles, dos se descartan por la **misma** razón y no es de rendimiento:

| camino | orden de lectura | veredicto |
|---|---|---|
| `columns` de CSS | **col-major**: se lee 1,2 / 3,4 / 5,6 hacia abajo, pero el DOM dice 1,2,3,4,5,6 | descartado |
| N contenedores de columna en JS | igual col-major: el DOM queda `[1,4,7][2,5][3,6]` | descartado |
| **grid + `span` medido** | **el DOM no se toca**: orden de foco y de lector = orden visual | **elegido** |

En los dos descartados, el orden del DOM deja de coincidir con lo que se ve. Eso rompe el orden de
tabulación y lo que anuncia un lector de pantalla. Para una galería donde el orden da igual sería
tolerable; para resultados ordenados (que es lo que tiene este producto) está mal.

El elegido: un solo contenedor `grid` con `grid-auto-rows` chico; se mide el alto natural de cada
ítem y se le pone `grid-row-end: span N`. Los ítems quedan **en orden, en un solo padre**.

Lo que compra, además de la accesibilidad:

- **Lo responsive se hereda:** las columnas las resuelve CSS (`repeat(auto-fill, minmax(min, 1fr))`),
  así que la API puede ser la misma que ya conoce `KapiGrid` (`min`, `cols`, `gap`).
- **Degrada bien:** sin JS, antes de medir, o con `ResizeObserver` ausente, cada ítem es `span 1` y
  se ve una grilla normal. Nunca un layout roto.
- **La lógica es pura:** `masonrySpan(height, rowUnit, gap)` es una función con tests, que es la
  convención del repo (el `.tsx` orquesta DOM, el `Logic` decide).

## La carrera de las webfonts (ya mordió dos veces en este repo)

Medir altos y guardarlos es exactamente el patrón que rompió `main` con `useFrameHeight` y que
`useRailOverflow` esquivó. Acá la defensa es un **`ResizeObserver` por ítem**: cuando entra Nunito
o carga una imagen, el alto del ítem cambia y el observer vuelve a medir **ese** ítem. No alcanza
con observar el contenedor, porque el contenedor no cambia de tamaño cuando cambia el alto de un
hijo que ya tiene su `span`.

## Alcance autorizado

- `packages/ui/src/components/layout/`: `KapiMasonry.tsx`, `masonryLogic.ts` + tests,
  `useMasonrySpans.ts`, su CSS, y la salida por el barril de `layout`.
- `src/publicApi.test.ts`: los nombres nuevos (`KapiMasonry`, `KapiMasonryProps`).
- El demo: una sección en el catálogo que lo muestre, con su baseline.
- `CHANGELOG.md` y README.

Fuera de alcance: virtualizar (una galería de miles de ítems es otro trabajo), arrastrar para
reordenar, y `grid-lanes` nativo.

## TDD

Modo efectivo **off** (ningún archivo del proyecto lo declara; la convención es test junto al
código). Runner: `CI=true pnpm check` y `test:visual` dentro de la imagen fijada.

## Tareas

- [x] **T1 · `masonryLogic.ts` + tests.** `masonrySpan` y lo que haga falta para las columnas.
      Entrada inválida (alto 0, `NaN`, sin medir) devuelve `span 1`: mejor grilla normal que rota.
      Ruta: inline. Commit `bfa2517`. 6/6 verdes.
- [x] **T2 · `useMasonrySpans.ts` + `KapiMasonry.tsx` + CSS.** `ResizeObserver` por ítem.
      API alineada con `KapiGrid`: `min`, `cols`, `gap` (reusa `gapValue`/`gridColumns` de
      `layoutPrimitives.ts`, así que no hay una segunda fuente para el template de columnas).
      Ruta: **delegada** (disparó el trigger de escritor: 4 archivos no triviales).
- [x] **T3 · Tests DOM** con geometría simulada (jsdom no tiene layout). 16/16 verdes.
- [x] **T4 · Demo + baseline + docs.** Ruta `estructura/masonry`, `publicApi`, CHANGELOG.

## Evidencia

- `CI=true pnpm check`: 250 archivos, **2748 tests verdes**, exit 0.
- `test:visual:update` dentro de la imagen fijada: **283 verdes**. Una baseline nueva
  (`light-estructura-masonry.png`) y **tres existentes movidas, las tres medidas antes de
  aceptarlas**:
  - `light-shell.png` / `dark-shell.png`: 14.7k y 15.0k píxeles, bbox `(106, 453)–(326, 800)`. Es
    la lista del panel de «Estructura», donde entró la entrada «Masonry». Es la única captura del
    pipeline que muestra el panel, así que era la esperada.
  - `light-fundamentos-props.png`: **76 píxeles**, bbox `(42, 109)–(51, 120)` — una caja de 9×11,
    o sea un carácter. Recortado y mirado: el texto «113 componentes» pasó a «114». Ese contador
    **se deriva del código** (`scripts/propsDoc.mjs`), no se mantiene a mano.
- La captura del masonry, mirada: tres columnas, alturas distintas, sin huecos verticales, y la
  primera fila va 1, 2, 3 — la tarjeta 4 cae bajo la 1 porque es la columna que se libera primero.

## Lo que la captura NO cubre

La segunda tarjeta del demo («Tres columnas, gap 20 y grano de 4px») queda **abajo del fold**:
`catalog.spec.ts` fotografía `main.kapi-content`, que mide 930×800. O sea que las props `cols`,
`gap` y `rowUnit` juntas no tienen baseline. Las cubren los tests DOM, no un píxel.

## De yapa: los conteos del `publicApi.test.ts`

Los comentarios que separan los grupos (`(115)`, `(179)`, `(360)`…) se mantenían a mano al lado de
dos listas que el gate mantiene solas, y **uno ya mentía**: decía 357 tipos cuando eran 360. Es el
tercer caso del mismo patrón en esta semana (las «216 capturas» del `CLAUDE.md`, la lista de
versiones publicadas). En vez de borrar el número —sirve, da la escala de cada grupo de un vistazo—
se lo ató a la lista: el archivo ahora se lee a sí mismo y compara los ocho conteos. Verificado en
rojo a propósito antes de darlo por bueno.
