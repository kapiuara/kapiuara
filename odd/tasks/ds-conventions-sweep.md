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
- [ ] T2 passthrough coverage for the unverified list
- [ ] T3 locale leftovers

## Progress / evidence

- T1 (route: delegated writer). Flat root (`Omit<HTMLAttributes>` + `...rest` before own props): `CapyPagination` (`aria-label` beats `labels.nav`), `CapyTableFilter`, `CapyFacetedSearch` (consumer `onMouseDown` chained), `CapyField`, `CapyPageHeader` (on the `<header>`, not the sentinel), `CapyShell` (theme vars beat `style`). `CapyFileUpload`: `style` on the wrapper; `id` keeps meaning the zone (control), documented. `CapyCanvasForm` needed `CapyOffcanvas` to accept `style`/`id`: added `CapyRootProps` on the offcanvas `<dialog>` (where `className` already landed; computed vars win; internal stack id renamed `stackId`). `CapySplitModal`: `id` now reaches the main card. RED: 7 new passthrough cases failed 7/7; GREEN passthrough 34/34, full ui suite 120 files / 1189 tests; tsc, eslint, prettier on touched files.
