# dom-coverage

## Objective

Every interactive component of `@kapiuara/ui` has a DOM test (`renderSuave` + keyboard/focus/ARIA + axe), so regressions in behavior that jsdom can see are caught in CI.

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
- T5 KapiuaraTable footer prev/next: same fix as Pagination.
- T6 Native review advisories: panel refocus flag vs. controlled rejection; Accordion modifier keys and nesting.
- T4 Follow-ups from T1-T3: Slider `aria-valuetext`, Pagination focus at the ends, Accordion arrow keys.

Each test file checks the component's documented behavior: open/close, Escape, focus in/out and restore, roving keyboard where it applies, ARIA roles/states, and `axe` with no violations. A bug found by a test is fixed in the same task (RED test first), noted in the evidence.

## Constraints

- Tests only use the public API; no new runtime deps.
- jsdom limits (no layout): placement math stays covered by the `*Logic` tests.

## Delivery

Single PR, one commit per task (tests are the bulk; size heuristic not applicable). Route: delegated writer.

## Checks

`pnpm check` from `kapiuara/`, green.

## Tasks

- [x] T1 overlays
- [x] T2 navigation
- [x] T3 inputs
- [x] T4 a11y follow-ups (slider valuetext, pagination focus, accordion arrows)
- [x] T5 KapiuaraTable footer prev/next keep focus
- [x] T6 review advisories (panel refocus, accordion modifiers/nesting)

## Progress / evidence

- T1 overlays (route: delegated writer). New files in `packages/ui/src/components/overlays/`: `KapiuaraTooltip.test.tsx` (6), `KapiuaraPopover.test.tsx` (7), `KapiuaraDropdown.test.tsx` (7), `KapiuaraContextMenu.test.tsx` (6), `KapiuaraCommandPalette.test.tsx` (7), `KapiuaraConfirm.test.tsx` (5 + 1 `it.each` x2), `KapiuaraSplitModal.test.tsx` (5), `KapiuaraOffcanvasStack.test.tsx` (7), `KapiuaraCanvasForm.test.tsx` (6), `KapiuaraLoading.test.tsx` (6); `KapiuaraShapeSheet.dom.test.tsx` (existing) +2 (aria-expanded/click outside keeps focus on target, axe closed). Overlays folder: 31 files / 286 tests green.
  - Bug: `KapiuaraDropdown` listbox had no accessible name. RED: axe `aria-input-field-name` on the open menu. GREEN: `aria-labelledby` = chip id, plus `aria-controls` on the chip while open (asserted in the test). CHANGELOG "Corregido".
  - Notes (current behavior, not bugs): Tooltip has no timers (CSS-only show), so no fake timers; Dropdown backdrop click closes without restoring focus to the chip (only Escape/selection restore); ContextMenu `role="menu"` has no accessible name (not required by axe/ARIA for menu).
- T2 navigation (route: delegated writer). New files in `packages/ui/src/components/navigation/`: `KapiuaraAccordion.test.tsx` (6), `KapiuaraWizard.test.tsx` (6), `KapiuaraCollapsiblePanel.test.tsx` (5), `KapiuaraContextPanel.test.tsx` (7), `KapiuaraFilterChips.test.tsx` (5), `KapiuaraPanelGroup.test.tsx` (5), `KapiuaraBreadcrumb.test.tsx` (5); `KapiuaraPagination` lives in `data/`, so its test is `packages/ui/src/components/data/KapiuaraPagination.test.tsx` (6). navigation/ + Pagination: 16 files / 109 tests green.
  - Bug: `KapiuaraCollapsiblePanel` and `KapiuaraContextPanel` lost focus on fold/unfold (the clicked toggle unmounts and its counterpart renders in another branch; focus fell to `body`). RED: `expect(getByRole("button", { name: "Desplegar panel" })).toHaveFocus()` failed in both ("Received element with focus: body"). GREEN: one ref on whichever toggle renders + a flag set by the user toggle; an effect on the collapsed state focuses the new toggle. CHANGELOG "Corregido".
  - Notes (current behavior, not bugs): Accordion has no arrow-key navigation between headers (optional in APG; Tab + Enter/Space covered). Pagination prev/next use native `disabled`, so focus drops when reaching the first/last page. ContextPanel resize handle reports `aria-valuenow` = default width (258) before any interaction instead of the measured width; in jsdom `offsetWidth` is 0, so the test anchors on the first step.
