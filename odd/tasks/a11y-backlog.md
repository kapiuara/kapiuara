# Feature: accessibility backlog (batch 2 of the full roadmap)

## Objective

Close the known accessibility gaps in `@kapiuara/ui`, each covered by DOM + axe tests (infra from batch 1).

## Problem / why (audit 2026-10-19 + batch 1 todos)

- `KapiuaraPhotoView`: thumbnail is a `<span onClick>` (not focusable); viewer has no `role="dialog"`, no Escape, no focus management.
- `KapiuaraDatePicker`: day buttons lack a full-date accessible name and selected/today state; no grid role, no arrow-key navigation.
- `KapiuaraTabs`: no `role="tabpanel"` / `aria-controls` / `aria-labelledby` link.
- `KapiuaraSegmented`: uses `tablist`/`tab` for what is a single-choice control (should be `radiogroup`/`radio`), no key handler.
- `KapiuaraAccountMenu`: `role="menu"` but only Escape works (no arrow navigation / focus management).
- `KapiuaraTour`: `role="dialog"` with no focus move or trap.
- `KapiuaraTable`: every row checkbox is named "Seleccionar fila".
- `KapiuaraShapeSheet`: uses `inert` but no focus move; `KapiuaraAlert` is always `role="status"` even for danger.

## Scope / constraints

- Branch `fix/a11y-backlog` from `main` (`9199361`).
- Additive / non-breaking APIs (new optional props allowed, e.g. a row label accessor for the table). Zero runtime deps. Tokens only for any visual change (focus-visible styles).
- Follow WAI-ARIA Authoring Practices patterns (tabs, radio group, menu button, grid date picker, dialog).

## Tasks

- [x] T1. Tabs + Segmented — tabpanel wiring (`id`s, `aria-controls`, `aria-labelledby`, panel API that doesn't break current usage); Segmented as `radiogroup` with arrow keys + roving tabindex.
- [x] T2. DatePicker — grid semantics, full-date `aria-label`, `aria-selected`/`aria-current="date"`, arrow/Home/End/PageUp/PageDown navigation, focus on open and return on close.
- [x] T3. Overlays — PhotoView (button trigger, dialog role, Escape, focus in/return), Tour (focus move + trap + Escape), AccountMenu (menu keyboard via the shared `menuKeyboardLogic`), ShapeSheet focus move.
- [x] T4. Table + Alert — row checkbox accessible names (optional `rowLabel` accessor, sensible default), Alert `role="alert"` for danger/warning (polite status otherwise).

## Acceptance criteria

- `pnpm check` and `pnpm build` green from repo root; batch-1 `it.todo`s for Tabs/Table resolved.
- Each fixed component has DOM tests (keyboard + ARIA) and passes axe.

## Routes

All tasks delegated to one writer, sequential, one commit per task.

## Delivery

One PR. Merge is the user's call.

## Progress / evidence

- Branch created from `9199361`.
- T1 (delegated writer): `KapiuaraTabs` gets stable tab ids (`useId` or new optional `idBase`), `aria-controls` only when `idBase` is set, new `KapiuaraTabPanel` (`role="tabpanel"`, `aria-labelledby`, `tabIndex=0`, inactive panels `hidden`) + `tabId`/`tabPanelId` helpers. `KapiuaraSegmented` is now `radiogroup`/`radio` + `aria-checked`, roving tabindex, arrows (wrap) + Home/End via `segmentedLogic.nextRadioIndex`. RED: 8 failing tests before implementation; GREEN: `pnpm --filter @kapiuara/ui check` green (921 tests, Tabs `it.todo` resolved). Commit `730c7cb`.
- T2 (delegated writer): new shared `KapiuaraCalendarGrid` used by `KapiuaraDatePicker` and `KapiuaraDateRangePicker`: `role="grid"` named by month, week rows (`display: contents`), `columnheader`s named with the full weekday, day `gridcell`s with full-date `aria-label` ("lunes 19 de octubre de 2026", built from `labels.months` + new `labels.weekdayNames`), `aria-selected`, `aria-current="date"`, roving tabindex. Keys: arrows ±1/±7, Home/End week start/end, PageUp/PageDown month, Shift+PageUp/PageDown year (pure `moveCalendarFocus` in `datePickerLogic.ts`), Enter/Space select, Escape closes and returns focus to the input (`useCalendarFocus`, without reopening). Opening with the toggle button or ArrowDown in the field focuses the selected day (or today); opening by focusing the field keeps focus there so typing still works. No disabled days exist (no min/max API), so `aria-disabled` is N/A. RED: 19 failing tests; GREEN: `pnpm --filter @kapiuara/ui check` green (942 tests). Commit `ffed72b`.
- T3 (delegated writer): shared pure focus helpers in `hooks/focusLogic.ts` (`focusableWithin`, `nextTrapIndex`, `trapTabKey`). `KapiuaraPhotoView`: thumbnail is a `<button aria-haspopup="dialog">` (new optional `label`/`labels.viewer`, default "Foto ampliada"), viewer is `role="dialog" aria-modal="true"`, takes focus on open, traps Tab, Escape closes, focus returns to the thumbnail (fly animation and reduced-motion fallback untouched). `KapiuaraTour`: modal dialog with `aria-describedby`, focused on every step, Tab trapped, focus restored to the element focused before opening (Escape, X or "Listo"). `KapiuaraAccountMenu`: named menu (`labels.menu`), first item focused on open, arrows/Home/End via `menuKeyboardLogic`, theme/font are `menuitemradio` in labelled groups, Escape or choosing an item closes and returns focus (optional `triggerRef`, default: element focused at open), Tab closes; new optional `id`. `KapiuaraShapeSheet`: sheet is a non-modal `role="dialog"` labelled by its title; focus moves to the first focusable in the body (or the sheet) and returns to the FAB on close via button/Escape (not on outside click); `inert` kept. RED: 16 failing DOM tests; GREEN: `pnpm --filter @kapiuara/ui check` green (967 tests). Commit `0ed279e`; follow-up `fix(ui)` so the `<button>` thumbnail does not stretch in flex cards (found in the headless visual check of the built demo: focus rings on PhotoView thumb, Segmented, date grid and AccountMenu look consistent).
- T4 (delegated writer): `KapiuaraTable` row checkboxes are named "Seleccionar {label}" from the new optional `rowLabel(row)` or, by default, the primitive value of the first visible column; otherwise "Seleccionar fila N" (absolute position, page offset included). New label key `selectRowNamed` ("Seleccionar"); `selectRow` keeps "Seleccionar fila" as the fallback prefix; select-all stays "Seleccionar todo". Pure `rowSelectLabel` in `tableLogic.ts`. `KapiuaraAlert`: `role="alert"` for `danger`, `role="status"` for info/success/warning (decision: inline warnings are usually contextual, not urgent), new optional `role` prop (`"alert" | "status" | "none"`) and exported `alertRole`. RED: 14 failing tests; GREEN: `pnpm --filter @kapiuara/ui check` green (980 tests, 0 todo: Table `it.todo` resolved). Commit `efe0333` (thumbnail fix: `850a964`).
- Native review approved (one lens, reliability). Advisory fixes in `42670ed`: `KapiuaraAccountMenu` Tab now moves focus to the trigger before closing so native Tab continues from there instead of landing on body (RED: focus fell back to the trigger instead of advancing; GREEN); `KapiuaraTour` gets a regression test showing that a parent re-render with inline `steps` keeps focus on "Siguiente" (it already passed on the base, since the active step is stable state; no source change needed). `pnpm check` green (982 tests).

## Next step

Open the PR (user's call); merge is the user's decision.
