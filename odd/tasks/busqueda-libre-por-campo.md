# Búsqueda libre por campo elegido

## Objetivo

Que la persona pueda elegir **sobre qué campo** buscar texto libre, en vez de que el
texto siempre vaya contra "todo". Es la última deuda de la conversación original sobre
búsqueda facetada, después de los operadores (PR #86).

## Problema

Hoy `KapiFacetedSearch` tiene dos caminos separados:

- **Facetas**, que producen un chip con `apply(value, operator)`.
- **Texto libre**, que sale por `onText(text)` **sin faceta asociada**.

`facetKeyAction` exige `!s.pending` para emitir `"text"`
(`facetedSearchLogic.ts:141`), así que con una faceta elegida el texto escrito solo
sirve de filtro de opciones y Enter no emite nada. Y `KapiFacetKind` es
`"list" | "date" | "dateRange" | "flag"`: **no hay un kind de texto**.

La consecuencia es que "buscar `pepe` en Solicitante" no se puede expresar. Cada
pantalla lo resuelve a mano concatenando campos: `TramitesListView` busca contra
`` `${t.numero} ${t.asunto} ${t.solicitante}` ``.

## Por qué así

El campo elegido es **una faceta más**, no un selector aparte. Misma forma de elegir,
mismo chip, mismo Backspace para quitar, misma lectura. Un selector aparte sería un
segundo modelo de filtro para mantener, que es justamente lo que se evitó al unificar
`advancedFilter` con las facetas.

El operador ya existe y ya se dibuja en el chip (`Asunto contiene: pepe`), así que un
campo de texto no necesita ninguna pieza nueva de presentación.

## Alcance autorizado

- `packages/ui/src/components/inputs/facetedSearchLogic.ts`
- `packages/ui/src/components/inputs/KapiFacetedSearch.tsx`
- Sus tests (`facetedSearchLogic.test.ts`, `KapiFacetedSearch.test.tsx`,
  `facetedSearchOperators.types.test.tsx` o un `*.types.test.tsx` nuevo)
- `packages/ui/demo/views/FacetedSearchDemo.tsx`
- `packages/ui/README.md`, `packages/ui/CHANGELOG.md`
- La captura `visual/__screenshots__/light-inputs-busqueda-facetada.png` si cambia

**Fuera de alcance:** `packages/tokens` (no se toca), `TramitesListView` (la pantalla de
ejemplo se migra aparte si conviene), y cambiar la firma de `onText`.

## Diseño

1. `KapiFacetKind` suma `"text"`.
2. Con `pending` de kind `"text"`, `facetMenuItems` devuelve
   `[{ type: "text", text }]` cuando hay input, así Enter y el click comparten camino.
3. `facetKeyAction` recibe un campo **opcional nuevo** en su objeto de estado
   (`pendingText?: boolean`) y emite `"text"` cuando `(!s.pending || s.pendingText)` y
   el input tiene contenido. Opcional porque la función es API pública: agregar una
   propiedad opcional no rompe a quien ya la llama, igual que el 5º parámetro opcional
   de `facetMenuItems` en el PR #86.
4. En el componente, la acción `"text"` y el ítem `"text"` se bifurcan: con una faceta
   de texto pendiente llaman a `pending.apply(input.trim(), operator ?? "eq")`; sin
   faceta pendiente siguen llamando a `onText(input.trim())`.
5. Label nuevo `typeValue` ("escribir texto…") para la pista, al lado de `pickValue`.

## Restricciones

- No romper la API: `onText` sigue igual y sigue siendo requerido.
- `needsLoad` y `dating` no deben activarse para un kind `"text"`.
- `exactOptionalPropertyTypes` está activo: props opcionales como `?: T | undefined`.
- Copy de UI en español neutro con tuteo; identificadores y comentarios en inglés.
- Lógica pura en `*Logic.ts` testeada; el `.tsx` solo orquesta DOM.

## Criterios de aceptación

- Con una faceta `kind: "text"`, escribir y pulsar Enter llama a su `apply` con el
  texto y el operador elegido, y limpia el campo.
- Sin faceta pendiente, el texto sigue saliendo por `onText` (test existente verde).
- Backspace con input vacío suelta primero el operador y después la faceta.
- Un `apply` de un solo parámetro sigue compilando (test de tipos).
- `CI=true pnpm check` verde.
- `test:visual` verde (en Docker), con la baseline actualizada si el demo cambió.

## Checks

- `CI=true pnpm check` (typecheck + lint + format:check + test, los tres paquetes)
- `CI=true pnpm --filter @kapiuara/ui test:visual:update` dentro de la imagen fijada

## Entrega

Estrategia: `single-pr`. Forecast ~400 líneas (lógica + componente + tests + demo +
docs). Si al cerrar supera el presupuesto, se parte en lógica / componente+demo.

## Tareas

- [x] **T1** — `facetedSearchLogic.ts`: kind `"text"`, `pendingText` opcional en
      `facetKeyAction`, rama de texto en `facetMenuItems`, con tests.
      Ruta: delegada (va junto al componente, es el mismo contrato).
- [x] **T2** — `KapiFacetedSearch.tsx`: bifurcación de `"text"` hacia `apply`, label
      `typeValue`, tests de DOM y de tipos.
      Ruta: delegada (2+ archivos no triviales → disparador de escritor).
- [x] **T3** — Demo: tarjeta de búsqueda libre por campo en `FacetedSearchDemo.tsx`,
      con datos deterministas.
      Ruta: delegada.
- [x] **T4** — `README.md` (documentar el texto libre, que hoy no está documentado) y
      `CHANGELOG.md`.
      Ruta: delegada.
- [x] **T5** — Baseline visual y gate de accesibilidad.
      Ruta: inline (es correr el script y mirar el diff).

## Progreso

Creado 2026-10-27. Rama `feat/busqueda-libre-por-campo` desde `main` en `303ff89`.
Mapeo previo del componente hecho por un explorador delegado (disparador de mapeo:
7 archivos).

T1, T2 y T4 en el commit 9beaf41 (lógica, componente, tests, README, CHANGELOG); T3 (demo) en el commit siguiente.
Verificación: `CI=true pnpm check` verde (ui 2364 tests). T5 (baseline visual) queda pendiente: se corre en Docker.

Cierre 2026-10-27. Commits: `9beaf41` (lógica + componente + tests + docs),
`fe18871` (demo), `65a1bfb` (placeholder de la faceta de texto pendiente).

Verificación final: `CI=true pnpm check` verde, **2365 tests** en `@kapiuara/ui`.
`test:visual:update` en Docker: 216 capturas verdes en las dos pasadas, exit 0, y
**ninguna baseline modificada**.

Eso último se investigó en vez de darlo por bueno: `catalog.spec.ts` fotografía el
locator `main.kapi-content`, el contenedor que scrollea, así que el PNG mide 930×800
—el alto del viewport— y la tarjeta nueva, que queda abajo del fold, no mueve ningún
píxel. Documentado en `CLAUDE.md` bajo la regresión visual. El gate de accesibilidad
sí la cubre: `axe` recorre el DOM completo.

Corrección sobre el reporte del escritor: su decisión de apagar el menú con una faceta
de texto y el campo vacío era correcta en el motivo («Sin opciones» era mentira), pero
dejaba la faceta de texto como la única sin ninguna pista después de elegirla. Se
arregló reusando `typeValue` como placeholder (`65a1bfb`), con un test que fija los
tres estados del placeholder.
