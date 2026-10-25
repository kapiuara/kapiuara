# tramites-demo

Objective: close the small pending items, add a full "Trámites" demo screen that exercises the design system end to end without breaking or removing existing demos, enable `exactOptionalPropertyTypes`, and add the components the demo shows are missing.
Branch: `feat/tramites-demo` · Delivery: ask-on-risk (single PR unless a slice exceeds ~400 lines of src) · Runner: vitest (`--maxWorkers=1|2`), `pnpm check` in pieces, visual via Docker.

## Specs

- S1 Small pending items: "hace los chciso" — KapiuaraTable `downloadText` → `downloadBlob`; `ariaLabel` → native `aria-label` in KapiuaraProgress/KapiuaraAnnotation; `exactOptionalPropertyTypes`.
- S2 "luego otra pantalla de demo sin romper nio eleimiar lo que hay uqe sea lo de tramites por ejemplo probar ocmpleto full todo" — a Trámites screen (based on the real ucu/tramites front: Mi trabajo, lista, detalle, nuevo trámite, derivar, adjuntos, actividad) under the demo "Pantallas" group; existing screens and sections stay untouched.
- S3 "fiajte todo lo qeu podes bucar o mejroar o agregar o ajutar y agregar ocmepote" — find and add missing components or improvements the Trámites screen reveals, with tests and docs.
- S4 "queiro que quede completo todo bien doceutmand full" — docs (README, CHANGELOG, CLAUDE.md where it applies) and a detailed final report.

## Tasks

- T1 S1 downloadBlob + aria-label · route: inline · status: done · 5a268b1
- T2 S1 exactOptionalPropertyTypes · route: delegated (writer trigger a, parallel with T3, disjoint surfaces) · status: done · 7ede134
- T3 S2 Trámites demo screen · route: delegated (writer trigger a) · status: done · 0050354
- T4a S3 overlays/navigation: KapiuaraMenuItem disabled, KapiuaraTabItem count, KapiuaraModal native aria, new KapiuaraSteps · route: delegated (writer trigger a, parallel with T4b) · status: done · b738a0f
- T4b S3 data/inputs: FacetedSearch counts + clear-all + date range, KapiuaraTable sort/paginate helpers + CSV rows, radio cards, KapiuaraInput shortcut · route: delegated (writer trigger a) · status: done · 06e0d79
- T4c S3 display/feedback/hooks/layout: toast action, formatFileSize, formatRelativeTime, bell `now`, PanelItem icon, file item, comment · route: delegated after T4a/T4b (RAM) · status: done · af33a1e
- T4d S2/S3 Trámites demo adopts the new APIs + review fixes of 0050354 (signatures on rejection, Pase de área, store reset for tests, assertions) · route: delegated (context backstop) · status: done · 93431db, a682367
- T4e review fixes of 5a268b1 (CSV test robustness, progressbar name assertion) and 7ede134 (redundant `unknown | undefined`, propsDoc grouped-union case) · route: inline · status: done · 87f0db2, 32f6e00
- T5 S4 docs, visual baselines, review corrections, PR · route: inline · status: done · 995d4de, 876a3b0, 1882dcb, 9b486a6

## Log

- L1 (2026-10-21) "hace los chciso leugo otra pantalla de demo sin romper nio eleimiar lo que hay uqe sea lo de tramites por ejemplo probar ocmpleto full todo"
- L2 (2026-10-21) "y oahrao em voy te dej oacaro agnzal a fond otodo compelto fiajte todo lo qeu podes bucar o mejroar o agregar o ajutar y agregar ocmepote no l oqeu sea yo ahroa me voy te dejo acarrog de todo queir oqeu al vovler tengas un detalle de todo lo qeu hcisite ademas siempre grnated ahce todo completo full de todo queiro que quede completo todo bien doceutmand full yo me voy de dejo acargo"
- L3 Read-only map of ucu/tramites frontend (routes, entities, states, UI patterns, mock values) by an explorer; used as the T3 handoff.
- L4 T1: KapiuaraProgress/KapiuaraAnnotation take native `aria-label` (routed to the progressbar / term); KapiuaraTable CSV uses `downloadBlob`; new DOM test for CSV export (BOM, visible order, file name). `exactOptionalPropertyTypes` currently yields 106 errors in @kapiuara/ui.
- L5 T2 writer: exactOptionalPropertyTypes on in ui/access/tokens, 0 errors; new `KapiuaraLabelsOverride<L>`; only widening.
- L6 T3 writer: three screens (tramites-inicio, tramites, tramite), 32 deterministic mock trámites, smoke DOM test committed as demo/views/screens/tramites/tramites.test.tsx (vitest include now has demo/**). Parent fixed missing card padding in detail sections and generated 3 visual baselines (stable over two runs). 14 design-system gaps reported; they drive T4.
- L7 Native reviews: 5a268b1, 7ede134, 0050354 approved (granted); their warnings are queued as T4d/T4e.
- L8 T4a (W1): KapiuaraSteps, KapiuaraMenuItem.disabled, KapiuaraTabItem.count, KapiuaraModal/KapiuaraSplitModal native aria (breaking). T4b (W3): faceted count/dateRange/onClearAll, sortRowsByColumn/paginateRows/exportCsv.rows, CheckCard radio, KapiuaraInput shortcut. T4c (W2): KapiuaraFileItem/List, KapiuaraComment/Composer, toast action, formatFileSize/formatRelativeTime/formatDate/isoDateTime, bell now, PanelItem icon. T4d: Trámites adopts all of them; store fixes (rejections don't sign, single area-move rule, resetTramitesStore); parent exported parseDateRangeValue/toDateRangeValue/toDateValue from the barrel.
- L9 Native reviews: every commit approved (granted). Correction batch 1882dcb (steps single current, shared readCell, async composer keeps draft, toast dismiss in finally, isoDateTime normalization, missing tests, bell uses store clock); follow-ups 2026-10-21 for the composer draft (thenables, keep text typed during submit, strip sent prefix with a letter/digit boundary).
- L10 Gate: typecheck/lint (3 pre-existing warnings)/format OK; ui 1838+ tests, access 40; build and build:demo OK; visual 66 passed with updated and new baselines (pasos, adjuntos-comentarios, 3 Trámites routes).
