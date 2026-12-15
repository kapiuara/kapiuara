# Feature: KapiuaraBulkBar + KapiuaraPageHeader (collapsing header)

## Objective

Add two DS additions requested after the autonomous UX batch:

1. **Bulk/mass actions on table row selection** — a reusable sticky bar shown when rows are selected.
2. **Collapsing sticky page header on scroll** — a big title that shrinks into a compact sticky bar on scroll (trámites/Gmail style).

## Context / evidence (verified 2026-10-16)

- Rail separators: ALREADY supported (`{ separator: true }`, railLogic.ts:19-25). No work.
- Unsaved save footer: ALREADY supported (`KapiuaraUnsavedBar` + `useUnsavedGuard`, in ActaDemo). No work.
- Bulk actions bar: ABSENT. KapiuaraTable has selection (`selectable`/`selectedIds`/`onSelectionChange`/shift-range) but no bulk toolbar; "N seleccionadas" is inline in TableSelectionDemo only.
- Collapsing header: ABSENT. Nothing in src/ shrinks a header on scroll.

## Constraints

- Zero runtime deps. CSS-native `--kapiuara-*` tokens. Logic-separated-from-markup (`*Logic.ts` + vitest). Controlled-or-internal where relevant. Reduced-motion safe.
- Spanish UI copy + Spanish comments, English identifiers (match repo).
- NO git → no-clobber: writers own only their own files; NOBODY edits barrels (`index.ts`), `demo/catalog.tsx`, or global `suave.css`. Orchestrator consolidates those.

## Tasks

- [x] A. `KapiuaraBulkBar` (feedback) + `bulkBarLogic.ts`+test + `.css`; wire `KapiuaraTable` `bulkActions` prop; demo `TableBulkDemo.tsx`. → route `#/data/tabla-masivas`. Verified visually (3 seleccionadas + Exportar/Cambiar estado/Eliminar/Limpiar).
- [x] B. `useScrollCollapse` hook + `scrollCollapseLogic.ts`+test; `KapiuaraPageHeader` (layout) + `.css`; demo `CollapsingHeaderDemo.tsx`. → route `#/layout/header-colapsable`. Verified: collapses on scroll inside frame (scrollRoot).
- [x] C. Orchestrator consolidated barrels (feedback, hooks, layout) + catalog + imports. `pnpm check` GREEN (492 tests, 59 files). `build:demo` GREEN. Visual QA via puppeteer GREEN.

## Pre-existing d.ts build issue → FIXED (user-approved 2026-10-16)

- `pnpm build` (lib, `tsc -p tsconfig.build.json` d.ts emit) failed with TS2883 on `layoutPrimitives.ts` (`gridProps`/`stackProps`/`clusterProps` inferred style type couldn't be named without a csstype reference). Invisible in `pnpm check` because `typecheck` uses `--noEmit`.
- FIX: added explicit `PrimitiveProps = { className: string; style: CSSProperties }` return annotation to all three helpers. `pnpm build` now EXIT 0 (emits dist/suave.js + suave.css + d.ts). `pnpm check` still GREEN (492 tests).

## Verification

- `pnpm --filter @kapiuara/ui test` green (writer runs only its own logic test).
- Orchestrator: `pnpm check` (typecheck+lint+format+full tests) + `pnpm --filter @kapiuara/ui build` + puppeteer visual QA.

## Delivery

Direct/delegated organic. No PR (repo has no git).
