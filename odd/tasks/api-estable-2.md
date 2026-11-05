Objective: second hardening pass before migrating apps (findings of the post-merge analysis, 2026-11-05), so screens written from now on don't need rework.
Branch: feat/pulido (then one branch per block) · Delivery: one PR per block, merged on green CI, no reviewers · Runner: vitest (`pnpm check -- --maxWorkers=2`), `pnpm build`, visual regression in Docker when CSS/demo changes, independent verifier per block.
Policy (same as api-estable): renames never break — new canonical name, old one `@deprecated` alias until 1.0. No tag or release.

## Specs

User authorization (L1) delegates the decisions; each S# is a finding of the analysis with its chosen direction.

- S0 (done, b2362d3): `closeButton` and `dismissible` on Modal/SplitModal/Offcanvas/CanvasForm (the user's "modal que solo se cierre con un botón").
- S1 (B): `label` means three things on form controls. Canonical: `label`/`help` on every form control wraps it in KapiField (as Input/Textarea do); the chip prefix of Select/DatePicker/DateRangePicker becomes `chipLabel` (old `label` in chip mode = deprecated alias).
- S2 (B): KapiButton `variant` mixes color and shape (18 values). Canonical: `tone` (KapiTone subset) + `variant` (`solid|outline|tonal|ghost|link` as applicable), old combined values resolved by value as deprecated aliases.
- S3 (B): menu items and table actions use `danger: boolean`. Canonical: `tone` (danger at least); `danger` deprecated alias.
- S4 (B): six names for empty/loading text and three for debounce. Canonical: `emptyMessage`/`loadingMessage` (ReactNode) and `loadDelay`; old names deprecated aliases.
- S5 (B): `.kapi-subtitle` only exists in demo CSS (gestion headings lose styling). Move to the library typography.
- S6 (B/S): toast API: object form with title/description, `duration: null` persistent (today `Infinity` closes at once), `update(id)`, `promise()`, pause on hover/focus, assertive announcement for danger.
- S7 (S): KapiTable client-side pagination mode (sort, slice, clamp, reset on filter change).
- S8 (S): KapiMenuButton `size`, `disabled`, `open`/`defaultOpen`/`onOpenChange`, icon-only trigger, hide chevron; no `stopPropagation` Escape.
- S9 (S): account trigger in the rail without internal classes (`KapiRail` account slot or `KapiRailAccount`).
- S10 (S): KapiSwitch `label`.
- S11 (S): `readOnly` contract on custom controls; `disabled` per item and whole for Tabs/Segmented/FilterChips; `size` on Tabs/Segmented.
- S12 (S): remaining hand-written dismiss/Escape/focus-return (ContextMenu, Columnas panel, AccountMenu, MenuButton, useNativeDialog) → `useDismiss` + one internal `useFocusReturn`.
- S13 (S): list keyboard navigation duplicated ~8 times + 3 typeahead matchers → one engine (`nextEnabledIndex` + `logicalArrowKey`), one typeahead.
- S14 (S): two direction sources (provider `dir` vs DOM `[dir]`) → one.
- S15 (S, perf): KapiTextarea autosize layout on every render.
- S16 (S, perf): KapiTable row memo defeated by inline consumer props → latest-value refs.
- S17 (S): deprecations invisible to apps → `@typescript-eslint/no-deprecated` in the library lint (and a documented recipe for apps); mark `resolveOpen`/`resolveCollapsed` deprecated.
- S18 (S): 467 runtime exports; pure helpers "exportadas para testear" couple apps to internals → classify and mark internal ones `@deprecated` (not removed) with the public replacement.
- S19 (S): test gaps (EventCalendar render+axe, Toolbar/SelectMenu/CalendarGrid, axe on display components, hooks never called in tests).
- S20 (S): KapiAlert `icon` and dismissible `onClose`; `joinClasses`.
- S21 (C): Select `renderOption(opt, ctx)` context, `renderValue`; consistent naming with Tree `renderLabel`.
- S22 (C): KapiTable static imports of toolbar/bulkbar/menus when unused.
- S23 (C): stale docs (menuKeyboardLogic Dropdown mention, Tabs/Segmented locale JSDoc, Autocomplete English JSDoc), KapiField memo on `label` node.
- S24 (C/S): absorb gestion patterns: PageHeader breadcrumbs, submitted/touched errors helper, placeholder "Todas" option.

## Tasks

Block 1 (PR A, API decisions): T1 S5+S6 · T2 S2+S3 · T3 S1+S4+S10+S11 · T4 S7 · T5 S8+S9+S20+S21
Block 2 (PR B, internals): T6 S12+S13+S14 · T7 S15+S16+S22 · T8 S17+S18+S23 · T9 S19 · T10 S24
Route: one bounded writer per task, sequential (limited RAM).

- T0 S0 — done b2362d3
- T1 S5 S6 — done (commit "feat(ui): toasts…") · delegated writer · RED: 25 failing (8 toastStore, 16 KapiToastContainer, 1 cssUsage primitive `kapi-subtitle`) · GREEN: `pnpm check` 320 files / 3757 tests, `pnpm build` ok
- T2 S2 S3 — done (commit "feat(ui): KapiButton tone…") · delegated writer · RED: `toneButtons.test.tsx` 40 failing / 5 passing (helper, buttonClasses per old value, DOM Button/MenuButton, menuItemClass, ContextMenu, Table toolbarActions) · GREEN: `pnpm check` 321 files / 3802 tests, `pnpm build` ok
- T3 S1 S4 S10 S11 — done (commit 9daf3bf: S1 S4 S10 + S11 readOnly and Segmented `disabled`/`size`; S11 closed uncommitted: Tabs `disabled`+`size` (`KapiTabsSize`), FilterChips `disabled`; RED `navigation/disabledSize.test.tsx` 8 failing / 4 passing) · delegated writer · RED: `fieldApi.test.tsx` 26 failing / 2 passing (previous behavior: chip `label` alias, Switch without label) + `KapiTableFilter.test.tsx` `loadDelay` 1 failing, run against a HEAD copy · GREEN: `pnpm check` 322 files / 3831 tests, `pnpm build` ok
- T4 S7 — done (uncommitted) · delegated writer · RED: `tablePaginationLogic.test.ts` (module missing) + `KapiTable.clientPagination.test.tsx` 7 failing / 1 passing (server mode unchanged) · GREEN: see L6
- T5 S8 S9 S20 S21 — pending
- T6 S12 S13 S14 — pending
- T7 S15 S16 S22 — pending
- T8 S17 S18 S23 — pending
- T9 S19 — pending
- T10 S24 — pending

## Log

- L1 (2026-11-05) "ahora me tengo qeu ir hace t odo compleot yo te dejo acargo termian lo qeu teniamso pendeitne los mr o ticket mergrealso vos no pongas a nadie como reviosr asi no nso trabamos en eso te dejo acrago temrian y seugi octpaizamdo ajsutado y ahcer todo apra reatne poder usarl oy no necral leugo miels de cmabios op roturas por eso completo full dejalo srugi annzali qeu cxmabiar emrerj orpeitmizar co nmcuah carga como todo esto asi qeuda bien todo"
- L2 Spot-checked: `.kapi-subtitle` only in demo/demo.css:80; `setTimeout(dismiss, duration)` with `Infinity` fires immediately (toastStore.ts:104).
- L3 (T1) S5: `.kapi-subtitle` moved to base `kapi.css` next to `.kapi-title` (public primitive in `cssUsage`); base 104.113 B > 104.000, ceiling raised to 104.200 (documented in `cssRules.test.ts`). Other demo-only `kapi-*` classes are demo-screen styles (`demoScreens.css`) or `.kapi-chip` (demo counter; nav uses `KapiNavBadge`), not library API: left in demo. S6: store gains `show`/`update`/`promise`/`pause`/`resume`; `null`/`Infinity`/>2^31−1 = persistent; danger toasts render in a stable nested `aria-live="assertive"` group at the top of the polite region (no `role="alert"`, no double announcement). Demo "Toasts y alertas" gained a card: visual baseline for that page needs regeneration in Docker.
- L4 (T2) S2: `KapiButton`/`KapiMenuButton` take `tone` (`KapiButtonTone` = `KapiTone`) + `variant` (`KapiButtonAppearance` = `solid|outline|tonal|ghost`; no `link` value existed). Old combined values resolved by value in `resolveButtonLook` (`tone.ts`), `tone` wins; `variant="tonal"` alone stays primary. Class map in `buttonLookModifier`: same classes for every old value except old `tonal` → `kapi-btn--tonal-primary` (identical declarations; `.kapi-btn--tonal` kept in base). Missing combos (outline-info, tonal-info/neutral, ghost-<tone>) added in co-located `inputs/KapiButton.css` (base CSS budget untouched). S3: `tone?: KapiMenuItemTone` (`"danger"` only: the CSS draws one color and `primary` would collide with `is-current`) on `KapiMenuItem` and `KapiTableActionItem`; `danger: true` deprecated alias via `resolveMenuItemTone`. All src/demo uses moved to canonical names; demo button labels unchanged so visual baselines should not move.
- L5 (T3) S1 S4 S10 S11, 2026-11-05: one shared helper `useOwnField` (internal, `components/inputs/ownField.tsx`) wraps a control in `KapiField` with `label`/`help`; Input, Textarea, Autocomplete and NumberStepper moved onto it unchanged, and Select, DatePicker, DateRangePicker, TagInput, Rating, Segmented gained `label`/`help`/`fieldClassName`. `fieldContextValue` builds the field context for both `KapiField` and `useOwnField`. Slider and Checklist keep their own title in `label` (slider shares the row with `showValue`; checklist is an uppercase caption: not visually identical to a field label) and gain `help`. Decision: pickers gain `variant: "field" | "chip"` because a bare `label` already meant "chip" there (never break); without `variant` the old rule holds, so a field-labelled picker needs `variant="field"` until 1.0. `chipLabel` canonical, chip `label` alias. S4 canonical `emptyMessage`/`loadingMessage`/`loadDelay` with `??` precedence (ChatList uses `!== undefined` so `emptyMessage={null}` still hides). S10 Switch `label` renders `<label class="kapi-switchfield"><span class="kapi-switch">…</span>text</label>`; unchanged markup without label. S11 `resolveReadOnly` in fieldLogic + `KapiField readOnly` context; Segmented `nextRadioIndex` now delegates to `nextEnabledIndex`. Side fix: `KapiField` context memo keyed on `label != null`, not the node (S23 item). Diff reached ~950 changed lines, so Tabs `disabled`+`size` and FilterChips `disabled` stay open for the next unit.
- L6 (T3 close + T4) S11: `KapiTabs` gains `disabled` (whole + per item) and `size` (`KapiTabsSize` = "sm"|"md", same values as Segmented `sm`); `KapiFilterChips` gains `disabled` (whole + per item). `nextTabId`/`nextChipIndex`/`activeChipIndex` take an optional `isDisabled` and delegate to `nextEnabledIndex`; a disabled active option hands the tab stop to the first enabled one (side effect: a `value` not among the tabs now leaves the first tab tabbable instead of none). CSS in co-located `navigation.css`/`KapiFilterChips.css`. README: stale "KapiSegmented (no tiene `disabled`)" FormData row corrected (the hidden input still submits when disabled). S7: `pagination={{ mode: "client", page?, defaultPage?, onPageChange?, pageSize?, defaultPageSize? (10), onPageSizeChange?, pageSizeOptions?, showEdges? }}` (`KapiTableClientPagination`); server type unchanged plus optional `mode?: "server"`; both types now exported. Pipeline filter → sort → `clientPage` (internal `tablePaginationLogic.ts`, reuses `computePagination`). Page resets to 1 on filter (text/column) change, computed in the same render (no flash of the old page) and confirmed in an effect; clamps when rows shrink (not while `loading`, so `defaultPage` survives the first fetch); page size change → page 1. Rows identity alone does not reset (a refetch or row edit keeps the page; clamp covers shrink); external search controls `page`. "Seleccionar todo" = visible page (same as server mode; `dataset` for all); CSV exports all filtered+sorted rows; `KapiTableContext.rows` = visible page. Demo: second table in DataDemo «Paginación» tab (not in a captured visual baseline as far as the screenshot names show).
