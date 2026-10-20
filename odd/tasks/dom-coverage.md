# dom-coverage

## Objective

Every interactive component of `@capy/ui` has a DOM test (`renderSuave` + keyboard/focus/ARIA + axe), so regressions in behavior that jsdom can see are caught in CI.

## Problem

After the forms and conventions batches, these interactive components still have no own `*.test.tsx` (some are partially covered by `passthrough.test.tsx`, `fieldContract.test.tsx` or `labelKeys`/`labelLeftovers`, which only check attributes):

- Overlays: Tooltip, Popover, Dropdown, ContextMenu, CommandPalette, Confirm, SplitModal, OffcanvasStack, ShapeSheet, CanvasForm, Loading.
- Navigation: Accordion, Wizard, CollapsiblePanel, ContextPanel, FilterChips, PanelGroup, Breadcrumb, Pagination.
- Inputs: Autocomplete, NumberStepper, MaskedInput, FacetedSearch, CheckCard, DateRangePicker, Slider.

Static display/layout pieces (Avatar, Badge, Stack…) stay out: passthrough and axe on the demo cover them.

## Scope

- T1 Overlays.
- T2 Navigation.
- T3 Inputs.

Each test file checks the component's documented behavior: open/close, Escape, focus in/out and restore, roving keyboard where it applies, ARIA roles/states, and `axe` with no violations. A bug found by a test is fixed in the same task (RED test first), noted in the evidence.

## Constraints

- Tests only use the public API; no new runtime deps.
- jsdom limits (no layout): placement math stays covered by the `*Logic` tests.

## Delivery

Single PR, one commit per task (tests are the bulk; size heuristic not applicable). Route: delegated writer.

## Checks

`pnpm check` from `capy/`, green.

## Tasks

- [x] T1 overlays
- [ ] T2 navigation
- [ ] T3 inputs

## Progress / evidence

- T1 overlays (route: delegated writer). New files in `packages/ui/src/components/overlays/`: `CapyTooltip.test.tsx` (6), `CapyPopover.test.tsx` (7), `CapyDropdown.test.tsx` (7), `CapyContextMenu.test.tsx` (6), `CapyCommandPalette.test.tsx` (7), `CapyConfirm.test.tsx` (5 + 1 `it.each` x2), `CapySplitModal.test.tsx` (5), `CapyOffcanvasStack.test.tsx` (7), `CapyCanvasForm.test.tsx` (6), `CapyLoading.test.tsx` (6); `CapyShapeSheet.dom.test.tsx` (existing) +2 (aria-expanded/click outside keeps focus on target, axe closed). Overlays folder: 31 files / 286 tests green.
  - Bug: `CapyDropdown` listbox had no accessible name. RED: axe `aria-input-field-name` on the open menu. GREEN: `aria-labelledby` = chip id, plus `aria-controls` on the chip while open (asserted in the test). CHANGELOG "Corregido".
  - Notes (current behavior, not bugs): Tooltip has no timers (CSS-only show), so no fake timers; Dropdown backdrop click closes without restoring focus to the chip (only Escape/selection restore); ContextMenu `role="menu"` has no accessible name (not required by axe/ARIA for menu).
