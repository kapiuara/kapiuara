# V2Table — 3 enhancements (anti-over-engineering)

**Objective:** Add the three small pieces the real-world table usage needs, so the native `V2Table` covers ~95% of cases without adopting `@tanstack/react-table`.

**Why:** Analysis of real call-sites (`@ucu/ui`/caja/convenios/contable) showed ~95% of tables only need pagination + server sort; nobody uses resizing/reordering/grouping/persistence. `V2Table` already covers the rest.

**Scope (authorized):** `src/components/data/{tableLogic.ts,tableLogic.test.ts,V2Table.tsx,V2Table.css}` and `demo/views/DataDemo.tsx`. No new dependencies. Follow the existing controlled-or-internal pattern.

**TDD:** off (project has Vitest but TDD not enabled). Run ordinary functional checks; add unit tests for new pure logic.

## Tasks

- [x] **T1 — Pagination footer.** Pure `computePagination({page,pageSize,total})` in `tableLogic.ts` (+ tests). New prop `pagination?: { page; pageSize; total; onPageChange; pageSizeOptions?; onPageSizeChange? }`. Presentational/server mode: parent passes the current page's rows; table does NOT slice. Footer rendered OUTSIDE the scroll wrap. Labels extended in Spanish (match existing defaults).
- [x] **T2 — `manualSort` flag.** When true, header still emits `onSortChange` but the table does not run `sortRows` locally (rows arrive pre-sorted from server).
- [x] **T3 — `isLoading` / empty-state / `isRowSelectable`.** Loading row + empty-state row (`emptyMessage`) spanning colSpan. `isRowSelectable(row)` disables that row's checkbox, blocks row-click selection, and excludes it from select-all + header state.
- [x] **T4 — Expandable row (`renderSubComponent`).** New prop `renderSubComponent?: (row: T) => ReactNode`. When set (and NOT `virtual`), render a leading expander column (chevron button, after the checkbox column if any). Toggling renders an extra `<tr class="v2-subrow"><td colSpan={colSpan}>{renderSubComponent(row)}</td></tr>` right under the row — can hold another `V2Table`, a detail, anything. Expansion state controlled-or-internal, mirroring selection: optional `expandedIds?: ReadonlyArray<Id>` + `onExpandedChange?`, internal `Set` otherwise. `colSpan` must count the expander column. When `virtual` is set, expansion is disabled (fixed-height assumption).
- [x] **T5 — Demo + checks.** Add demo sections (incl. an expandable row showing a nested `V2Table`); `pnpm check` green.

## Verification

`pnpm check` (typecheck + lint 0 errors + format:check + tests).

## Notes / evidence

- 2026-10-15: created. Route = delegated-direct (one writer); 5 non-trivial files → writer trigger.
- 2026-10-15: DONE. `pnpm check` green (parent spot-check re-ran it: 158 tests, 20 files, prettier ok; lint 0 errors + 2 pre-existing react-refresh warnings in demo). +8 tests (7 `computePagination`, 1 sticky offset w/ expander). New props: `pagination`, `manualSort`, `isLoading`, `emptyMessage`, `loadingMessage`, `isRowSelectable`, `renderSubComponent`, `expandedIds`/`onExpandedChange`. Exported type `V2TablePagination`, const `EXPANDER_COL_WIDTH=44`. Pagination = presentational/server (does NOT slice). Expander disabled under `virtual`. No new deps. Parent code-reviewed the delicate parts (no-slice, isRowSelectable→select-all, colSpan/offsets). NOTE: no git repo (project has no git by design) → no work-unit commit; visual (footer/spinner/expander CSS) not browser-verified.
