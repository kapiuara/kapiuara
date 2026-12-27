# Responsive by default (ui 2.67.0)

Objective: every component is comfortable on a phone without per-app configuration. Branch `feat/celular-267`.
Delivery: one PR for ui 2.67.0, split if it grows past review size. Tests: focused vitest plus Chromium specs in `packages/ui/visual`; never the full suite.

## Specs

- S1 Fields use at least 16px text on touch screens, so iOS does not zoom on focus. Reported: `kapisel__input` 12.5/13px, `kapi-searchchip__input` 12.5px, `kapi-input` 13px.
- S2 Sticky `KapiPageHeader` inside `KapiStack fill` in the content of `KapiFrame`, at 390px: "queda una franja con el texto cortado encima del contenido". Props: `sticky scrollRoot back chip actions breadcrumbs`.
- S3 `KapiSplit stickySide` inside `KapiFrame inset`: both columns keep the same space at the top while scrolling (measured: side at 81, main at 64). Check the bottom edge and the other sticky elements in the frame.
- S4 `KapiDescriptionList columns={2}` stacks on a narrow container, like `KapiGrid` (576px).
- S5 `KapiGrid min`: an option so that the last row does not leave one card alone ("queda una sola abajo y el resto vacío").
- S6 `KapiFieldset` with `legend` after another row of fields needs space above.
- S7 Touch areas of at least 44px: `kapi-cell__copy` 19x19, `kapi-expandcol__btn` 32x32, `kapi-actcol__dots` 44x32, `kapi-seg__btn` 32 high. Measure the real hit area first: some have an invisible one.
- S8 A double click on the button that opens a modal must not close it: the second click lands on the backdrop.
- S9 `KapiTable mobileCards`: no height cap in cards unless the app passes one (default `maxHeight="58vh"` causes a double scroll). With `fill`, a better floor than the current one (220px measured at 768).
- S10 `KapiTable`: a per-row way to say which rows expand; the leftover width is shared among several `flex` columns.
- S11 `KapiWizard navVariant="floating"` on a phone: "por debajo se ve el campo siguiente"; it sticks to the edge.
- S12 `KapiBadge` with a long text does not leave its border at 390px.
- S13 Overlays placed without `hideUntilPlaced` do not flash at the corner under reduced motion (fixed for the date pickers in 2.66.0).
- S14 Review of the remaining components at 360-390px: nothing overflows or clips its text, overlays fit whole on screen.
- S15 `KapiWizard`: moving to a step taller than the window leaves its END in view; the start of the step must stay on top (seen at 1360 and 390px).
- S16 `KapiInput` without `label`: showing `error` remounts the input, which loses focus and what is being typed. Showing or hiding `error` must not change the tree of the input.

Not verifiable here: the on-screen keyboard (needs a real phone).

## Tasks

- [x] T1 S1, S7 touch text and targets — inline
- [x] T2 S2, S3 sticky elements in the frame — inline
- [x] T3 S9, S10 table — inline
- [x] T4 S4, S5, S6, S12 layout and badge — inline
- [x] T5 S8, S11, S13, S15, S16 overlays and wizard — inline
- [x] T6 S14 sweep at 360/390px — inline
- [ ] T7 release 2.67.0 (changelog names every default that changes what is seen) — inline

## Log

- L1 2026-12-27, request relayed by session ucu-0a: «El usuario pidió esto como regla de la librería: que sea responsive por defecto y que en el celular todo sea cómodo, sin que cada sistema tenga que configurarlo.» The specs come from its measurements of a real system on ui 2.62.
- L2 2026-12-27, evidence: `visual/phoneDefaults.spec.ts` (7 cases, Chromium 390px touch); sweep of the 118 demo routes at 390px (no field under 16px; the overflows left were demo rows and loose prose tables, fixed) and of the overlay routes at 360px (nothing leaves the screen). Fill tables and own scrollers inside `KapiStack fill` measured at 390/820/1360: no second scroll.
- L3 2026-12-27, reported by session ucu-0a on 2.66.1: opening «Más filtros» on a real bar still looped at 1360–1550px. Cause: the date range measured two columns in the row and one in the panel (`display: contents` cannot be a size container). Reproduced in vitest and Chromium without the fix; both pass with it. Also reported: `KapiAppBar` path touching the search at 1100px, measured and fixed.
- L4 2026-12-27, native review of the five commits (reliability, resilience): approved, 7 warnings and suggestions. Fixed: the scroller is looked up on every measure, a table inside another keeps its own flex share, the wizard measures its buttons when the steps arrive late, the span floor applies only to the panel. Toolbar and split side got tests. Not a defect: `virtual` tables never render as cards.
