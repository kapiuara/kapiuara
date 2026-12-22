# forms-paquete

Objective: `@kapiuara/forms`, the questionnaire engine (model, pure logic, the component that walks and draws a questionnaire), separate from `@kapiuara/ui`, which keeps the generic controls.
Branch `feat/forms-0.1`, delivery `ask-on-risk` (0.1 ships as two PRs: F1 engine, F2 runner). Runner: `pnpm exec vitest run <files>` from `packages/forms` (never the full suite).

## Specs

- S1 Package. A new workspace package `packages/forms`, published as `@kapiuara/forms`, MIT, same toolchain and gates as `packages/access` (tsup, vitest, eslint, prettier, `check:package`). Entries: `.` (React runner, later) and `./logic` (no React, no `@kapiuara/ui`). `@kapiuara/ui`, `react` and `react-dom` are peers. The release workflow publishes on a `forms-vX.Y.Z` tag. The library never names an institution.
- S2 Model, from the proposal sent to the consumer session: «Nombres en inglés… questionnaire → sections → questions → options y rules», «En TS, una unión discriminada por type (cada tipo con sus campos), aunque el JSON siga siendo compatible», «Un schemaVersion para poder hacerlo evolucionar», «repetirPor queda, pero como genérico "repetir por cada elemento de una lista que da la app"».
- S3 Designed in from the start: «textos traducibles, como texto simple o un mapa por idioma», «piping: los textos aceptan una plantilla con la respuesta de una pregunta anterior», «shuffle en opciones y preguntas», «pregunta de archivo, con la subida a cargo de la app». Out: double-scale matrix, calculated fields, quotas.
- S4 Operators: «es, no_es, contiene, mayor_o_igual, menor_o_igual y respondida», in English (`is`, `is_not`, `contains`, `gte`, `lte`, `answered`).
- S5 Logic contract: «La lógica de /logic tiene que pasar los mismos casos de backend/testdata/logica, como test de contrato. Así el front de la librería y la validación en Go no divergen». The cases are carried in the package in the new schema; the consumer's backend adapts to them (its own words: «El modelo de forms manda: adapto el Go de Encuestas a tu esquema… los casos de backend/testdata/logica quedan como contrato compartido»).
- S6 Question types of 0.1: short text, long text, number, date, yes/no, single choice, multiple choice (with «Otro», min/max), scale (presets NPS, Likert 5/7, semantic differential), matrix, ranking, constant sum, file, consent, informative.
- S7 Runner (F2): «recorrido en sus dos modos» (`mode="section" | "question"`, always with «Anterior» and progress), «portada» (anonymous or not, number of questions, estimated time), «progreso por pasos o por respondidas, con la numeración recalculada por la lógica», «revisión antes de enviar» with edit, «estados terminales» (presets over `KapiEmpty`, texts by labels), consent, repeated groups, error summary with focus on the first invalid, draft through `usePersistentState`, save status. No CSS of its own beyond layout glue; keyboard; 400 px; light and dark; texts by labels.

## Tasks

- [ ] F1 S1–S6 package scaffold, model, pure logic, contract cases — delegated (context backstop)
- [ ] F2 S7 runner components — delegated after F1 (depends on its types)
- [ ] F3 integration: CI, release trigger, docs, CLAUDE.md, demo, publish 0.1.0 — inline

## Log

- L1 (2026-12-22, user): «si dale entiedo qie es lo mejor no?» (create `@kapiuara/forms` separate from ui) and «hace todo vos dale con todo» / «menos lo de t oken».
- L2: the specs quote the two analyses this session sent to the consumer session on 2026-12-22 and its answer. The consumer's Go model and shared cases (outside this repo) are read as reference only; nothing of theirs is copied verbatim into `packages/` and no institution is named.
- L3: route: F1 and F2 delegated one after the other because of the long-session context backstop; forecast well over 400 lines, so 0.1 goes as two PRs stacked to main (F1 engine publishes nothing by itself; 0.1.0 is tagged after F2).
- L4 (2026-12-22) F2 done: runner, cover, statuses and draft hook (commits `9f753664`..`359668b6` after the rebase onto ui 2.52.1). RDD refused the engine candidate by size (`lens_context_budget_exceeded`), so one independent verifier ran over the whole package in a scratch copy: S1–S6 pass (S5 by case translation and reading, Go is not installed on this machine), S7 failed on one item: `matrix`, `ranking` and `constant_sum` announced their error next to the summary. Fixed with `errorAnnounce` on the three ui controls (ui 2.52.1) and `errorAnnounce={false}` in the runner; peer range raised to `>=2.52.1`. Also fixed from its advisories: a whole number read back as «30,00» (decimals now follow what was typed), and the README states that a synchronous `onSubmit` does not block a second click. Advisories left open: Unicode lowercasing/trimming differs from Go on final sigma, dotted I, U+0085 and U+FEFF; `cleaned` of a half-filled required matrix re-evaluates to `required` instead of `incomplete`; `validateQuestionnaire` throws a `TypeError` on a `null` section and does not flag unknown `{{tokens}}`; `migrateQuestionnaire` checks only the version; the «Otro» field limits by UTF-16 units; `shuffleQuestions` also moves `info` blocks.
