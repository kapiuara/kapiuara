# ds-conventions-sweep

## Objective

Every exported component of `@kapiuara/ui` follows the passthrough and locale conventions in CLAUDE.md, proven by tests, so the follow-ups logged in `odd/tasks/ds-quick-wins.md` are closed.

## Problem

- No `className`/`style`/`id` passthrough yet: `KapiuaraPagination`, `KapiuaraTableFilter`, `KapiuaraFacetedSearch`, `KapiuaraField`, `KapiuaraFileUpload`, `KapiuaraPageHeader`, `KapiuaraShell`, `KapiuaraCanvasForm`, `KapiuaraSplitModal`.
- Not covered by `passthrough.test.tsx` (unverified): `KapiuaraTable`, `KapiuaraInputGroup`, `KapiuaraAccordion`, `KapiuaraFilterChips`, `KapiuaraTabs`, `KapiuaraCommandPalette`, `KapiuaraOffcanvas`, `KapiuaraOffcanvasStack`, `KapiuaraPopover`, `KapiuaraModal` (only `id`), `KapiuaraSelect`, date pickers, masked inputs; props-only display/layout pieces untested.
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

`pnpm check` and `pnpm build` from `kapiuara/`, green.

## Tasks

- [x] T1 passthrough on the 9 missing
- [x] T2 passthrough coverage for the unverified list
- [x] T3 locale leftovers
- [x] T4 review advisories (handler chaining, label test coverage, PanelItem changelog)

## Progress / evidence

- T1 (route: delegated writer). Flat root (`Omit<HTMLAttributes>` + `...rest` before own props): `KapiuaraPagination` (`aria-label` beats `labels.nav`), `KapiuaraTableFilter`, `KapiuaraFacetedSearch` (consumer `onMouseDown` chained), `KapiuaraField`, `KapiuaraPageHeader` (on the `<header>`, not the sentinel), `KapiuaraShell` (theme vars beat `style`). `KapiuaraFileUpload`: `style` on the wrapper; `id` keeps meaning the zone (control), documented. `KapiuaraCanvasForm` needed `KapiuaraOffcanvas` to accept `style`/`id`: added `KapiuaraRootProps` on the offcanvas `<dialog>` (where `className` already landed; computed vars win; internal stack id renamed `stackId`). `KapiuaraSplitModal`: `id` now reaches the main card. RED: 7 new passthrough cases failed 7/7; GREEN passthrough 34/34, full ui suite 120 files / 1189 tests; tsc, eslint, prettier on touched files.
- T2 (route: delegated writer). New cases for the unverified list plus a table-driven case for props-only display/layout pieces and input wrappers. Fixes: flat rest on `KapiuaraInputGroup`, `KapiuaraAccordion`, `KapiuaraFilterChips`, `KapiuaraTabs` (native `aria-label` beats `ariaLabel`; `onKeyDown` chained), panel parts (`KapiuaraPanelLabel/Divider/Hint/List`, via `CtxSlidingList` rest) and `KapiuaraCollapsiblePanelStripItem` (on the button); `KapiuaraRootProps` on `KapiuaraTable` (shell) and `KapiuaraCommandPalette` (dialog); `style` on `KapiuaraPopover` (placement wins), `KapiuaraSelect`, `KapiuaraDatePicker`, `KapiuaraDateRangePicker` (wrapper; `id` stays on the control); `KapiuaraSlider` merges consumer `style`; `KapiuaraPanelItem` rest moved before own props. `KapiuaraOffcanvas`/`KapiuaraOffcanvasStack`/`KapiuaraModal`, masked inputs and the display/layout pieces already passed (offcanvas fixed in T1). `KapiuaraContextSections` excluded: fragment without a root element. RED: 13 of the new cases failed; GREEN passthrough 71/71, full ui suite 120 files / 1226 tests; tsc, eslint, prettier on touched files.
- T3 (route: delegated writer). New registry keys `tag`, `confirm`, `canvasForm`, `toast`, `modal`, `commandPalette`, `autocomplete`, `filterChips`, `collapsiblePanel`, `unsavedGuard` (each with exported `DEFAULT_*_LABELS` + type through the barrels); new fields on `bulkBar`, `unsavedBar`, `table` (`DEFAULT_TABLE_LABELS` now exported), `shapeSheet`, `splitModal`, `offcanvas`, `fileUpload`, `select`, `contextPanel`, `contextSlot`. String props `prop ?? tx.key`; ReactNode props (`emptyMessage`, `loadingMessage`, `footerHint`) `=== undefined`. `KapiuaraCanvasForm` (its `labels` belongs to `KapiuaraOffcanvas`) and `useUnsavedGuard` read the provider only (CuitInput precedent). `KapiuaraSplitModalProps` omits the modal `labels`. README locale notes updated. RED: new `locale/labelLeftovers.test.tsx` failed 13/13; GREEN 13/13, full ui suite 121 files / 1239 tests (existing Spanish-default assertions unchanged); tsc, eslint, prettier on touched files.
- Commits: T1 `a37741a`, T2 `c6f66fa`, T3 `f3e2556`.
- T4 (route: delegated writer). Review advisories. (1) Chained consumer handlers (`KapiuaraTabs` `onKeyDown`, `KapiuaraFacetedSearch` `onMouseDown`, the only two in the branch) run first and the built-in behavior is skipped when `e.defaultPrevented`; rule added to the CLAUDE.md passthrough line. (2) `labelLeftovers.test.tsx` extended: `select.noOptions`/`loading`, `autocomplete.loading`, `commandPalette.empty` vs `emptyLabel`, offcanvas/toast/splitModal close vs `closeLabel`, `contextSlot.region` vs `aria-label`, `unsavedGuard` message/leave from the provider, and the component `labels` prop for tag, toast, modal, confirm, commandPalette, autocomplete, filterChips, collapsiblePanel; test toast cleanup fixed (`toastStore.remove` only drops leaving toasts, so dismiss first). (3) CHANGELOG states the `KapiuaraPanelItem` `aria-current` precedence as a behavior change. RED: 2 preventDefault cases failed (the label extensions passed against the T3 implementation once the toast cleanup was fixed); GREEN passthrough 75/75, labelLeftovers 23/23.
