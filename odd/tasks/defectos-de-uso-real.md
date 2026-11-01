# Defectos que destapó usar la librería de verdad

Objetivo: arreglar los tres defectos de `@kapiuara/ui` que salieron al construir pantallas reales en
`ucugestion-v3`. Rama: `fix/defectos-de-uso-real`, sobre `main`.
Entrega: `stacked-to-main`. Runner: `pnpm check` y `pnpm --filter @kapiuara/ui test:visual`.

## Specs

S1. Colisión de `.kapi-filterchip`: la clase tiene DOS dueños.
`styles/kapi.css:1184` la declara como control de filtro (fondo de card, borde de 1.5px,
`--kapi-radius-ctl-sm`, peso 700) y la usan `KapiDropdown` (su disparador),
`KapiTable` (los botones de su barra) y `demo/views/screens/PersonasListView.tsx:228` (su
buscador). `components/navigation/KapiFilterChips.css:8` la REDECLARA entera como píldora
(transparente, 1px, `--kapi-radius-pill`, peso 600) y le gana por orden del bundle.
Medido en el dist publicado de 0.10.0: pos 29094 `background: var(--kapi-card)` / `1.5px`, pos
178986 `background: 0 0` / `1px`.
Alcance: renombrar la PÍLDORA, no la base — el componente ya tiene su espacio de nombres
`kapi-filterchips`, y la base la usan tres lugares contra uno. Clases afectadas:
`kapi-filterchip`, `--sm`, `--primary`, `--danger`, `--warning`, `--success`, `__count`.
Criterio: los tres consumidores de la base recuperan su aspecto; ninguna clase `kapi-*` queda
declarada con propiedades de base en dos archivos distintos; una guarda lo impide a futuro.

S2. `KapiDropdown` acepta `label` y dibuja el rótulo DENTRO de su chip
(`KapiDropdown.tsx:123`: `{label && <span className="kapi-dropdown__label">{label}:</span>}`).
`KapiDatePicker` y `KapiDateRangePicker` no tienen `label` ni `icon`.
Consecuencia medida: una fila de filtros que mezcle los tres no puede quedar alineada sin que el
consumidor se reimplemente el chip a mano, que es lo que hubo que hacer en
`ucugestion-v3/src/views/reportes/partes.tsx`.
Criterio: los dos pickers aceptan `label` e `icon` y los dibujan como `KapiDropdown`; una fila con
dropdown y picker queda a la misma altura y línea base, afirmado por el gate visual.

S3. `KapiDateRangePicker` no puede expresar una punta abierta. Su propio contrato dice: «Sólo
emite rangos completos o vacío: si se cierra con sólo el inicio elegido, vuelve al último rango.»
Se impone en tres lugares: `KapiDateRangePicker.tsx:172` (`pickDay` sólo confirma con
`isCompleteRange`), `dateRangeLogic.ts:69` (`parseRangeText` exige exactamente dos partes
parseables) y el restaurado al cerrar.
Alcance: una punta abierta es OPT-IN, para no cambiarle el comportamiento a quien ya lo usa.
Criterio: con la opción encendida se pueden emitir los cuatro estados (sólo desde, sólo hasta,
ambas, ninguna), por calendario y por teclado; con la opción apagada el comportamiento de hoy no
cambia, afirmado por los tests que ya existen.

## Lo que NO entra

- Abrir las puntas del lado de la API (`ucugestionapi`): es otro repo y otra decisión. El usuario
  lo dejó fuera del foco explícitamente.
- Los dos defectos que eran NUESTROS y ya se arreglaron en `ucugestion-v3`: el vacío que no crecía
  y dejaba subir el pie de paginación, y la prop `card` en una tabla que ya estaba dentro de un
  `PanelCard`.

## Tasks

| ID  | Specs | Ruta     | Estado    | Evidencia |
| --- | ----- | -------- | --------- | --------- |
| T1  | S1    | delegada | pendiente |           |
| T2  | S2    | delegada | pendiente |           |
| T3  | S3    | delegada | pendiente |           |

## Log

L1 — Pedido del usuario, verbatim (2026-11-01):
«cuadn obo hy reusltoado la paigaico ny deams fiajte que deja de estar abajo y queda arriba adema
fiajte lso ifltos qeuida raro ahi dodne estam como eque el de peridoo no coicnde con los otors no
te parece?»
«adeas l ode perido en si n ose si la libeiria sorpotaepro al idea es fialtra por fecha desde
soalemntne o fecha ahsta solemten o fehcas desde y a hasta ambas y aca parece que solo peudo dese
y ahsta»
«aca tien como doblre card o al emnso doble sombra eso se peude configriar o sacar? xq qeuda asi? y
el de arriba no esta iugal solo apso con ese de Títulos de Plan 2024»

L2 — Decisión de alcance, verbatim (2026-11-01): «la idea era probar la libreira si esto es erro de
lbireri si dale hacelo lo de la api y tal es u ncambio epr estmoqasprobnado libreira ahroa».
O sea: lo que sea defecto de librería se arregla en la librería; la API queda fuera del foco.

L3 — De las cuatro cosas que el usuario marcó, DOS eran nuestras y se arreglaron en la app, no acá.
Vale anotarlo para no buscar en la librería un defecto que no tiene: el pie de paginación subía
porque nuestro CSS le daba `flex: 1` al vacío mirando NUESTRA clase `scr__empty`, que sólo lleva el
vacío por omisión; las pantallas que pasan su propio `KapiEmpty` quedaban sin crecer. Y la doble
sombra era la prop `card` de `KapiTable` —documentada: «envuelve la tabla (y su paginación) en una
card»— sobre una tabla que ya vivía dentro de un `PanelCard`. Era la única tabla del proyecto que
la pasaba, lo que explica que el usuario viera el defecto en un solo bloque.

L4 — S1 es el más grave de los tres porque rompe la demo de la propia librería: el buscador de
`PersonasListView` espera el aspecto de control y hoy se dibuja como píldora transparente. Trece
versiones publicadas con eso.

L5 — Sobre el riesgo de S1: renombrar la píldora es un cambio ROMPEDOR para quien estilara
`.kapi-filterchip` esperando la píldora, porque esa regla ya está publicada en 0.10.0. Se acepta
porque 0.11.0 todavía no salió y porque la alternativa —renombrar la base— rompe a tres
consumidores en vez de uno.
