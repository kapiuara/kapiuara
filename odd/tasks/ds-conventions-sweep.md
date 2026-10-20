# ds-conventions-sweep

## Objective

Every exported component of `@capy/ui` follows the passthrough and locale conventions in CLAUDE.md, proven by tests, so the follow-ups logged in `odd/tasks/ds-quick-wins.md` are closed.

## Problem

- No `className`/`style`/`id` passthrough yet: `CapyPagination`, `CapyTableFilter`, `CapyFacetedSearch`, `CapyField`, `CapyFileUpload`, `CapyPageHeader`, `CapyShell`, `CapyCanvasForm`, `CapySplitModal`.
- Not covered by `passthrough.test.tsx` (unverified): `CapyTable`, `CapyInputGroup`, `CapyAccordion`, `CapyFilterChips`, `CapyTabs`, `CapyCommandPalette`, `CapyOffcanvas`, `CapyOffcanvasStack`, `CapyPopover`, `CapyModal` (only `id`), `CapySelect`, date pickers, masked inputs; props-only display/layout pieces untested.
- ~20 text props still carry a Spanish default outside `useLabels` (Tag, BulkBar, UnsavedBar, Confirm, Table, CanvasForm, ShapeSheet, close labels of Toast/SplitModal/Offcanvas/Modal, CommandPalette, Autocomplete, FileUpload hint, Select, FilterChips, ContextPanel/CollapsiblePanel, ContextSlot, `useUnsavedGuard`).

## Scope

- T1 Passthrough on the 9 missing components + passthrough test cases.
- T2 Passthrough test coverage for the unverified list (fix any that fail).
- T3 Locale: remaining text defaults through `useLabels` (`prop ?? tx.key` for strings, `prop === undefined ? tx.key : prop` for ReactNode), registry keys, `DEFAULT_*_LABELS` exports.

## Constraints

- No behavior change for existing props; default Spanish copy identical (except voseo, already removed).
- Conventions exactly as in CLAUDE.md.

## Delivery

Single PR (may exceed ~400 lines: many small mechanical edits; split per task commits). Route: delegated writer.

## Checks

`pnpm check` and `pnpm build` from `capy/`, green.

## Tasks

- [x] T1 passthrough on the 9 missing
- [x] T2 passthrough coverage for the unverified list
- [x] T3 locale leftovers

## Progress / evidence

- T1 (route: delegated writer). Flat root (`Omit<HTMLAttributes>` + `...rest` before own props): `CapyPagination` (`aria-label` beats `labels.nav`), `CapyTableFilter`, `CapyFacetedSearch` (consumer `onMouseDown` chained), `CapyField`, `CapyPageHeader` (on the `<header>`, not the sentinel), `CapyShell` (theme vars beat `style`). `CapyFileUpload`: `style` on the wrapper; `id` keeps meaning the zone (control), documented. `CapyCanvasForm` needed `CapyOffcanvas` to accept `style`/`id`: added `CapyRootProps` on the offcanvas `<dialog>` (where `className` already landed; computed vars win; internal stack id renamed `stackId`). `CapySplitModal`: `id` now reaches the main card. RED: 7 new passthrough cases failed 7/7; GREEN passthrough 34/34, full ui suite 120 files / 1189 tests; tsc, eslint, prettier on touched files.
- T2 (route: delegated writer). New cases for the unverified list plus a table-driven case for props-only display/layout pieces and input wrappers. Fixes: flat rest on `CapyInputGroup`, `CapyAccordion`, `CapyFilterChips`, `CapyTabs` (native `aria-label` beats `ariaLabel`; `onKeyDown` chained), panel parts (`CapyPanelLabel/Divider/Hint/List`, via `CtxSlidingList` rest) and `CapyCollapsiblePanelStripItem` (on the button); `CapyRootProps` on `CapyTable` (shell) and `CapyCommandPalette` (dialog); `style` on `CapyPopover` (placement wins), `CapySelect`, `CapyDatePicker`, `CapyDateRangePicker` (wrapper; `id` stays on the control); `CapySlider` merges consumer `style`; `CapyPanelItem` rest moved before own props. `CapyOffcanvas`/`CapyOffcanvasStack`/`CapyModal`, masked inputs and the display/layout pieces already passed (offcanvas fixed in T1). `CapyContextSections` excluded: fragment without a root element. RED: 13 of the new cases failed; GREEN passthrough 71/71, full ui suite 120 files / 1226 tests; tsc, eslint, prettier on touched files.
- T3 (route: delegated writer). New registry keys `tag`, `confirm`, `canvasForm`, `toast`, `modal`, `commandPalette`, `autocomplete`, `filterChips`, `collapsiblePanel`, `unsavedGuard` (each with exported `DEFAULT_*_LABELS` + type through the barrels); new fields on `bulkBar`, `unsavedBar`, `table` (`DEFAULT_TABLE_LABELS` now exported), `shapeSheet`, `splitModal`, `offcanvas`, `fileUpload`, `select`, `contextPanel`, `contextSlot`. String props `prop ?? tx.key`; ReactNode props (`emptyMessage`, `loadingMessage`, `footerHint`) `=== undefined`. `CapyCanvasForm` (its `labels` belongs to `CapyOffcanvas`) and `useUnsavedGuard` read the provider only (CuitInput precedent). `CapySplitModalProps` omits the modal `labels`. README locale notes updated. RED: new `locale/labelLeftovers.test.tsx` failed 13/13; GREEN 13/13, full ui suite 121 files / 1239 tests (existing Spanish-default assertions unchanged); tsc, eslint, prettier on touched files.
