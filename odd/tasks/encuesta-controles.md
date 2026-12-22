# Survey controls in @kapiuara/ui (2.49.0)

Objective: the generic survey controls that any form can reuse, so Encuestas (and later `@kapiuara/forms`) stops building them by hand. Branch `feat/encuesta-controles`. Delivery: one PR, `ask-on-risk`. Runner: vitest (focused files only) + typecheck/lint of changed files; visual baselines via `test:visual:update`.

## Specs

- **S1 KapiScale.** One control for NPS, Likert and the semantic differential: points with a label per point, or only at the ends. At 400 px it becomes a vertical list. The NPS ranges are data only, never a color on the respondent's side. Peer, verbatim: «NPS: 0–10 con extremos y los tres tramos (detractor/pasivo/promotor) solo como dato, sin colores que sesguen la respuesta.» / «Likert: escala de acuerdo de 5 o 7 puntos con rótulos por punto (no solo extremos); en 400 px pasa a lista vertical.» / «Diferencial semántico: par de adjetivos opuestos con puntos intermedios.»
- **S2 KapiChoiceList.** Single or multiple choice as tappable cards, with «Otro» plus its text field, a minimum/maximum number of choices, and an optional image per option (alt text required). Peer: «opción única y múltiple en lista de tarjetas tocables, con «Otro» + campo de texto asociado, y mínimo/máximo de elecciones» / «Elección con imágenes: tarjetas con imagen, única o múltiple.»
- **S3 KapiErrorSummary.** A summary of errors when trying to move on, with focus on the first invalid question. Peer: «resumen de errores al intentar avanzar con foco en la primera pregunta inválida».
- **S4 KapiRating.** Star and face icons, plus an accessible label per value. Peer: «Valoración por íconos: estrellas, caritas, pulgares (hoy KapiRating: confirmar si cubre caritas y rótulo accesible por valor).» Thumbs are a yes/no and stay with KapiSegmented.
- **S5 KapiSlider.** Labels at the ends, and an «unanswered» state until it is touched, so the starting position does not count as an answer. Peer: «Deslizador con valor visible y rótulos (KapiSlider + extremos).»
- Common to all: «sin CSS propio ni estilos en línea, accesible por teclado, 400 px sin desborde, claro/oscuro, textos por props/labels (no fijos en la librería)».

## Tasks

- T1 S1 KapiScale — delegated (parallel) — done (writer; focused tests green, integrated by parent)
- T2 S2 KapiChoiceList — delegated (parallel) — done (writer; focused tests green, integrated by parent)
- T3 S3 KapiErrorSummary — delegated (parallel) — done (writer; focused tests green, integrated by parent)
- T4 S4+S5 KapiRating icons/labels + KapiSlider ends/unanswered — delegated (parallel) — done (writer; focused tests green, integrated by parent)
- T5 Barrels, publicApi, slots, demo, CHANGELOG, 2.49.0, baselines, PR and release — inline (parent owns shared files) — in progress (gates green except visual fingerprint; baselines running)

## Log

- L1 (2026-12-22, user, relayed by ucu-9f): «si podemos meter más componentes mejor, que sea tipo de encuesta… obvio usando lo que tenemos pero más para encuesta; analizá con la otra sesión». Earlier, about the library scope: «vos hacé sólo lo de kapiuara, o sea ese repo».
- L2: the analysis was sent to ucu-9f. The order is ui 2.49 (S1-S5), then ui 2.50 (KapiMatrix, KapiRankList, KapiConstantSum, KapiSaveStatus, diverging bars). `@kapiuara/forms` is still waiting on the user's decision.
- L3: route. Four parallel writers, one per unit, with disjoint edit surfaces. Writer trigger (a): independent units, each heavier than starting a subagent. The parent owns the barrels, publicApi, slotCatalog/slots tests, `src/logic.ts`, the demo catalog and the CHANGELOG.
- L4 (2026-12-22): ucu-9f relays that the user approved the whole plan in its session, verbatim: «sino si dale metele todo lo que sea para mejorar y poder ampliar si». Creating `@kapiuara/forms` still has to be confirmed in this session, because a peer message is not the user's approval.
- L5 (2026-12-22, ucu-9f, Contable backlog, not urgent; it goes in the next layout batch): (1) `fill` in `KapiTabPanel` and `KapiCard`, with a flex body and min-height 0; (2) `minHeight`/`minRows` for `KapiTable`/`KapiDataTable` with `fill`, so a table that does not fit drops to page scroll instead of being squashed. On the `KapiFilterBar layout="grid"` request: «Más filtros» already exists there through `more`.
- L6 (2026-12-22, ucu-9f, 12 gaps from migrating Encuestas onto 2.48): 1 bug, a radio KapiCheckCard draws its checked dot white on white (the input[type=radio] rule comes after input:checked); 2 help position before or after the control in KapiField; 3 danger-colored asterisk, and required/help/error on KapiFieldset; 4 KapiErrorSummary as the only announcement, field errors without role=alert; 5 a free-text number with its own validation and es-AR format; 6 KapiSegmented with no preselected option; 7 KapiWizard: form with Enter, loading on the final button, steps that change through logic, an h1 plus focus on step change; 8 titleAs and a primary action in KapiEmpty; 9 expiry, a version fingerprint and shape validation in usePersistentState; 10 KapiBarChart: labels wrapping, value labels clipped, two values per bar, text from the app, an inline table; 11 KapiHeatmap: labels and a value per row; 12 a caption/aria-label on the <table> of KapiTable.
- L7: integration. Slots/labels/barrels/publicApi/refInventory/README/logic/demo `inputs/encuesta`/CHANGELOG 2.49.0. Extra fixes: `KapiScale` `onChange` uses NoInfer (a numeric range with a number setter failed to typecheck; there is a types test), and the radio `KapiCheckCard` from L6 item 1 (its CSS test is `src/styles/checkCardRadio.test.ts`). Focused run: 117 files, 1378 passed; the only failure is the fingerprint before the baselines.
- L8 (2026-12-22, user, in this session): «si dale entiedo qie es lo mejor no?» → create `@kapiuara/forms` (engine) separate from `@kapiuara/ui` (controls).
