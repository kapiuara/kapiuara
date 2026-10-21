# api-overlays

Objective: one open/close contract across @capy/ui overlays and panels (C1, C2 for panels, C6/C7 where they touch overlays). Branch `feat/api-overlays`, single PR, runner vitest (`pnpm --filter @capy/ui test`).

## Conventions (shared spec, decided by the parent; same text in odd/tasks/api-overlays.md and odd/tasks/api-selection.md)

- C1 Dismissible overlays (modal, confirm, popover, offcanvas, split modal, command palette, tour, account menu, context menu, canvas form, offcanvas stack): `open: boolean` + `onClose()` (Escape, backdrop, close/cancel button all call `onClose`). `onClose` is required wherever the component can be dismissed by the user. CapyModal gains `open` (required, like the rest). CapyConfirm: `onCancel` renamed to `onClose` (keeps `onConfirm`).
- C2 Controlled state named X uses `X` / `defaultX` / `onXChange(x)`. Persistent panels: `open`/`defaultOpen`/`onOpenChange(open)` (already in ContextSlot, PanelGroup); CollapsiblePanel and ContextPanel: `collapsed`/`defaultCollapsed`/`onCollapsedChange(collapsed)` (was `onToggle`; drop the deprecated `onCollapse`). Tree: `selected`/`defaultSelected`/`onSelectedChange(selected, node)` (was `onSelect`), `expanded`/`onExpandedChange` stays. Table: `selectedIds`/`onSelectedIdsChange` (was `onSelectionChange`), `expandedIds`/`onExpandedIdsChange` (was `onExpandedChange`). Accordion: `openIds`/`defaultOpenIds`(if it has an uncontrolled default)/`onOpenIdsChange` (was `onChange`).
- C3 Exception: the primary value of a value-picking control is `value`/`defaultValue`/`onChange(value)` (Select, DatePicker, Segmented, FilterChips, Dropdown, Rating, Slider…). CapyTabs moves to this: `active` renamed `value`.
- C4 Navigation lists (Rail, PanelGroup, ContextPanel, PanelItem lists): `activeId` + `onSelect(id)` (an action: the app owns the active id, usually from the router). PanelGroup/ContextPanel `active` renamed `activeId`.
- C5 Ids are generic where the component takes ids from the caller: `Id extends string = string` on Tabs, Segmented (already), FilterChips, Rail, PanelGroup, ContextPanel, Accordion, Tree; `CapyTreeNode<T = unknown, Id extends string = string>` gains `data?: T` passed back in callbacks/renderLabel. CapyTable `Column<T>` key typed `keyof T & string` when there is no `render`, free string allowed with `render` (discriminated or overloaded type); `copyValue`/`filterValue`/`csvValue` return `string | number | boolean | null | undefined` instead of `unknown` if feasible without breaking internals.
- C6 Remove duplicates of native props: CapyTabs `ariaLabel`, CapyFilterChips `ariaLabel`, CapyBreadcrumb deprecated `ariaLabel` (use native `aria-label`); CapyRating `ariaLabel` becomes native `aria-label` (keep it required if it is the group name). CapyAutocomplete drops `inputRef` (`ref` reaches the input).
- C7 Unprefixed exported types get the `Capy` prefix: `MenuItem` → `CapyMenuItem`, `Column` → `CapyTableColumn`, and any other exported type without `Capy` prefix found in the barrels (list them).
- C8 No deprecated aliases: zero apps consume @capy/ui yet (verified in the 7 fronts), packages are private and pre-1.0, so renames are direct. CHANGELOG gets one "Breaking" section with an old → new table. Demo, tests, README, CLAUDE.md conventions updated. The props reference + JSDoc coverage test must stay green (every new/renamed prop documented).

## Specs

- S1 Apply C1 to every dismissible overlay listed.
- S2 Apply C2 to CollapsiblePanel, ContextPanel (collapsed), and verify ContextSlot/PanelGroup open/onOpenChange already match.
- S3 Apply C7 to `MenuItem` (context menu / action menus) and any other unprefixed overlay types.
- S4 CHANGELOG Breaking table (overlay part), CLAUDE.md "Convenciones" gets C1-C4 as rules, README examples updated.
- S5 `pnpm check`, `pnpm build`, `pnpm --filter @capy/ui build:demo` green; visual baselines unchanged (no visual change expected).

## Tasks

- [x] T1 S1-S3 code + tests + demo (route: delegated writer, parallel with api-selection) — commit f5fb924
- [x] T2 S4-S5 docs and checks (route: same delegated writer) — docs commit (see Log L3)

## Log

- L1 (2026-10-21) User: "dale si" to the recommendation "1. Unificar props y agregar `\"use client\"`." after the diagnosis listing: "Abrir y cerrar: cada overlay lo resuelve distinto… Selección: algunos usan onSelect… Tipos genéricos…".
- L2 (2026-10-21) T1 evidence. RED: 20 failing tests after editing tests first (CapyModal/CapySplitModal/CapyContextMenu `open={false}` renders nothing and reopen; CapyConfirm Escape/Cancelar call `onClose`; CollapsiblePanel/ContextPanel call `onCollapsedChange`; `canCollapse({ onCollapsedChange })`; `useUnsavedGuard().dialogProps.onClose === onStay`). GREEN: `pnpm check` 154 files / 1499 tests. Implementation: `open` handled by a thin outer wrapper (`open ? <Inner/> : null`) so each opening mounts from scratch like the previous conditional mount. Decisions: `MenuItem` and `CapyContextMenuItem` consolidated into one `CapyMenuItem` (C8, no aliases); other unprefixed overlay exports renamed: `OverlayPortal`/`OverlayPortalProps`, `PlacePopoverOptions`, `Popover{Align,Anchor,Flip,Placement,Point,Rect,Side,Size,Width}` → `Capy` prefix. CapyPopover `onClose` now required. CapyOffcanvas, CanvasForm, CommandPalette, Tour, AccountMenu already matched C1; ContextSlot/PanelGroup already matched C2 (S2 verified). CapyOffcanvasStack is imperative and keeps its optional per-panel `onClose` notification. Left on purpose: CapyWizard `onCancel` (not an overlay), native `<dialog onCancel>` in useNativeDialog, demo-only CarreraPanel `onToggle`. Unprefixed non-overlay exports left for api-selection/parent: `Column`, `SortDirection`, `SortState`, `SortValue` (data), `Countdown*` (feedback), `FacetKeyAction`, `FacetMenuItem` (inputs), `FONTS`, `BeforeUnloadLike`, `UnsavedGuard*` (hooks).
- L3 (2026-10-21) T2 evidence. CHANGELOG "Cambiado: abrir y cerrar overlays y paneles (ruptura)" with old → new table; CLAUDE.md conventions gain C1-C4 + Capy-prefix rules; README conventions gain the open/onClose + collapsed rule with an example (no other README example used the renamed props). Checks: `pnpm check` exit 0; `pnpm build` exit 0; `pnpm --filter @capy/ui build:demo` exit 0; `pnpm --filter @capy/ui test:visual` first run 60 passed / 1 failed (`light-referencia-props`: only the component count changed, because `CapyOverlayPortal` now enters the Capy-prefixed props reference); baseline regenerated (only that PNG changed), rerun 61 passed.
