# ds-forms

## Objective

Every form control of `@kapiuara/ui` speaks the same field contract, so a host (ucugestión first) can wire any of them to a form library and get labels, errors and native submission for free.

## Problem

- Only 6 inputs read `KapiuaraField` state (Input, Textarea, Select, DatePicker, DateRangePicker, Autocomplete).
- Checkbox, Switch, Slider, Segmented, Radio, Rating and FileUpload have no `invalid`/`aria-invalid` and no `onBlur`; Checkbox, Switch, Slider and Segmented have no `name`, so they never reach a native `FormData`.
- `odd/tasks/ui-forms-audit.md` left the `KapiuaraForm` validation API open.

## Decision on `KapiuaraForm`

No validation engine inside the DS. Validation belongs to the host (react-hook-form or plain state): a DS-owned engine would duplicate it, add API surface and clash with the zero-dependency rule. The DS guarantees the contract instead: every control takes `name`, `onBlur`, `ref` to the focusable element, `invalid`/`required` (directly or from `KapiuaraField`), and value inputs keep `onChange(value)`. The README documents the react-hook-form wiring (`register` for native wrappers, `Controller` for value inputs). Revisit only if two hosts need the same form-level behavior.

## Scope

- T1 Field contract on Checkbox, Switch, Radio (native wrappers): `name`, `onBlur`, `aria-invalid`/`aria-required`/`aria-describedby` from `KapiuaraField` context or props.
- T2 Field contract on Slider, Segmented, Rating, FileUpload (value inputs): same, plus native form participation (hidden input or native control carrying `name`/value) where the control is not a native input.
- T3 README "Formularios" section with react-hook-form wiring + update `ui-forms-audit.md` to close the open item with the decision above.

## Constraints

- Zero new runtime deps; no react-hook-form in dependencies (docs only).
- Existing props and behavior unchanged; `KapiuaraField` context wins only when the prop is absent (same precedence as the existing 6 inputs, `fieldControlProps`).

## Delivery

Single PR. Route: delegated writer (2+ non-trivial files).

## Checks

`pnpm check` and `pnpm build` from `kapiuara/`, green; DOM tests with `renderSuave` + axe for each touched control.

## Tasks

- [x] T1 native wrappers
- [x] T2 value inputs
- [x] T3 docs + close audit item
- [x] T4 `onBlur` + `name` on Select, DatePicker, DateRangePicker (closes the T3 follow-up)
- [x] T5 review advisories (outside-click blur only from the open calendar, Select mousedown guards, disabled date FormData, FileUpload early return, Segmented note)

## Progress / evidence

- T1 (delegated writer): commit `44fba42` `feat(ui): contrato de campo en checkbox, switch y radio`. New pure helper `nativeFieldProps` (fieldLogic) shared by `checkControl` and `KapiuaraSwitch`; new `invalid` prop. Radio does not take the field id (a group shares one field; it is named by its own `label`). RED: `fieldContract.test.tsx` 7 failed / 3 passed before the change; GREEN 10/10. `pnpm check` in `@kapiuara/ui`: 120 files, 1161 tests passed.
- T2 (delegated writer): commit `ca178c6` `feat(ui): contrato de campo en slider, segmentado, rating y carga de archivos`. Hidden `<input>` for Segmented/Rating, `name` on the native range (Slider) and on the file input (FileUpload, synced from state with `DataTransfer` when available; otherwise the host builds `FormData` from `onChange`). Segmented `onBlur` only when focus leaves the group. FileUpload: file input moved out of the `role="button"` zone (axe `nested-interactive`) and marked `hidden`; no `aria-required` there (not allowed on `role="button"`). RED: `fieldContract.test.tsx` 7 failed / 11 passed (Slider `name`/`onBlur` already worked through native passthrough); GREEN 18/18. `pnpm check` in `@kapiuara/ui`: 120 files, 1169 tests passed.
- T3 (delegated writer): commit `2895a54` `docs(ui): sección Formularios con el contrato de campo y react-hook-form`. README "Formularios" (contract, `KapiuaraField`, `register` for native wrappers, `Controller` for value inputs), `ui-forms-audit.md` open item closed pointing here, contract line in CLAUDE.md. Passive docs: no RED applicable. Final checks from `kapiuara/`: `pnpm check` green (`@kapiuara/ui` 120 files / 1169 tests, `@kapiuara/access` 5 / 40; 3 pre-existing lint warnings), `pnpm build` green.
- T4 (delegated writer): commit `3983661` `feat(ui): onBlur y name nativo en select y selectores de fecha`. `onBlur` fires only when focus leaves the control (pure `focusLeaves` in fieldLogic; Select checks wrapper + portaled menu, date pickers check the root). Date pickers blur the focused calendar element before an outside-click close, because unmounting a focused node fires no blur. DatePicker `name` moved from the text field to a hidden input serialized by `formDateValue` (`yyyy-mm-dd` / `hh:mm` / `yyyy-mm-ddThh:mm`, breaking: was `dd/mm/aaaa`); DateRangePicker sends `name.from` / `name.to`. Select already serialized its value (single / repeated for multiple). RED: `fieldContract.test.tsx` 5 failed / 19 passed (Select multiple `name` already worked); GREEN 24/24. `pnpm check` from `kapiuara/`: `@kapiuara/ui` 120 files / 1177 tests, `@kapiuara/access` 5 / 40, 3 pre-existing lint warnings.
- T5 (delegated writer): `fix(ui): foco del selector de fecha al cerrar y casos de la revisión`. Date pickers blur on outside mousedown only when the focused element is inside the open calendar (`popRef`); with the calendar closed the text input keeps focus. Verified (no code change needed) that KapiuaraSelect options, clear and chip buttons prevent mousedown. New tests: disabled date pickers submit nothing; FileUpload skips `DataTransfer` when list and input are empty. README notes Segmented always submits. RED: 2 failed / 27 passed (the two closed-calendar cases); GREEN 29/29. `pnpm check` from `kapiuara/`: `@kapiuara/ui` 1182 tests, `@kapiuara/access` 40, 3 pre-existing lint warnings.

## Follow-ups

- None open. (T3 follow-up on `onBlur` closed by T4.)
