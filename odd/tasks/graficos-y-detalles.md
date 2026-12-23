# graficos-y-detalles

Objective: close the `@kapiuara/ui` gaps found while drawing survey results, and use them in `@kapiuara/forms`. Branch `feat/graficos-y-detalles`. Delivery: `single-pr`, release ui 2.55.0 then forms 0.6.0. Test runner: `pnpm exec vitest run <files>` in `packages/ui` (focused only), `pnpm exec vitest run` in `packages/forms`.

## Specs

Everything is additive: without the new props every component draws exactly as in 2.54.0, except S5 and S6, which are fixes.

- S1 `KapiBarChart`: the app can fix the end of the value axis (a percentage always ends at 100), so rounded rows that add up to 100,1 do not stretch it to 150 and two charts can share a scale. A value past it is never drawn outside the plot. Works vertical, horizontal, stacked and diverging.
- S2 `KapiBarChart`: an ordinal color ramp for series that are the steps of a scale («Muy en desacuerdo» … «Muy de acuerdo»), instead of unrelated categorical colors. From 2 to 8 steps, light and dark theme, adjacent steps distinguishable, value labels and legend still AA, derived from existing tokens. The default palette does not change.
- S3 `KapiHeatmap`: a way to write a cell's value as received (`formatValue`, same idea as in `KapiBarChart`), in the cell, the tooltip and any accessible text.
- S4 `KapiProgress`: a text for assistive technology (`aria-valuetext`), so a received «14,8 %» is not announced rounded.
- S5 `KapiScatterChart` announces itself as «Gráfico de líneas»; it must say what it is. Label in the existing chart labels mechanism.
- S6 `KapiFilterBar`: its clear button disappears on use and the focus is lost to `body`. The focus must stay in the bar.
- S7 forms: the results use S1, S2 (matrix of a scale) and S4 instead of their workarounds; the optional dropdown question shows one way to clear, not two (today the field's X and «Borrar mi respuesta»).
- S8 `KapiBarChart`, horizontal: «360: la etiqueta de la barra queda mitad adentro y mitad afuera («62,5 % (25)», «45,0 % (18)») y cuesta leerla. Mejor toda adentro o toda afuera.» A value label never straddles the end of its bar. This changes the default look on purpose.
- S9 `KapiBarChart`, horizontal: «360: en escalas y números, la columna de los rótulos ocupa casi la mitad del ancho para mostrar «0» a «10». Que se ajuste al texto más largo.» An option that fits the category column to its longest label, up to today's width; today's `labelWidth` keeps working.
- S10 forms, matrix result: «360: la matriz se desplaza de costado y se ve una sola columna y media, porque la primera junta fila, lado, promedio y respuestas. Con filtro son seis filas para tres aspectos. Quizá la fila una vez y, debajo, Total y el corte.»
- S11 forms: ««Total · 40 respuestas / Central · 12 respuestas» se repite en dos renglones en la sección y en cada pregunta. Iría en uno solo, y en la pregunta podría omitirse si es igual al de su sección.»
- S12 forms: «1280: con cinco filtros, «Exportar» baja solo a un segundo renglón casi vacío. ¿Las acciones podrían ir fuera de la barra cuando no entran?»
- S13 forms: «Orden con dos filtros elegidos: los encabezados («VECES EN PRIMER LUGAR · CENTRAL, MAÑANA») se hacen tan largos que parten el nombre de la opción.»

## Tasks

- [x] G1 S1–S6, S8, S9 in ui, tests and demo — delegated (context backstop)
- [x] G2 S7, S10–S13 in forms — inline
- [x] G3 README, CHANGELOG, versions, baselines, PR, releases — inline — PR 257, `ui-v2.55.0` and `forms-v0.6.0` on npm

## Log

- L1 (2026-12-23, user): «dale hace todo en la libira lo que sea las mejroas lascosas metele a ver». The specs come from the gaps logged in `forms-resultados.md` (L4) and the open notes of 2.53.1.
- L2: the questionnaire builder is a separate feature; its real requirements were asked to the consumer session first.
- L3 (2026-12-23, `ucu-3d`, after trying forms 0.5.0 with example data of the ten types, 1280 light and dark, 360): everything works, seven visual details, added as S8–S13 (its first one, the 75 % axis, is S1). Reopens nothing.
- L4 (2026-12-23): G1 by a delegated writer (RED 39 failed, then green; 40 default renders compared with HEAD, 32 identical and 8 intended). G2 inline, test-first, screenshots at 1280 and 360. While reviewing the baselines the parent found an old defect, fixed here: vertical stacks sat at the right edge of their category; `chartGeometry.spec.ts` now measures it, and measures a diverging stack from its first segment. Visual run: 551 passed.
- L5: the results screen uses `aria-valuetext` nowhere: its bar is decorative and the received text is beside it. S7 is covered by S1 and S2.
- L6: review approved (one warning: the focus fix needs React 19, which is the peer range of ui). An independent verifier found two blockers, both fixed here: a long value collapsed the bars in a narrow card (the value column is now a third of the plot at most and the text wraps; measured in `chartGeometry.spec.ts` at 240, 320 and 700 px) and the matrix table lost the width of its first column. Also fixed: a tiny last option of a row over 100, room reserved for a value that draws nothing, the middle one of three axis labels. Visual run: 552 passed.
- L7 (open): in a scale matrix with a «No sabe» column, that column takes the last step of the ramp: the data does not say which column is outside the scale. An axis name is centered on the plot plus the value column.
