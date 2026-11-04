Objective: a display-only table that does not drag KapiTable's heavy features, plus splitting KapiTable.tsx into shared parts.
Branch: feat/tabla-liviana · Delivery: ask-on-risk (single PR, ~600 lines forecast) · Runner: vitest (`pnpm check`), visual in Docker.

## Specs

- S1 (chat, L1): "seguí analizando" — KapiChatThread keeps the last message visible when the visible area shrinks or the font arrives. Done in f30f081.
- S2 (L1): "tener componentes específicos no tanto código y por ejemplo quizás una tabla solo muestra datos no quiero que arrastre miles de cosas que no son necesarias". New `KapiDataTable`: columns (same `KapiTableColumn<T>`), rows, keyField, sorting (controlled/uncontrolled/manual), loading (skeleton or spinner), empty message, copy per cell, actions column, sticky columns, card/density/rowHover/mobileCards/maxHeight/fill. It must NOT import selection, menus, filter, columns panel, pagination, resize, virtual, CSV, toolbar.
- S3 (L1): "hacelo de la mejor forma posible" — KapiTable keeps its public API unchanged; shared cell rendering, labels and edge shading move to modules both tables use (one source, no duplicated markup).
- S4: a regression guard: a test fails if KapiDataTable's module graph pulls a heavy feature module.
- S5: docs: README (when to use which table, measured weight), CHANGELOG, demo section, props reference (generated).

## Tasks

- T1 S1 inline — chat fix — f30f081 (mobile chat baseline adopted).
- T2 S3 inline — extract `tableLabels.ts`, `tableCells.tsx`, `useTableEdges.ts`, `KapiTableRow.tsx`; KapiTable uses them — 3060ffe (gate 3171 green, KapiTable.tsx 2186→1755).
- T3 S2,S4 inline — `KapiDataTable` + tests (DOM, axe, sort, loading, empty, copy, import guard) — see T4 commit.
- T4 S5 inline — docs, demo tab «Solo lectura», inventory 123/402, 4 baselines (tab bar + props count) — same commit as T3.

## Log

- L1 (2026-11-04) "dale is hacelo. admeas seugi analzaico y vmaos pro eso de tenr compeotnes espeicifos no tnato codigo y por jeemplo quiozas uan talba solo emsutra datos n oqeuri qoeu ararnte miels de cosas que no son incoads en si fiajte eso"
- L2 Measurement (scratchpad mini app): `<KapiTable rows columns keyField/>` = +25 KB gz over a bare KapiButton app, 41 lib modules (KapiTable 9.4K, KapiSelect 4.4K, tableLogic 2.8K, KapiChecklist 2.0K, KapiInput 1.4K, menus 2.5K, filter 1.0K…).
- L3 (2026-11-04) Asked light table vs lazy panels vs plugins; user: "hacelo de la mejro forma psoible que a os te apzza bien als cosas". Chosen: separate KapiDataTable sharing parts (non-breaking; plugins would break gestion's API, lazy panels save little).
- L4 Result: mini app KapiDataTable = +4.6 KB gz, 9 lib modules (vs KapiTable +25 KB, 45). Gate 3182 green; visual: only data/tabla (light, dark, tablet) and fundamentos/props changed, as expected. Chromium check of the new tab: sorting and mobile cards OK. Tests written after the component (no observed RED); the weight guard proves its scanner on KapiTable.
