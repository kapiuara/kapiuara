# Feature: API normalization before 1.0 (batch 5 of the full roadmap)

## Objective

Make the `@kapiuara/ui` public API consistent before the first consumer (ucugestión) adopts it.

- `ref` as a prop (React 19).
- Native prop passthrough on every component.
- Native-style booleans.
- English identifiers.
- A typed Select `onChange`.
- Named exports only.

## Problem / why (explorer audit 2026-10-19)

- 8 input components use `forwardRef`, while Select, DatePicker, Autocomplete and MaskedInput already take `ref` as a prop.
- 15 components accept no `className`. About 30 more accept `className` but no rest props.
- Select uses `isMulti`, `isSearchable`, `isClearable`, `isDisabled` and `isLoading`, and Table uses `isLoading`. The rest of the package uses `disabled`, `multiple` and `clearable`.
- Some public identifiers are in Spanish:
  - DatePicker `tipo`, with values `"fecha" | "hora"`.
  - Confirm `variante` (also in `UnsavedGuardDialogProps`).
  - Loading `mensaje`.
- Select `onChange(value: string | string[] | null)` forces casts at 9 demo call sites.
- 71 files have an `export default` that nobody imports.

## Scope / constraints

- Branch `refactor/api-normalization` from `main` (`3b6866b`).
- **Rename outright, with no deprecated aliases.** The package is private at 0.0.0 and nothing outside `packages/ui` imports it, so TypeScript flags every call site. Record the breaking changes in a new `packages/ui/CHANGELOG.md` under "Unreleased — Breaking (pre-1.0)".
- Behavior is unchanged apart from the API surface. No runtime deps. Enforce "no default exports" with ESLint's core `no-restricted-syntax` rule, not a new plugin.

## Tasks

- [x] T1. Remove every `export default` in `src/` and add the ESLint rule. Rename the Select and Table booleans (`multiple`, `searchable`, `clearable`, `disabled`, `loading`) and update their call sites.
- [x] T2. English identifiers: DatePicker `mode` (`"date" | "time" | "datetime"`, with type `KapiuaraDatePickerMode`), Confirm and UnsavedGuard `variant`, Loading `message`. Type Select's `onChange` as a union keyed on `multiple`, drop the demo casts, and document the onChange convention in CLAUDE.md.
- [x] T3. Replace `forwardRef` with a `ref` prop in the 8 input components; keep the overloads on KapiuaraInput.
- [x] T4. Native passthrough: the 15 components with no `className` get `className`/`style`/`id` (and rest props when the root is a plain element). The display and feedback components that only take `className` get full rest props. Add a type-level test or a DOM test for the passthrough.

## Acceptance criteria

- `pnpm check` and `pnpm build` are green.
- No `forwardRef` or `export default` is left in `src/`. No `is*` public booleans and no Spanish public identifiers remain.
- Demo code has no Select casts, and the CHANGELOG lists every breaking rename.

## Routes

Everything goes to one delegated writer, sequentially, one commit per task. The explorer map is in the scratchpad at `api-map.md`.

## Delivery

Estimated at about 600–800 lines, over the ~400 guideline. Strategy: one PR with one commit per task. The user is away and asked not to be asked, so the chained-PR question is skipped; the per-task commits keep the PR reviewable. Merge is pre-authorized after green CI and an approved review.

## Progress / evidence

