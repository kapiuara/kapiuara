# Seleccionar por condición en `KapiTable`

## Objetivo

Que la cabecera de la columna de selección ofrezca condiciones con nombre, estilo Gmail:
"seleccionar todas las que estén en estado Presentada". Hoy el "seleccionar todo" es un
único checkbox: o todo o nada.

## Problema

`KapiTable.tsx:1080-1094` dibuja un solo `<input type="checkbox">` en la cabecera con
`onChange={() => commitSelection(toggleAllIds(sel, allIds))}`. No hay forma de pedir un
subconjunto. El consumidor tampoco puede armarlo por afuera: la barra de selección
(`bulkActions`, `:283`) recibe un contexto de `{ids, clear}` y **no expone las filas ni
`allIds`**, así que no puede calcular "las que cumplen X"; y aunque pudiera, la barra sólo
aparece **después** de seleccionar algo, que es justo lo contrario de lo que hace falta.

La afordancia tiene que estar donde la persona ya mira: la cabecera.

## Decisión de API (el porqué)

**Una prop declarativa, no un callback imperativo.** `KapiTable` ya recibe predicados del
consumidor (`isRowSelectable?: (row: T) => boolean`, `:311`; `rowLabel`, `:277`), así que la
forma ya existe en el paquete y se copia en vez de inventarse.

```ts
export type KapiTableSelectionPreset<T> = {
  id: string;
  label: string;
  icon?: ReactNode | undefined;
  match: (row: T) => boolean;
};
```

```ts
selectionPresets?: ReadonlyArray<KapiTableSelectionPreset<NoInfer<T>>> | undefined;
```

Tres cosas que no se deducen:

1. **`NoInfer<T>` es obligatorio.** `T` se infiere de `rows`. Un `match` en posición de
   parámetro es contravariante: si participa de la inferencia, un preset escrito con un tipo
   más chico ancla `T` ahí y la tabla termina aceptando filas que no son las suyas. Es la
   misma regla que el repo ya aplica a los `Id` inferidos desde los ítems (ver CLAUDE.md,
   "Ids genéricos"). Se fija con `@ts-expect-error` en el `.types.test.tsx`.

2. **La regla de qué pasa con la selección: dentro de lo que la tabla conoce, la selección
   queda exactamente igual a lo que cumple la condición; los ids de afuera se conservan.**
   O sea `next = (sel ∖ allIds) ∪ coincidencias`. No es arbitrario: es la generalización de
   lo que `toggleAllIds` (`tableLogic.ts:255`) ya hace, que conserva los ids ajenos. Importa
   porque `KapiTable` **sólo conoce las `rows` que recibe**: con `pagination` eso es la página
   visible (la tabla no recorta, el padre pasa la página), y con `manualFilter` es lo que
   devolvió el servidor. Si la regla fuera "reemplazar todo", elegir una condición en la
   página 2 borraría lo elegido en la página 1.

3. **Una condición que no coincide con ninguna fila va `disabled`.** Sale gratis: `KapiMenuItem`
   ya tiene `disabled` y la navegación por teclado ya lo saltea vía `actionableIndexes`
   (`menuButtonLogic.ts:22`). Es feedback honesto en vez de un ítem que no hace nada.

**El menú se dibuja con `KapiMenuButton`, no a mano.** Trae el portal, el posicionamiento
(`usePlacement`), el foco y la navegación por teclado. CLAUDE.md es explícito: `KapiMenuItem`
es la única forma de ítem y no se reimplementa la navegación. Los presets se traducen a
`KapiMenuItem` adentro del componente; la prop pública es declarativa porque un preset lleva
un **predicado**, no una acción.

## Alcance autorizado

