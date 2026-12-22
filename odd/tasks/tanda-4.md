# tanda-4

Objective: close the gaps the questionnaire runner found in `@kapiuara/ui`, the open advisories of `@kapiuara/forms` 0.1.0, and the small CSS clean-ups. Branch `feat/tanda-4`. Delivery: `single-pr` per package release (ui 2.53.0, then forms 0.1.1). Test runner: `pnpm exec vitest run <files>` inside the package (focused only, never the whole suite of `packages/ui`).

## Specs

- S1 `KapiNumberInput`: a way to keep the decimals as typed instead of a fixed count (today `decimals` defaults to 2, shows «30,00» and rounds 3.14159), and a way to NOT clamp `min`/`max` silently on blur. Defaults unchanged.
- S2 `KapiMatrix`, `KapiRankList`, `KapiConstantSum`: `helpPosition` (`"below"` default, `"above"`), like the field-based controls.
- S3 `KapiScale`: an NPS 0–10 scale at 390 px stacks into eleven full-height buttons, about 560 px tall. Offer a layout that stays compact on a narrow container. Defaults unchanged unless the current narrow layout is plainly broken.
- S4 `KapiFileUpload`: controlled file list (`files` / `onFilesChange` or equivalent following the repo's controlled-state convention), per-file status (uploading, done, error with message) and `aria-required`; files restored from a draft can be shown; a failed upload does not stay as if it were fine. Uncontrolled use unchanged.
- S5 forms logic, advisories of `odd/tasks/forms-paquete.md` L4: (a) text comparison and trimming match Go (`unicode.ToLower` per code point, `strings.TrimSpace` = `unicode.IsSpace`: U+0009–U+000D, U+0020, U+0085, U+00A0, U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000; NOT U+FEFF); (b) a half-filled required matrix: `cleaned` drops it and re-evaluating gives `required`, exactly like the Go reference (rewritten after L4: the first wording asked for the same code, which contradicts the contract); pinned by cases and documented; (c) `validateQuestionnaire` returns problems instead of throwing on a `null` section or question, flags unknown `{{tokens}}` and `{{element.label}}` outside a repeated section, and `shuffleSections: true`; (d) `migrateQuestionnaire` rejects a document that is not a questionnaire shape (no `sections` array); (e) the «Otro» limit counts code points like the evaluator; (f) `shuffleQuestions` keeps `info` blocks in place. Existing 144 contract cases keep passing unchanged; new cases are added for (a) and (b).
- S6 forms runner adopts S1, S2, S4 once ui 2.53.0 is out (peer range raised), dropping its local workarounds.
- S7 ui small clean-ups: dead rules `.kapi-countdown` gap and `.kapi-menubtn__menu` max-height; `scripts/cssEspecificidad.test.mjs` reads every sheet, not only `kapi.css`; `tableGutter.test.ts` and `KapiTable.subrowStripes.test.tsx` assert something real; `ctxSlot.css` moves to `layout/`; RDD advisories of 2.52.1 (assert the filter zone itself is absent; a phone baseline for the matrix list mode); summaries of line/pie/scatter under `view="both"` do not mention switching to the table.
- S8 forms runner, asked by the consumer session after adopting `./logic` 0.1.0: (1) controlled step: «algo como `step` + `onStepChange` (y un paso inicial)»; «Un paso pedido más allá del primero incompleto tiene que recortarse a ese»; (2) external errors: «algo como `errors` con { sectionId, elementId, questionId, message }. Si la API responde 422, hay que ir al paso del primero, mostrar cada mensaje en su campo y en el resumen con foco, y quitarlo cuando la persona cambia esa respuesta»; (3) «que `onSubmit` pueda rechazar con un mensaje propio, o una prop `submitError: ReactNode`»; (4) the README still says «0.1.0, sin publicar todavía».

## Tasks

- [x] T1 S1–S3 — delegated (parallel writers, disjoint surfaces)
- [x] T2 S4 — delegated (parallel)
- [x] T3 S5 — delegated (parallel)
- [x] T4 integration and release ui 2.53.0 — inline (S7: only the filter zone assertion; the CSS clean-ups stay open)
- [x] T5 S6 + S8, release forms 0.2.0 — delegated after T3 (same files; context backstop)

## Log

- L1 (2026-12-22, user): «dlae hace todo lo que vos pedas hacer metele».
- L2: forms 0.2 (results) and 0.3 (builder) are separate features, not in this batch.
- L3 (2026-12-22, consumer session): its Go evaluator passes the 93 translated cases; it asks for S8 before replacing its screens. New props make the forms release a minor (0.2.0); the results feature moves to 0.3.
- L4 (2026-12-22): T1–T3 done and released as ui 2.53.0 (PR 250, commits `598b5c86`, `0d582938`, `290156e3`). S5(b): the Go reference also returns `obligatoria` on re-evaluation, so the behavior stays and the spec was rewritten. S7 only partly done (filter zone assertion); the CSS clean-ups stay open and move to a later batch. RDD: the ui candidate was refused by size; the forms 0.2.0 candidate (28 files) was reviewed and approved with five warnings.
- L5 (2026-12-22): independent verifier on forms 0.2.0 at `26f67064`: one blocker (dismissed API errors resurface while a resubmit is in flight) plus advisories; one correction batch delegated covering the blocker, the five review warnings and the realistic advisories (late draft with a URL step, buttons moving more than one step, `submitError=""`, two alerts, files over `maxFiles`, null error entries, README scope of the template check and the CHANGELOG link).
- L6 (2026-12-22): correction batch `7f239af0`; verifier recheck: blocker fixed (nothing moves while a resubmit is in flight; an identical second 422 still shows), advisories fixed or documented, 0.1.0 runner tests 23/23, package suite 621. Known limit, documented in the README: an app that never empties `errors` sees the old ones again after a successful submit if the runner stays mounted.
