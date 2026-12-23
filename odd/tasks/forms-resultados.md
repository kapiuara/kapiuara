# forms-resultados

Objective: React components in `@kapiuara/forms` that draw the results of a questionnaire. Branch `feat/forms-resultados`. Delivery: `single-pr`, release `@kapiuara/forms` 0.5.0. Test runner: `pnpm exec vitest run` inside `packages/forms`.

## Specs

The data shape below is the one the consumer session (`ucu-9f`) reported from its real API. Its field names are Spanish; the package's public types are in English and the app maps one to the other.

- S1 Screen: results of a survey, made of participation, filters and one card per question. Participation: `participacion {invitados, respondieron, porcentaje, porcentajeTexto, respuestas}`, plus `minimo`, `incluidas`, `pendientes`, `aviso`.
- S2 Filters: `filtros [{codigo, nombre, valores [{valor, nombre, disponible}]}]`, up to 3, controlled by the app (the app asks its API again). A value with `disponible: false` is shown disabled. There is no cross between two questions.
- S3 Sections: `secciones [{codigo, titulo, repetida, total/corte {respuestas, noCorresponde}, preguntas}]`, in the order received.
- S4 Each question always carries `total` and `corte` side by side (`corte` is null without a filter). With a filter, both are drawn so they can be compared.
- S5 By type: yes/no, single and multiple → `opciones [{codigo, texto, cantidad, porcentaje, porcentajeTexto}]`; scale → `promedio`, `promedioTexto`, `distribucion`; number → the same plus `minimo`, `maximo`; date → `distribucion`; matrix → `filas [{codigo, texto, respuestas, opciones, promedio?, promedioTexto?}]`; ranking → `orden [{codigo, texto, promedio, promedioTexto, primera}]`; text and «Otro» → `textos` (up to 500) + `textosTotal`.
- S6 «Not enough answers» is a first-class state per question AND per cut: without detail there is a `motivo` (`minimo | sin_respuestas | no_aplica`) and a `mensaje`. The message is shown as received. A cut below the minimum never hides the total, and nothing drawn reveals a hidden figure.
- S7 Formatted texts (`porcentajeTexto`, `promedioTexto`) come from the API and are shown without recalculating them, in the chart, the tooltip and the table.
- S8 `soloVersionesAnteriores`: a question that only exists in previous versions of the survey is marked as such.
- S9 Package rules: composed only with `@kapiuara/ui` (no CSS in this package; a gap in ui is reported, not patched), labels through the package's label mechanism in neutral Spanish, JSDoc in Spanish on every public prop, no institution named, accessible (axe clean, each chart named by its question).

Out of scope for this feature: the answers one by one, the CSV/XLSX download (the app passes its own actions), and the builder.

## Tasks

- [x] Q1 S1–S9: types, pure logic, `KapiQuestionnaireResults` and `KapiQuestionResult`, tests, demo screen — delegated (context backstop)
- [x] Q2 README, CHANGELOG, version, verification, PR and release 0.5.0 — inline. Publishing needs a valid `NPM_TOKEN` in the repo.

## Log

- L1 (2026-12-22, user): «dale ahce todo metele vos todo pero deicel a la otra seion y qeu de feedback y publica y reivsa todo lo necesario vos hace lo de kapiuara». 2026-12-23: «metele».
- L2: forms 0.4.0 and ui 2.54.0 are tagged but not on npm (expired npm token). This feature builds on the workspace, so it does not wait for that.
- L4: Q1 result. 30 tests RED against empty stubs, then GREEN; the logic tests came after the code. Matrix is a stacked bar per row (table past 8 columns or multiple choice), ranking is a table. To confirm with the consumer: `distribucion` items have the shape of `opciones`, `textos` are strings, `primera` is a count, `invitados` is always a number. ui gaps: `KapiBarChart` has no fixed axis maximum nor ordinal ramp, `KapiHeatmap` no `formatValue`, the clear button of `KapiFilterBar` goes away with the focus.
- L5 (2026-12-23, consumer session `ucu-3d`, read in its code): the four assumptions hold, with these corrections, all taken: number and date bring one item per distinct value (dozens), and the cut only the values it has; `primera` and `cantidad` count answers, not people; an open survey sends `invitados: 0`; a section's `total` can be null and its `corte: null` is ambiguous (now `"hidden"` vs `null`); each question brings `respuestas` per side; `motivo`/`mensaje` is one per question (the same message on both sides is written once). For its cut summary, date range and filter cap it asked for slots and `disabled` per filter: `cutSummary`, `filterFields`, `disabled`.
- L3 (assumption): the filters and data are controlled by the app; the components never fetch.
- L6 (2026-12-23): PR 256 merged; ui 2.54.0, forms 0.4.0 and 0.5.0 published and served by npm (the previous npm token had expired). Consumer notified.
