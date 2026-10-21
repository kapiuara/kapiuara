# tramites-demo

Objective: close the small pending items, add a full "Trámites" demo screen that exercises the design system end to end without breaking or removing existing demos, enable `exactOptionalPropertyTypes`, and add the components the demo shows are missing.
Branch: `feat/tramites-demo` · Delivery: ask-on-risk (single PR unless a slice exceeds ~400 lines of src) · Runner: vitest (`--maxWorkers=1|2`), `pnpm check` in pieces, visual via Docker.

## Specs
- S1 Small pending items: "hace los chciso" — CapyTable `downloadText` → `downloadBlob`; `ariaLabel` → native `aria-label` in CapyProgress/CapyAnnotation; `exactOptionalPropertyTypes`.
- S2 "luego otra pantalla de demo sin romper nio eleimiar lo que hay uqe sea lo de tramites por ejemplo probar ocmpleto full todo" — a Trámites screen (based on the real ucu/tramites front: Mi trabajo, lista, detalle, nuevo trámite, derivar, adjuntos, actividad) under the demo "Pantallas" group; existing screens and sections stay untouched.
- S3 "fiajte todo lo qeu podes bucar o mejroar o agregar o ajutar y agregar ocmepote" — find and add missing components or improvements the Trámites screen reveals, with tests and docs.
- S4 "queiro que quede completo todo bien doceutmand full" — docs (README, CHANGELOG, CLAUDE.md where it applies) and a detailed final report.

## Tasks
- T1 S1 downloadBlob + aria-label · route: inline · status: done · 5a268b1
- T2 S1 exactOptionalPropertyTypes · route: delegated (writer trigger a, parallel with T3, disjoint surfaces) · status: in progress
- T3 S2 Trámites demo screen · route: delegated (writer trigger a) · status: in progress
- T4 S3 components found missing by T3 · route: decided after T3 · status: pending
- T5 S4 docs, visual baselines, PR · route: inline · status: pending

## Log
- L1 (2026-10-21) "hace los chciso leugo otra pantalla de demo sin romper nio eleimiar lo que hay uqe sea lo de tramites por ejemplo probar ocmpleto full todo"
- L2 (2026-10-21) "y oahrao em voy te dej oacaro agnzal a fond otodo compelto fiajte todo lo qeu podes bucar o mejroar o agregar o ajutar y agregar ocmepote no l oqeu sea yo ahroa me voy te dejo acarrog de todo queir oqeu al vovler tengas un detalle de todo lo qeu hcisite ademas siempre grnated ahce todo completo full de todo queiro que quede completo todo bien doceutmand full yo me voy de dejo acargo"
- L3 Read-only map of ucu/tramites frontend (routes, entities, states, UI patterns, mock values) by an explorer; used as the T3 handoff.
- L4 T1: CapyProgress/CapyAnnotation take native `aria-label` (routed to the progressbar / term); CapyTable CSV uses `downloadBlob`; new DOM test for CSV export (BOM, visible order, file name). `exactOptionalPropertyTypes` currently yields 106 errors in @capy/ui.
