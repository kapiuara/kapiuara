# encuesta-controles-2

Objective: the second batch of questionnaire controls for `@kapiuara/ui` 2.50.0. Branch `feat/css-reparto-y-encuesta-2` (shared with `css-reparto`), delivery `single-pr`, runner vitest (focused files only, never the full suite).

Common to all: no CSS of the consumer and no inline styles, keyboard accessible, no horizontal overflow at 400 px, light and dark, every text through props or labels. One co-located sheet per component.

## Specs

- S1 `KapiMatrix`: a grid question. Rows are statements, columns are the answer options; one answer per row (radios) or several (`multiple`, checkboxes). It is a real table with row and column headers at wide width; at narrow width (container query) each row becomes its own group with the options listed under the statement. Value is a record by row id. A row can be marked invalid (unanswered required rows).
- S2 `KapiRankList`: order options by preference. Drag and drop plus keyboard (move up/down with buttons and with the arrow keys), each item announces its position. `max` gives a top-N: only the first N count and the rest stay under an «unranked» divider. Value is the ordered array of ids.
- S3 `KapiConstantSum`: distribute a total (for example 100 points) among options. One number input per option, the running total and the remainder are shown and announced, and the group is invalid while the sum differs from `total`. A pure helper returns the typed reason.
- S4 `KapiSaveStatus`: the autosave indicator of a draft: `idle`, `saving`, `saved` (with the relative time), `error` (with a retry action) and `offline`. Polite live region, never steals focus.
- S5 `KapiBarChart diverging`: stacked horizontal bars centered on a neutral midpoint (Likert results): negative categories grow to the start, positive to the end. The accessible table view stays.

These five come from the analysis sent to the UCU session on 2026-12-22 (plan «ui 2.50»); the prop names are the writers' proposal within the library conventions (assumption).

## Tasks

- E1 S1 KapiMatrix — delegated (parallel) — pending
- E2 S2+S3 KapiRankList and KapiConstantSum — delegated (parallel) — pending
- E3 S4+S5 KapiSaveStatus and diverging bars — delegated (parallel) — pending
- E4 barrels, publicApi, slots, refInventory, README, logic entry, demo, CHANGELOG, 2.50.0, baselines, PR and release — inline (parent owns shared files) — pending

## Log

- L1 (2026-12-22, user): «dale arrancá por el reparto del css quee quede bien a ver y en apeelo lo de entas a ver». The plan itself was approved earlier: «sino si dale metele todo lo que sea para mejorar y poder ampliar si» (relayed) and «si dale entiedo qie es lo mejor no?» (this session).
- L2: route. Three parallel writers with disjoint new files; the parent owns the shared files.
- L3 (2026-12-22, ucu-9f review answers; verified in code): two 2.49 defects fixed in commit «fix(ui): enlaces legibles…»: the error summary links used `--kapi-danger-fg` (white on the soft danger background), and the 0–10 scale overflowed under 304 px of usable width. The demo now starts with errors on screen and `inputs/encuesta` is in the mobile gate. Still open from the same message, for the forms batch: `KapiField` error without `role="alert"` when a summary announces; `KapiScale` without point labels as a vertical list option; `KapiChoiceList`: visible label and `maxLength` for «Otro», `max` without the automatic hint/blocking, help between title and options; `KapiPageHeader` default variant padding inside an inset frame; a money input (decimal comma or point, thousands on blur, select on focus); remote select with a saved value outside the first page; unsaved-changes guard on modal close; repeatable rows with totals.
- L4 (2026-12-22, closure): E1–E3 written by three parallel writers, E4 integrated inline (barrels, catalog, slots tests, publicApi, refInventory, logic entry, README, CHANGELOG, demo route inputs/encuesta-grillas, mobile gate). Seen in Chromium wide, narrow and dark. Two contrast defects found by eye and fixed (`-fg` tokens as text in KapiRankList and KapiConstantSum), pinned by src/styles/surveyControls.test.ts. Checks: focused vitest 807 + 685 passed, tsc clean, eslint/prettier clean, visual 542 passed, check:package green. Pre-existing, not fixed: the last tick label of a horizontal bar chart overflows its box by half its width.