- `packages/ui/src/components/data/tableLogic.ts` y su test
- `packages/ui/src/components/data/KapiTable.tsx` y sus tests
- `packages/ui/src/components/data/index.ts` (barril)
- `packages/ui/src/styles/kapi.css` (sólo el modificador nuevo)
- `packages/ui/src/publicApi.test.ts`
- `packages/ui/demo/views/TableSelectionDemo.tsx` y su test
- `packages/ui/demo/views/screens/tramites/TramitesListView.tsx` (condicional, ver T5)
- `packages/ui/CHANGELOG.md`, `packages/ui/README.md`
- Las baselines de `visual/__screenshots__/` que se muevan

**No se toca `packages/tokens`.** No hace falta ningún token nuevo.

## Tareas

- [x] **T1 — Lógica pura.** `selectOnlyWithin<Id>(selected: ReadonlySet<Id>, rowIds: readonly
      Id[], nextIds: readonly Id[]): Set<Id>` en `tableLogic.ts`, al lado de
      `applyRangeSelection` (`:274`). Conserva los ids de `selected` que no están en `rowIds`
      y suma todos los de `nextIds`. Sin mutar. Tests en `tableLogic.test.ts`: conserva los
      ajenos, reemplaza los de adentro, y `nextIds` vacío limpia sólo lo de adentro.
      Exportarla por el barril **sólo si `toggleAllIds` ya se exporta** (verificar
      `data/index.ts:26-42`); si se exporta, va también a `publicApi.test.ts` y al CHANGELOG.

- [x] **T2 — La prop y el menú.** El tipo `KapiTableSelectionPreset<T>` y la prop
      `selectionPresets` en `KapiTable.tsx`, con JSDoc por campo (lo exige
      `scripts/propsDocCoverage.test.mjs`). Partir el memo de `allIds` (`:632-637`) en
      `selectableRows` + `allIds` para poder mapear las coincidencias. En la cabecera, con
      `selectable` y al menos un preset, sumar un `KapiMenuButton` sólo-ícono al lado del
      checkbox. Clave de locale nueva en `KapiTableLabels` (`:167-200`) +
      `DEFAULT_TABLE_LABELS` (`:202-227`): `selectMatching: "Seleccionar por condición"`, usada
      como `aria-label` del disparador. El `KapiLabelRegistry` no cambia (la clave `table` ya
      existe). Buscar en el propio archivo cómo se dibuja el disparador sólo-ícono del menú de
      fila y copiar esa forma.

- [x] **T3 — CSS.** Modificador `.kapi-cbcol--presets` en `kapi.css` (al lado de `.kapi-cbcol`,
      `:2656-2668`) que ensanche la columna y acomode checkbox + disparador en fila.
      **`.kapi-cbcol` no se toca:** hoy mide 46px y cambiarla movería la baseline de *toda*
      tabla con `selectable` del catálogo, incluidas las que no usan la feature. Sólo paga el
      ancho quien la activa.

- [x] **T4 — Tests.** En `KapiTable.test.tsx`, dentro del bloque de selección (`:58-153`):
      abrir el menú y elegir una condición deja tildadas exactamente las filas que cumplen;
      una condición sin coincidencias aparece `disabled`; una fila que `isRowSelectable`
      rechaza **no** se selecciona aunque cumpla el `match`; y `await axe(container)`.
      En `selectionApi.types.test.tsx`, un `@ts-expect-error` que fije el `NoInfer<T>`.

- [x] **T5 — Demo.** La condición se agrega a `TableSelectionDemo.tsx` (ruta
      `data/tabla-seleccion`), con recorrido clic a clic en su test. Y **si**
      `TramitesListView.tsx` ya usa `selectable` en su `KapiTable`, sumar ahí las condiciones
      por estado ("Presentada", etc., de `demo/views/mock/tramites.ts:138`), que es el caso
      real que se reportó; si no lo usa, **no se agrega selección a esa pantalla**: se reporta
      y queda afuera. Datos deterministas, sin `Date.now()` ni azar.

- [x] **T6 — Doc y baselines.** Entrada en el CHANGELOG bajo `0.7.0` → "Agregado"
      (`0.7.0` todavía no está publicada: el `package.json` dice `0.6.0`, así que no fuerza un
      release aparte) y la sección de la tabla del README. Después `test:visual:update` en
      Docker y commitear los PNG que se muevan.

