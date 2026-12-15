Objective: finish splitting KapiTable.tsx (1744 lines) into readable, separately testable parts; same public API (gestion uses it).
Branch: refactor/tabla-partes · Delivery: single PR · Runner: vitest (`pnpm check`), visual in Docker.

## Specs

- S1 (L1, L2): "Terminar de partir `KapiTable`": toolbar (filter, columns panel, actions), column resize as its own hook, selection (range, presets, dataset) as its own hook.
- S2: the repeated "controlled if the prop arrives, internal otherwise" state goes through one shared hook (`useControllableState`), used by KapiTable's seven states and by other components with the same pattern.
- S3: no visible or API change: the existing KapiTable tests (398 in data/) and the visual regression stay green without updating baselines.

## Tasks

- T1 S2 inline — `hooks/useControllableState.ts` + test (RED observed: missing module); KapiTable (7 states), KapiDataTable sort, KapiChecklist query — 9008f6e. KapiSelect/KapiFab keep their own variants (normalization, functional updater).
- T2 S1 inline — `useColumnResize.tsx` — 9008f6e.
- T3 S1 inline — `KapiTableToolbar.tsx` (+ ToolbarAction) — 0e1e4cd.
- T4 S1 inline — `useTableSelection.tsx` (+ TableDatasetNotice), `tableHeaderMenu.ts`, public types to `tableTypes.ts` — last commit of the branch.

## Log

- L1 (2026-11-04) "si dale igual la api o como se llame no imrpota xq nadie la usa es solo una demo"
- L2 Proposal accepted: "¿Arranco con el punto 1, terminar de partir `KapiTable`?" — toolbar, resize hook, selection hook. API kept anyway because gestion consumes KapiTable.
- L3 Result: KapiTable.tsx 2186 (start of day) → 1744 → 791 lines. Gate 3188 green (cssOwnership consumer path updated to KapiTableToolbar.tsx); visual 350/350 with no baseline change. Bundle: KapiTable 25.1 → 25.7 KB gz (+0.6, module boundaries), KapiDataTable 3.72 → 3.74 KB.