- T3 inputs (route: delegated writer). New files in `packages/ui/src/components/inputs/`: `KapiuaraAutocomplete.test.tsx` (8, async case with fake timers for the debounce + stale-response guard), `KapiuaraNumberStepper.test.tsx` (6), `KapiuaraMaskedInput.test.tsx` (7: DNI, CUIT, currency), `KapiuaraFacetedSearch.test.tsx` (7), `KapiuaraCheckCard.test.tsx` (5), `KapiuaraDateRangePicker.test.tsx` (6; grid keyboard/Escape/axe already in `KapiuaraDatePicker.test.tsx`, not duplicated), `KapiuaraSlider.test.tsx` (5; name/required/FormData already in `fieldContract.test.tsx`). 44 tests, green 3 runs in a row. No bugs found.
  - Notes (current behavior, not bugs): NumberStepper has no Home/End (optional for spinbutton in APG). Slider `formatValue` only affects the visible `<output>`; no `aria-valuetext`, so AT reads the raw number. user-event does not drive arrow keys on `input[type=range]` in jsdom, so the slider change goes through `fireEvent.change`.
- T4 a11y follow-ups (route: delegated writer, test-first). Pagination, Slider and Accordion notes above are resolved here.
  - `KapiuaraSlider`: RED `aria-valuetext` missing with `formatValue`; GREEN sets it to the formatted value (absent without `formatValue`). +1 test in `KapiuaraSlider.test.tsx`.
  - `KapiuaraPagination`: RED focus test (focus on "next", Enter to last page, focus must stay inside the nav) failed because the button used native `disabled`. GREEN: `aria-disabled="true"` + click guard (APG: keep the control focusable); `KapiuaraTable.css` disabled look extended to `[aria-disabled="true"]`. +2 tests, 2 assertions migrated from `toBeDisabled` to `aria-disabled`; axe clean. KapiuaraTable's own footer was left for T5.
  - `KapiuaraAccordion`: ArrowUp/Down (wrapping) + Home/End between enabled headers of the same accordion (`:scope` selector, nested accordions excluded); ~28 lines. +1 test.
- T5 KapiuaraTable footer (route: delegated writer, test-first). RED: new test in `packages/ui/src/components/data/KapiuaraTable.test.tsx` ("KapiuaraTable paginación (DOM)": focus on next, Enter to last page, focus kept, inactive buttons `aria-disabled` and ignore activation, axe clean) failed on `aria-disabled="true"` (native `disabled`). GREEN: `aria-disabled` + click guard on prev/next in `KapiuaraTable.tsx`; the disabled look already covers `[aria-disabled="true"]` since T4.
- T6 native review advisories (route: delegated writer, test-first).
  - `KapiuaraCollapsiblePanel` / `KapiuaraContextPanel`: the T2 ref flag stayed armed when a controlled parent rejected the toggle, so a later programmatic `collapsed` change stole focus. RED (one test each): parent rejects, focus moves to another input, `collapsed` flips programmatically, fold button must not get focus; both failed. GREEN: the request is now state (`{ next }`), so a render always follows the toggle; the layout effect focuses only if `isCollapsed === next` and clears the request either way.
  - `KapiuaraAccordion`: RED test with Alt/Ctrl/Meta/Shift + arrows/End failed (focus moved). GREEN: bail out when any modifier is held. Nested-accordion guard test (inner keys stay inside, outer skips inner headers) passed without code change thanks to the `:scope` selector.
  - navigation/: 108 tests green 3 runs in a row.