- Branch created from `3b6866b`.
- T1 (delegated writer): 71 `export default` removed via script; `no-restricted-syntax` (`ExportDefaultDeclaration` + `export { x as default }`) scoped to `src/**` in `packages/ui/eslint.config.js`, verified with an eslint stdin probe (error on a default export). Select `multiple`/`searchable`/`clearable`/`disabled`/`loading`, Table `loading`; call sites in Table, Pagination, TableFilter, tests and demo updated. New `packages/ui/CHANGELOG.md`. Test-first exception: pure renames, the existing tests renamed to the new props are the proof. `pnpm check`: green (1036 tests, 3 pre-existing lint warnings).
- T1 commit `c3917e2`.
- T2 (delegated writer): DatePicker `mode` (`date`/`time`/`datetime`, `KapiuaraDatePickerMode`), Confirm and `UnsavedGuardDialogProps` `variant`, Loading `message`. `KapiuaraSelectProps<T, V>` is a union keyed on `multiple` (`KapiuaraSelectSingleProps` / `KapiuaraSelectMultiProps`); the 8 demo casts and the `typeof v === "string"` guards in Table, Pagination and TableFilter are gone. RED: `KapiuaraSelect.types.test.tsx` failed `tsc --noEmit` (7 errors: wrong `onChange` types, unused `@ts-expect-error`); GREEN after the union. Other renames: existing tests renamed are the proof. onChange and naming conventions in CLAUDE.md, CHANGELOG updated. `pnpm check`: green (1041 tests).
- T2 commit `e2967eb`.
- T3 (delegated writer): `forwardRef` removed from KapiuaraButton, KapiuaraIconButton, KapiuaraInput (overloads kept, now without `RefAttributes`), KapiuaraTextarea, KapiuaraSwitch, KapiuaraSlider, KapiuaraCheckCard and `checkControl` (Checkbox/Radio); `ref?: Ref<…>` declared in each props type. Test-first exception: refs already worked through `forwardRef`, so no meaningful RED; new `refProp.test.tsx` (object and callback refs, input/textarea/adorned) guards the migration. KapiuaraMenuButton, KapiuaraMaskedInput and PopoversDemo compile unchanged. `pnpm check`: green (1044 tests); `pnpm build`: green.
- T3 commit `c41c36e`.
- T4 (delegated writer): new `components/rootProps.ts` (`KapiuaraRootProps`, `joinClasses`). Full rest (spread before owned props, owned role/ARIA/handlers omitted from the native type) on Annotation, DescriptionList, Timeline, Alert, BulkBar, Countdown, Progress, UnsavedBar, Skeleton, OfflineBanner, Segmented, Rail, CollapsiblePanel, Wizard and Dropdown. `className`/`style`/`id` on the visible surface (documented in JSDoc) for Fab, ToastContainer, Tour, AccountMenu, ContextSlot, ContextPanel, Confirm (KapiuaraModal gained `id`), ContextMenu, Loading, MenuButton, PhotoView, ShapeSheet and Tooltip. RED: `passthrough.test.tsx` failed 6 of 7 before the change (the display/feedback case was written after those components, so it was already green); GREEN 7/7 after. `pnpm check`: green (1052 tests); `pnpm build`: green.

- T4 commit `ff6369c`.
- Review: the whole branch exceeded the native review context budget, so it was reviewed as 4 per-commit native reviews (`c3917e2`, `e2967eb`, `c41c36e`, `ff6369c`), all approved. Their advisory findings were fixed afterwards (delegated writer, test-first):
  - `06733cf` fix: KapiuaraDatePicker default `date` placeholder back to `dd/mm/aaaa` (was `dd//mm/aaaa`); `aria-label` omitted from the native type of Annotation, Countdown, BulkBar, UnsavedBar and Progress (component owns the name); Annotation composes the consumer `aria-describedby` with the popover id and writes `aria-label` only when `ariaLabel` is set. RED: 5 DOM tests failed (date/default placeholder, Annotation describedby in span and button) plus 2 unused `@ts-expect-error` in tsc; GREEN after. Note: hyphenated JSX attributes bypass `Omit`, so the type tests use object literals.
  - `60eeece` test: Select `multiple`/`clearable`/`disabled`/`loading`, Table `loading` (5 and 0 rows), callback ref on adorned KapiuaraInput (null on unmount), passthrough for the 16 remaining components. Every JSDoc precedence promise held (Tour, ContextMenu, ContextPanel, ShapeSheet, Fab, Skeleton), so no production change was needed there.
  - `pnpm check`: green (1088 tests, 3 pre-existing lint warnings); `pnpm build`: green.

## Next step

All four tasks and the review fixes are done. Next: push and open the PR (user decisions).