## Restricciones

- API pública de un paquete publicado en npm: el nombre del tipo y de la prop son para
  siempre. Tipos con prefijo `Kapi`, booleanos con estilo nativo, nada de `isX` como prop.
- `exactOptionalPropertyTypes` activo: las props opcionales reenviables se tipan
  `?: T | undefined` y no se pasa `undefined` a mano (spread condicional).
- Sólo exports nombrados. El cambio de API va en el **mismo commit** que su línea de
  `publicApi.test.ts`.
- Copy de UI en español neutro con tuteo; identificadores y comentarios en inglés.
- Nada de `box-shadow` ni duraciones sueltas: todo sale de tokens `--kapi-*`.
- El contraste no se verifica en vitest (jsdom no resuelve colores): lo cubre
  `visual/a11y.spec.ts`.

## Criterios de aceptación

- Con `selectionPresets`, la cabecera ofrece el menú; sin la prop, la cabecera queda
  **idéntica** a hoy (ninguna baseline de una tabla sin la feature se mueve).
- Elegir una condición selecciona exactamente las filas que cumplen, respeta
  `isRowSelectable` y conserva lo seleccionado fuera de las filas conocidas.
- Una condición sin coincidencias está deshabilitada y el teclado la saltea.
- `CI=true pnpm check` verde.
- `test:visual` verde con las baselines actualizadas.

## Modo TDD

**Resuelto: desactivado.** Ni `CLAUDE.md` ni la configuración del proyecto declaran TDD; que
haya tests no lo activa. Corren los chequeos funcionales de siempre: `CI=true pnpm check`
(typecheck + lint + format:check + vitest) y `test:visual` en Docker.

## Presupuesto

Estimado ~200-250 líneas autoradas (altas + bajas, sin contar PNG). Por debajo de las ~400 de
presupuesto, así que **un solo PR**, sin encadenar. Estrategia de entrega: `ask-on-risk`.

## Progreso

Creado 2026-10-27. Rama `feat/seleccion-por-condicion` desde `main` en `c1d0bdd`.
Mapa de la selección actual por explorador delegado (disparador: 4+ archivos).
Ruta elegida: **delegada** — T1-T6 tocan 2+ archivos no triviales (disparador de escritura).

## Fuera de este lote, anotado

- **Contador por condición** en el menú ("Presentada (12)"): útil, pero necesita formateo y
  decidir si el número cuenta lo filtrado o el dataset. Queda aparte.
- **Seleccionar todo el dataset** (no sólo lo que la tabla conoce): HECHO en el PR #105 con la
  prop `dataset` (`KapiTableDataset`). `selectedIds` sigue sin poder representar "todos", así que
  "todas" es un modo del consumidor. El contador remoto por condición entró después, por
  `count`/`onSelect` (y `pending`) en `selectionPresets`.
- El resto de la lista diferida vive en `odd/tasks/demo-usa-el-design-system.md`.

## Evidencia

Ruta de cada tarea: **delegada** a un escritor (T1-T6, disparador de escritura: 14 archivos).
Las dos correcciones de abajo fueron **inline**: edits mecánicos ya entendidos, sin
investigación pendiente, con el contexto completo ya en mano.

| Tarea | Commit | Qué cerró |
|---|---|---|
| T1 | `becafce` | `selectOnlyWithin` + 2 tests. **Interno**: `toggleAllIds` y el resto de la selección tampoco se exportan por el barril, así que no toca `publicApi.test.ts`. |
| T2 | `5278c28` | Tipo, prop con `NoInfer<T>`, `selectableRows`/`allIds` partidos, clave `selectMatching`, menú con `KapiMenuButton`. Barril y `publicApi.test.ts` en el mismo commit. |
| T3 | `a33daec`, `7fc7c8b` | `.kapi-cbcol--presets`; el segundo corrige el diseño del disparador. |
| T4 | `28ac948` | 6 tests DOM + el `@ts-expect-error` del `NoInfer`. |
| T5 | `e4c49ce` | 3 condiciones en `TableSelectionDemo` y 3 en Trámites (ya usaba `selectable`) + recorridos clic a clic. |
| T6 | `216b6cd`, `f7bbff5` | CHANGELOG, README y las 2 baselines. |

