Objetivo: cerrar en `@kapiuara/ui` los faltantes 7 a 11 que encontró la migración de un front contable a la librería sin CSS propio.
Rama: `feat/faltantes-contable-2` (desde `main` con la 2.46.0). Entrega: un PR, versión 2.47.0. Runner: vitest focalizado (`pnpm exec vitest run <archivos>`), nunca la suite completa.

## Specs

- S1 (faltante 7, textual): «KapiDatePicker no tiene min/max: el rango de fechas permitido hay que validarlo en el formulario (AsientoForm).» `KapiDatePicker` (y `KapiDateRangePicker`, `KapiCalendar`, que comparten la grilla) aceptan `min` y `max`: los días fuera de rango no se pueden elegir (ni con el mouse ni con el teclado) y una fecha tipeada fuera de rango no se acepta como válida.
- S2 (faltante 8, textual): «No hay gráfico de torta ni una muestra de color de serie fuera de los gráficos (para leyendas propias). Contable mantiene un SVG propio (Torta.tsx) usando --kapi-series-1..8.» Un `KapiPieChart` (torta y anillo) con los colores `--kapi-series-N`, tabla accesible como el resto de los gráficos, y una muestra de color de serie suelta para leyendas propias.
- S3 (faltante 9, textual): «KapiTable / KapiDataTable no tienen tono por fila (fila resaltada, de advertencia, de total): hoy se pinta con variables CSS desde la app.» Las dos tablas aceptan un tono por fila calculado desde la fila.
- S4 (faltante 10, textual): «No hay sangría por nivel jerárquico dentro de una celda (plan de cuentas y estados contables en árbol).» Una columna puede sangrar su contenido según el nivel de la fila.
- S5 (faltante 11, textual): «KapiBadge no parte en dos líneas en pantallas angostas.» `KapiBadge` puede partir su texto en líneas.

## Tasks

- T1 · S1 · delegated (parallel writer, disjoint surface: inputs/calendar) · done 202a77ee
- T2 · S2 · delegated (parallel writer, disjoint surface: new chart + barrels) · done e5b10077
- T3 · S3, S4 · inline · done 26f5744b
- T4 · S5 · inline · done 26f5744b
- T5 · all · inline: CHANGELOG, versión, capturas, PR, release · done c9f93eb7 + capturas; revisión nativa aprobada (legibilidad y confiabilidad)

## Log

- L1 (2026-12-20, pedido del usuario): «dale lo que puedaws mejraor o asutar fiajte bien asi queda todo dentor del al ibrai» y luego «ahce todo vos pubvlcia neuvavieons npm pr todo ahce vbos». Los faltantes 7-11 los relayó otra sesión que migra el front contable.
- L2: Route: T1 y T2 son unidades independientes con superficies disjuntas y más pesadas que arrancar un subagente → writers en paralelo en el mismo árbol; el padre es dueño de git, del CHANGELOG y de las capturas.
