Objective: fix what the adoption audit (2026-11-06, three read-only agents on main 926b196) found, so `@kapiuara/ui` can be integrated into several systems without bugs or surprises.
Branch: fix/adopcion (local; no GitHub token in this session, so no push/PR) · Delivery: work-unit commits, block 1 first · Runner: vitest (`pnpm check -- --maxWorkers=2`), `pnpm build`, visual regression in Docker when CSS/demo changes.
Policy: no breaking changes (new behaviour is a fix or additive); no tag or release.

## Specs

Each S# is an audit finding (reproduced by the agents; S12–S13 re-checked by the parent). Fix direction is the audit's unless noted.

Block 1 (authorized in L2: "los bugs y los dos problemas de integración que verifiqué")

- S1: KapiTable server pagination / KapiPagination: with `total: 0` while loading the clamp calls `onPageChange(1)`, so the user never leaves page 1 and a deep-linked page is lost (`KapiTable.tsx:586-592`, `KapiPagination.tsx:79-81`). Do not notify a clamp while `total` is 0 (nothing to clamp against) or while the table is `loading`.
- S2: a dialog rendered as a React child of another dialog: Escape closes both (`useNativeDialog.ts:99`, `onCancel` bubbles through the React tree). Ignore `cancel`/`close` events whose target is not the dialog itself.
- S3: KapiDatePicker / KapiDateRangePicker: Escape in the text field with the calendar open also closes the parent modal/offcanvas (`KapiDatePicker.tsx:306`, `KapiDateRangePicker.tsx:348`). Close only the calendar (same contract as KapiSelect).
- S4: KapiDatePicker (and range): typed `1205202` commits year 202 (`datePickerLogic.ts:435`, `\d{2,4}`). Accept only 2 or 4 year digits; otherwise restore like any invalid text.
- S5: KapiDatePicker `mode="date"`: "Hoy" emits the current time of day and blur re-emits midnight (`KapiDatePicker.tsx:383`). Emit once, at start of day when the mode has no time.
- S6: KapiSelect whose value is not in the known options (async `loadOptions` with a preset value, or a sync value missing from `options`): shows the placeholder and no clear button although the hidden input submits the value (`useSelectSource.ts:98`, `KapiSelect.tsx:817`). The control must not look empty: `hasValue` follows the value, and the raw value is shown until its label is known.
- S7: `useHotkey("/")` / `"?"` never fire on layouts where the character needs Shift (`hotkeyLogic.ts:65`). Ignore `shiftKey` when the combo key is a single non-letter character and the combo does not name `shift`.
- S8: `kapiToast.promise`: if the loading toast was closed or evicted, the success/error result is lost (`toastStore.ts:204-206`). Show a fresh toast when the id no longer exists.
- S9: KapiCurrencyInput: a negative value loses its sign on blur (`KapiMaskedInput.tsx:230`, `maskLogic.ts:76`). Keep the sign.
- S10: KapiDatePicker with an Invalid Date `value` throws "Too many re-renders" (`KapiDatePicker.tsx:207-211`, NaN key). Treat an invalid date as `null`.
- S11: KapiTable `selectable` without `keyField` on rows that have no `id`: one click selects every row (`KapiTable.tsx:138`, default `"id"`). Dev-only warning when row keys are missing or duplicated (types unchanged: requiring `keyField` would break existing callers).
- S12: Node cannot load the package: `import("@kapiuara/ui")` → `ERR_UNKNOWN_FILE_EXTENSION` for `dist/css/none.css` (`package.json` `imports` `#kapi-css/*` default, `scripts/css-modules.mjs:14`). Breaks Vite SSR with default externals and consumer vitest. The default (no `kapi-css` condition) target must be loadable by Node.
- S13: types unusable under `moduleResolution: node16`/`nodenext`: `dist/index.d.ts` re-exports without extensions (129 × TS2305). Emitted declarations must resolve under node16/nodenext as well as bundler.

Block 2 (under the standing delegation; after block 1)

