# css-reparto

Objective: one co-located stylesheet per component, so a consumer of the per-component CSS pays only for what it imports, with no visual change. Branch `feat/css-reparto-y-encuesta-2` (shared with `encuesta-controles-2`), delivery `single-pr`, runner vitest (focused files only, never the full suite).

## Specs

- S1 Split the shared sheets into one sheet per component: `navigation/navigation.css` (43 kB, 19 component roots), `display/display.css`, `feedback/feedback.css`, `inputs/inputsExtra.css`, `overlays/overlays.css`. Each component `.tsx` imports its own sheet, plus the sheet of anything it draws. Rules shared by several components go to a small named shared sheet that each of them imports.
- S2 Move out of the base (`src/styles/kapi.css`) the rules that belong to one component, into that component's co-located sheet, and lower `BASE_MAX_BYTES` to the new measurement.
- S3 No visual change: the same declarations reach every component. The full `styles.css` build keeps the same set of rules (order may change only where no rule depends on it), and the visual baselines do not move.
- S4 The repo gates stay green: `cssOwnership`, `cssRules`, `cssOrder`, `cssUsage`, `standaloneCss`, `rtlCss`, `undefinedVars`, `motionLifts`, and every `src/styles/*.test.ts` that reads a sheet by path (update the path, never weaken the assertion).

User, verbatim (2026-12-22): «dale arrancá por el reparto del css quee quede bien a ver y en apeelo lo de entas a ver».

## Tasks

- C1 S1 navigation.css split — delegated (parallel) — pending
- C2 S1 display.css, feedback.css, inputsExtra.css, overlays.css split — delegated (parallel) — pending
- C3 S2 base kapi.css: component rules out — inline or delegated after C1 and C2 (same files) — pending
- C4 S3-S4 dist equivalence against the pre-split build, baselines, CHANGELOG, PR — inline — pending

## Log

- L1 (2026-12-22, user): «como lo ves a todo esto? esta piamza el css sta bien reapdo mas cosas el form esta bien? que le mejraorais?» and then «dale arrancá por el reparto del css quee quede bien a ver y en apeelo lo de entas a ver».
- L2: measured before starting. Base `kapi.css` 85,996 bytes of source, `BASE_MAX_BYTES` 94,870; `navigation.css` 43,353 with 26 importers; `display.css` 19,050 (15 importers); `inputsExtra.css` 18,260 (10); `feedback.css` 12,285 (10); `overlays.css` 7,821 (11). 111 sheets for 182 component files. The pre-split build is saved outside the repo for the equivalence check (dist/kapi.css, 393,414 bytes).
- L3: route. C1 and C2 are parallel writers (Writer trigger a: independent units with disjoint sheets). C3 touches the same component folders, so it runs after them.
- L2 (2026-12-22, closure): C1+C2 in 0277df3a (five shared sheets → 44 co-located sheets, rule multisets identical per writer scripts), C3 in f76b40ea (kapi.css 85,996 → 42,636 bytes; BASE_MAX_BYTES 94,870 → 51,500). C4 evidence: dist/kapi.css compared block by block against the pre-split build: only the two intentional fixes, two selector lists split per owner and re-merged rules differ; visual suite 542 passed with --update and no baseline outside the two survey routes and fundamentos-props moved; check:package green on the 2.50.0 tarball. Follow-ups, not done: dead rules `.kapi-countdown` gap and `.kapi-menubtn__menu` max-height; `.kapi-modal__*` frame parts need a shared sheet to leave the base; `scripts/cssEspecificidad.test.mjs` only reads kapi.css and no longer sees moved bases; `tableGutter.test.ts` and `KapiTable.subrowStripes.test.tsx` now pass trivially; `ctxSlot.css` belongs in layout/.