### Decisiones que el documento no previó

1. **El ancho no era sólo CSS.** `CHECKBOX_COL_WIDTH` (46) alimenta los `left` de las columnas
   sticky y el offset del redimensionado, así que ensanchar la columna sólo por CSS las rompía.
   Se agregó `CHECKBOX_PRESETS_COL_WIDTH = 80` en `tableLogic.ts` (interno) y `selectColWidth`
   en el componente. El `80px` del CSS queda crudo con un comentario que lo ata a la constante,
   igual que el 46 de hoy: **no hay gate que los ate**, es la misma deuda que ya existía.
2. **El disparador es sólo el caret.** `KapiMenuButton` ya dibuja un `ChevronDown` después de
   `label`; sumarle un ícono propio quedaba apretado y recortado. Va `label={null}` con el
   `aria-label` de `selectMatching`. El menú de acciones de fila no servía de modelo: es un
   `<button>` plano que abre `KapiContextMenu`, no un `KapiMenuButton`.
3. El subtítulo de `TableSelectionDemo` tenía **voseo** ("Tildá…"); reescrito en tuteo.

### Dos correcciones mías sobre lo entregado

1. **Bug real en modo tarjeta, verificado en el CSS.** `KapiTable.css:397-402` pone
   `position: static` en `thead th` bajo `@container kapi-table (max-width: 599px)`, y
   `:403-409` le saca el ancho con `width: auto !important`. O sea que con `mobileCards` la
   celda **deja de ser el bloque contenedor** y el disparador `position: absolute` se anclaba a
   un ancestro ajeno, encima de la celda vecina. Arreglado dentro de ese mismo `@container`:
   la celda pasa a `flex` y el disparador vuelve al flujo. Sin `!important`: anidado bajo
   `.kapi .kapi-table-shell--cards` el selector queda en (0,4,2) y le gana al de `kapi.css`
   sin depender del orden de carga de los dos archivos. Ninguna baseline lo cubría (ningún demo
   combina `mobileCards` con `selectionPresets`) y el escritor lo marcó como no verificado.
2. **El barrido de filas estaba en el camino caliente.** `presetItems` se armaba en cada render
   y hacía `selectableRows.filter(preset.match)` por condición: filas × condiciones en **cada
   clic de fila**. Partido en `presetMatches` (memoizado, no depende de `sel`) y los ítems
   armados encima, que es barato.

### Verificación observada

- `CI=true pnpm check`: **verde**. 233 archivos, 2394 tests. Corrido por mí después de mis dos
  correcciones (spot check del parent, no sólo el reporte del escritor).
- `CI=true pnpm test:visual:update` (escritor): 216 pasaron, se movieron exactamente 2 PNG,
  `light-data-tabla-seleccion.png` y `light-pantallas-tramites.png`. Medido con PIL contra
  `HEAD`: tabla-seleccion 16563 px con mediana 42, bbox (53,40,711,715); tramites 67617 px con
  mediana 26, bbox (50,216,897,740). Miles de píxeles con mediana en las decenas: cambio real,
  no flake (un flake da un puñado con delta menor a 4). **Ninguna tabla sin la feature se movió**,
  que era el criterio de aceptación.
- `CI=true pnpm test:visual` corrido de nuevo por mí tras el arreglo del modo tarjeta.

### Fuera, reportado

- Nada necesitó salir del alcance autorizado.
- Líneas autoradas: 14 archivos, +307 −11 (~318 altas+bajas) sin contar PNG, más mis dos
  correcciones. Algo arriba del estimado de 200-250 por los tests y el README; sigue bajo las
  ~400 de presupuesto, así que **un solo PR**.