- S14: `.kapi` is both token scope and app-shell layout (`kapi.css:120-125`, `shell.css:8-10`); it cannot wrap a few components in an existing page. Provide and document an embed root.
- S15: two `.kapi` roots: modal/toasts mount in the first root (`kapiRoot.ts:19-31`). Document `KapiPortalRootProvider` for multi-root pages; resolve the nearest root when possible.
- S16: direct children of the KapiShell content area get crushed when content overflows (`kapi.css:370-379`: Tabs 8px, Accordion 0px).
- S17: `.d.ts` hygiene: `@kapiuara/tokens` import leaks into `dist/hooks/themeDeriveLogic.d.ts`; CSS imports inside `.d.ts`.
- S18: README: SSR/Node notes, RSC claim about class helpers (28 helpers live in `"use client"` modules), snippets that do not compile (L550, L1420), server-side filtering example, component index (35 components absent).
- S19 (perf): KapiSelect without `virtual` mounts every option (10 000 options: open 815 ms vs 5 ms); auto-virtualise above a threshold; O(options × selected) lookups → Set.
- S20 (perf): KapiTabs/KapiSegmented register per-instance un-throttled window listeners (`useSlidingIndicator.ts:92-95`, `useScrollEdges.ts:96-98`); closed KapiDatePicker stays in the dismiss stack; two un-memoised context values (`KapiContextPanel.tsx:428-434`, `KapiOffcanvasStack.tsx:133`).
- S21 (DX): ~450 optional props without `| undefined` (TS2375 when forwarding under `exactOptionalPropertyTypes`); 9 collection props reject `readonly` arrays.
- S22 (DX): silent misuse → dev-only warn-once (`kapiToast` without container, overlay outside `.kapi`, duplicate option values).
- S23: minor: KapiNumberStepper accepts `Infinity`/`0x1F`/non-step values; uncontrolled table selection keeps ids of deleted rows; native form reset does not reset KapiSelect; unscoped `[dir]` rules; `./package.json` export.

## Tasks

- [x] T1 · S1 · inline · abce4bb (RED 4/5 → GREEN)
- [x] T2 · S2, S3 · inline · c4ac1d1 (RED 3/3 → GREEN)
- [x] T3 · S4, S5, S10 · inline · c4ac1d1 (RED 6/7 → GREEN)
- [x] T4 · S6 · inline · c2edc99 (RED from the audit run; GREEN 7/7)
- [x] T5 · S7, S8, S9 · inline · 0318fed (RED 7 → GREEN)
- [x] T6 · S11 · inline · 0817d59 (RED 2/4 → GREEN)
- [x] T7 · S12, S13 · inline · fae7eb1 (node import + node16/nodenext tsc verified in the scratch consumer)
- [x] T8 · block 1 gate · `pnpm check -- --maxWorkers=2` 4071 tests, 0 lint warnings; `pnpm build` (fix-dts + check-node-import); gestion `tsc --noEmit` OK
- [x] T9 · S14, S15, S16 · delegated (one bounded writer; context backstop) · 27a60cb + ca96008 (gate 4096 tests, build, gestion tsc; Docker visual 367/368, the one diff is the props reference counter, baseline regenerated in Docker)
- [ ] T10 · S17, S18 · · 
- [x] T11 · S19, S20 · delegated (one bounded writer; context backstop) · 2d1a27f + rtl spec wait (gate 4144 tests, build, gestion tsc, Docker visual 368 passed)
- [ ] T12 · S21 · ·
- [ ] T13 · S22, S23 · ·
- [ ] T14 · block 2 gate + Docker visual + verifier ·

Route evidence: each fix is a small independent change (<100 lines), so they run inline one after another; no parallel writers.

## Log

