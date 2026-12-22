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
