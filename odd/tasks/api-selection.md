# api-selection

Objective: consistent selection/value naming and generic ids across @kapiuara/ui (C2 for Tree/Table/Accordion, C3, C4, C5, C6, C7 for table types). Branch `feat/api-selection`, single PR, runner vitest (`pnpm --filter @kapiuara/ui test`).

## Conventions (shared spec, decided by the parent; same text in odd/tasks/api-overlays.md and odd/tasks/api-selection.md)

- C1 Dismissible overlays (modal, confirm, popover, offcanvas, split modal, command palette, tour, account menu, context menu, canvas form, offcanvas stack): `open: boolean` + `onClose()` (Escape, backdrop, close/cancel button all call `onClose`). `onClose` is required wherever the component can be dismissed by the user. KapiuaraModal gains `open` (required, like the rest). KapiuaraConfirm: `onCancel` renamed to `onClose` (keeps `onConfirm`).
- C2 Controlled state named X uses `X` / `defaultX` / `onXChange(x)`. Persistent panels: `open`/`defaultOpen`/`onOpenChange(open)` (already in ContextSlot, PanelGroup); CollapsiblePanel and ContextPanel: `collapsed`/`defaultCollapsed`/`onCollapsedChange(collapsed)` (was `onToggle`; drop the deprecated `onCollapse`). Tree: `selected`/`defaultSelected`/`onSelectedChange(selected, node)` (was `onSelect`), `expanded`/`onExpandedChange` stays. Table: `selectedIds`/`onSelectedIdsChange` (was `onSelectionChange`), `expandedIds`/`onExpandedIdsChange` (was `onExpandedChange`). Accordion: `openIds`/`defaultOpenIds`(if it has an uncontrolled default)/`onOpenIdsChange` (was `onChange`).
- C3 Exception: the primary value of a value-picking control is `value`/`defaultValue`/`onChange(value)` (Select, DatePicker, Segmented, FilterChips, Dropdown, Rating, Slider…). KapiuaraTabs moves to this: `active` renamed `value`.
- C4 Navigation lists (Rail, PanelGroup, ContextPanel, PanelItem lists): `activeId` + `onSelect(id)` (an action: the app owns the active id, usually from the router). PanelGroup/ContextPanel `active` renamed `activeId`.
- C5 Ids are generic where the component takes ids from the caller: `Id extends string = string` on Tabs, Segmented (already), FilterChips, Rail, PanelGroup, ContextPanel, Accordion, Tree; `KapiuaraTreeNode<T = unknown, Id extends string = string>` gains `data?: T` passed back in callbacks/renderLabel. KapiuaraTable `Column<T>` key typed `keyof T & string` when there is no `render`, free string allowed with `render` (discriminated or overloaded type); `copyValue`/`filterValue`/`csvValue` return `string | number | boolean | null | undefined` instead of `unknown` if feasible without breaking internals.
- C6 Remove duplicates of native props: KapiuaraTabs `ariaLabel`, KapiuaraFilterChips `ariaLabel`, KapiuaraBreadcrumb deprecated `ariaLabel` (use native `aria-label`); KapiuaraRating `ariaLabel` becomes native `aria-label` (keep it required if it is the group name). KapiuaraAutocomplete drops `inputRef` (`ref` reaches the input).
- C7 Unprefixed exported types get the `Kapiuara` prefix: `MenuItem` → `KapiuaraMenuItem`, `Column` → `KapiuaraTableColumn`, and any other exported type without `Kapiuara` prefix found in the barrels (list them).
- C8 No deprecated aliases: zero apps consume @kapiuara/ui yet (verified in the 7 fronts), packages are private and pre-1.0, so renames are direct. CHANGELOG gets one "Breaking" section with an old → new table. Demo, tests, README, CLAUDE.md conventions updated. The props reference + JSDoc coverage test must stay green (every new/renamed prop documented).

## Specs

- S1 C2 on Tree, Table, Accordion; C3 on Tabs; C4 on PanelGroup/ContextPanel/Rail (selection side only; their open/collapsed props belong to api-overlays, do not touch those).
- S2 C5 generics (Id on the listed components, Tree data, Table column key).
- S3 C6 removals and C7 `Column` → `KapiuaraTableColumn` (and other unprefixed non-overlay types).
- S4 CHANGELOG Breaking table (selection part), README examples updated. Add type-level tests (e.g. `expectTypeOf` from vitest or `// @ts-expect-error` cases in a `*.test-d.ts`/test file) for the generics: wrong id rejected, Tree `data` typed in callbacks, Column key typo rejected without render.
- S5 `pnpm check`, `pnpm build`, `pnpm --filter @kapiuara/ui build:demo` green; visual baselines unchanged.

## Tasks

- [x] T1 S1-S3 code + tests + demo (route: delegated writer, parallel with api-overlays) — commit 1 (see Log L2)
- [x] T2 S4-S5 docs, type tests, checks — type tests in commit 1, docs in commit 2 (see Log L2)

## Log

- L1 (2026-10-21) User: "dale si" to the recommendation "1. Unificar props y agregar `\"use client\"`." after the diagnosis listing: "Abrir y cerrar: cada overlay lo resuelve distinto… Selección: algunos usan onSelect… Tipos genéricos…".
- L2 (2026-10-21) Writer (worktree `feat/api-selection`): T1+T2 done.
  - RED observed before the change: `tsc --noEmit` 58 errors (40 in the new `selectionApi.types.test.tsx`), vitest 16 DOM failures (Tabs `value`, Tree `onSelectedChange`, Table `onSelectedIdsChange`/`onExpandedIdsChange`, Accordion `onOpenIdsChange`, PanelGroup/ContextPanel `activeId`/`onSelect`). GREEN after: 0 type errors, 1502/1502 tests.
  - Premise gap (S1/C4): PanelGroup/ContextPanel had no top-level `active`; they had per-item `active?: boolean` + `onSelect`. Implemented C4 literally: top-level `activeId` + `onSelect(id)`, per-item `active`/`onSelect` removed (no alias, C8). Consequence: ContextPanel marks a single active item across sections (NavigationDemo's second highlight in "Recientes" dropped; visual baseline still passed).
  - Inference: no `NoInfer` on `value`/`activeId` (it would break inline literal items + `string` state). A wrong id is rejected when the setter is typed (`(v: View) => void`) or with an explicit type argument; covered by `@ts-expect-error` cases.
  - C7 renamed (non-overlay barrels): data `Column`, `Sort*`, `ColumnVisibility`, `ColumnWidths`, `TableFilter`→`KapiuaraTableFilterState`, `Pagination*`; display `TagClassesInput`, `Annotation*`; feedback `Toast*`, `Countdown*`, `OfflineBannerPhase`; inputs `Facet*`; layout `AccessCard*`; navigation `BreadcrumbItemKind`, `ContextPanelSide`. Left: overlay types (`MenuItem`, `TourStep`, `Popover*`, `PlacePopoverOptions`, `OverlayPortalProps`: api-overlays), hook types (`Use*Options`, `GrowRect`, `OnlineStore`…: named after the hook/util).
  - Checks: `pnpm check` green (3 pre-existing lint warnings), `pnpm build` ok, `build:demo` ok, `test:visual` 61 passed (no baseline updated).
  - Open: `KapiuaraAnnotation` and `KapiuaraProgress` still have an `ariaLabel` prop (not in C6's list).