- L1 (user, 2026-11-06, verbatim): "cambie de modelo . analazi si la lbira esta bien es logica rapida imepele dinaimca y peremte itnegrase en varios istmeas ahora asi como esta. debe quedar bien sin ubg iptioza usable comoda facil"
- L2 (user, 2026-11-06, verbatim, answering "¿Arranco a corregir, empezando por los bugs y los dos problemas de integración que verifiqué? Sería en una rama local con commits, porque sin token no puedo pushear."): "si dlae"
- L3: audit evidence: reproduction tests in the agents' scratch (`findings.test.tsx`, bug hunt); parent spot-checked S1, S2 (code), S12 (`node -e import` → ERR_UNKNOWN_FILE_EXTENSION), S13 (`dist/index.d.ts` extensionless).
- L4 (2026-11-06): block 1 done. Decisions: S6 shows the raw value as fallback label except while `loading` (keeps the placeholder), documented way to get the label up front is passing the option in `options`. S9: sign-aware mask/parse, so a negative amount can also be typed (leading `-`). S3: the field consumes Escape while the calendar is open (same contract as KapiSelect); KapiFacetedSearch moved its date Escape handler to capture to keep cancelling with one Escape (regression caught by the suite). S11: dev warning only, types unchanged. S12: `#kapi-css/*` default is `dist/css/none.js` (empty ES module). S13 + part of S17: `scripts/fix-dts.mjs` adds `.js`/`/index.js` to relative specifiers and strips CSS imports from `.d.ts`; `scripts/check-node-import.mjs` guards Node loading. Scratch consumer: node16/nodenext 129 errors → 2 (the two README snippet errors of S18), consumer vitest without inlining passes, both CSS modes same size as before (224.22 / 110.78 kB). Also fixed the old lint warning in `ssrHydration.test.tsx`.
- L5: pending: Docker visual regression for block 1; push/PR (no token); block 2 (S14–S23).
- L6 (2026-11-06): Docker visual regression for block 1: 368 passed. Independent verifier (baseline 926b196 vs fix/adopcion, real Chrome + jsdom differential): S1–S5, S7–S13 PASS; S6 PARTIAL with one blocker: `KapiSelect value=""` lost its placeholder and gained a clear button (`withUnknownValues` treated "" as an unknown value). Corrected: the empty string is "no value" (RED 2 → GREEN). Also from its advisories: `useHotkey("space")` keeps requiring the exact Shift; CHANGELOG states that `renderValue` gets a fallback option without `data` and that the date facet's Escape no longer reaches ancestors. Advisories left as-is: with `total: 0` the page is not reset when a filter empties the list (parents reset the page on filter change, as S1 asks); the `.d.ts` rewriter would also touch a resolvable `from "./x"` inside a comment (none in dist; the build check lists unresolved ones). Recheck of the blocker: focused tests + full gate.
- L7 (2026-11-06): block 2 started. Decisions for T9: S14 = new `KapiRoot` component (`.kapi.kapi--embed`, co-located CSS, same theme wiring as KapiShell, no layout); S15 = `KapiRoot` (and KapiShell if it does not already) provides `KapiPortalRootProvider` with its own element; S16 = component-level fix for scroll-container children crushed inside `.kapi-content`, no blanket `flex-shrink: 0`. One writer at a time (standing constraint), parent owns git and the Docker visual run.
- L8 (2026-11-06): T9 done by one writer (RED/GREEN per rule, Chrome measurements: Tabs 8→40 px, Accordion 2→145, Card 36→667; fill patterns unchanged). Parent follow-up ca96008: `useNativeDialog` reopens when the dialog node changes (a dialog open on the first render was lost once its portal root changed; pre-existing, made immediate by the root provider; RED 2/3 → GREEN). Left as advisories: `KapiShapeSheet` and `KapiPanelDivider` still shrink as direct children of `.kapi-content` (not a normal placement). README (S18, partial): two snippets fixed (`as const`, `keyField`), RSC note corrected, Node/SSR note added; pending: server-side filtering example and component index.
- L9 (2026-11-06): T11 done by one writer. Auto-virtualise above 200 rows unless `renderOption`, a content-sized menu (chip, `KapiInputGroup`) or `virtual={false}`; Set lookups; memoised rows; `onViewportChange` hub (one listener set per window, `events: "resize"`); pickers subscribe to outside press only while open; two context values memoised. jsdom: select 10 000 open 648 → 9 ms, 200 Tabs 600 window listeners → 2, pointerdown with 200 closed pickers 0.445 → 0.007 ms. Per-instance ResizeObservers kept (ChatThread ordering). Not done: multi-select with thousands of chips still slow (chip rendering). Visual: `rtl · data/graficos` differed by 2 px; bisected in Docker to `useSlidingIndicator` re-measuring one frame later after a window resize; steady state identical (368 passed waiting four frames), so the RTL spec now waits four frames. No baseline changed.
