# Adoption audit: what is still pending

Companion to `odd/tasks/adopcion.md` (specs S1–S23, tasks, log). This file lists only what is NOT done yet, so the work can be resumed without re-reading the audit. Delivered in PR #162 (branch `fix/adopcion`), merged into `main` as 75ab667 on 2026-11-06 with CI green (`check` and `visual`). No tag or release.

## Status at a glance

| Item | State |
|---|---|
| Block 1 (S1–S13: 11 bugs, Node loading, node16 types) | Done, verified independently |
| S14–S16 (`KapiRoot`, overlays per root, crushed shell content) | Done, verified independently |
| S19–S20 (Select auto-virtualisation, shared window listeners) | Done, verified independently |
| S21 (`\| undefined` on optional props, `readonly` collection props) | Done, verified; one type blocker found and corrected |
| S17 (no foreign package in `.d.ts`) | Done |
| S22 | Two of four warnings done (toast without container, overlay without any `.kapi` root) |
| S18 | Server-side filtering example done; component index pending |
| S22 (rest), S23 | Analysed, not implemented (see below) |
| Push and pull request | Done: PR #162 merged as 75ab667 |

Last local checks on the branch head (CI repeated them on the PR): `pnpm check` 4167 tests, 0 lint warnings; `pnpm build`; gestion `tsc --noEmit`; Docker visual regression 368 passed (four runs with the final RTL spec), no baseline changed.

## 1. Delivery

- Nothing pending: PR #162 is merged. New work starts from `main` on a new branch.
- No tag or release was made.

## 2. Decisions for the user

1. **Collection props are now `readonly` in the types.** Needed so `as const` arrays are accepted (S21). Cost: a wrapper that stores such a prop in a mutable-typed variable no longer compiles (`const items: KapiTabItem[] = props.items` → declare it `readonly KapiTabItem[]`). Same for `KapiSelectProps["options"]` and the return of `rowMenu`. gestion is not affected. Recommended: keep. Alternative: revert the `readonly` on props and lose `as const`.
2. **Nested collections stay mutable** (`children`, group `options`, submenu `items`, `commands`, `keywords`, section `items`, table action `items`). Making them `readonly` broke app code that only reads them (recursive walkers, flatten helpers), so it was reverted. Consequence: a deep `as const` (a tree or grouped options with nested literals) is still rejected, as before this branch. If deep `as const` is wanted, the non-breaking route is a separate input type for the prop (`readonly` all the way down) while the named item types stay mutable; callbacks must keep handing out the mutable type.
3. **Multi-select with thousands of selected values** is still slow because of the chips (10 000 options × 5 000 selected: mount ~960 ms in jsdom). Needs a "+N" collapse or chip virtualisation.
4. **Uncontrolled `KapiTable` selection keeps ids of deleted rows** (stale bulk count). The table cannot tell a deleted row from one that is filtered out or on another server page, so pruning needs a rule: prune only when the table owns all rows (no `dataset`, no server pagination), or leave it to the app.

## 3. Analysed, not implemented

### S18: README
- 35 exported components are absent from the README (`KapiCard`, `KapiStack`, `KapiGrid`, `KapiEmpty`, `KapiPopover`, `KapiProgress`, `KapiTag`…). Direction: a component index (one line per component, by category), generated or checked by a test so it cannot drift.
- Three snippets are pseudo-code (`render: …`, `…` inside a tag). Low priority.

### S22: silent misuse (dev warnings, warn once)
- Duplicate option values in `KapiSelect`/`KapiTabs`/`KapiSegmented`: two `aria-selected` options.
- `value` without `onChange` on `KapiSelect`/`KapiTabs`: silently read-only.
- Patterns to follow: `data/useRowKeyWarning.ts` (per instance) and the deferred checks in `overlays/dialogStore.ts`, `feedback/toastStore.ts` and `hooks/kapiRoot.ts` (once, checked on the next tick to avoid false positives).

### S23: minor defects — ALL FOUR MEASURED ON 2026-11-28, NONE STILL OPEN

Each one was checked against the code instead of being taken from this list. The list was stale on all four.

- ~~`KapiNumberStepper` accepts `Infinity`, `0x1F`, and `2.5` with `step={1}`.~~ **Fixed.** `numberStepLogic.ts` gates the text through `DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/` before `Number()`, which rejects `0x1F`, `0b101`, `Infinity` and `1e99`, then `Number.isFinite` as a second belt; `snapToStep` lands a typed `2.5` on the `step={1}` grid. The module's own comment records the old behaviour ("Antes sólo se descartaba `NaN`").
- ~~A native `<form>` reset does not reset `KapiSelect`.~~ **Fixed.** `KapiSelect.tsx:448` wires `useFormReset`, and `formReset.test.tsx` has the case "KapiSelect vuelve a vacío" plus the whole family and "un control CONTROLADO no se toca".
- ~~Two unscoped CSS rules: `[dir="rtl"]` / `[dir="ltr"]`.~~ **Not a defect: a measured, documented tradeoff.** The rules carry no `.kapi` prefix on purpose, because declaring the token on every element with `dir` lets INHERITANCE pick, which is the only thing that takes the nearest `dir`. Descendant scoping was tried and gives wrong results: two ancestors with different `dir` tie and the lower block wins, not the nearest. The price — a host element with `dir` gets a custom property that paints nothing — is declared as an explicit exception in `tokensSource.test.ts` (whose leak gate would otherwise flag it) and both directions are measured by `visual/rtl.spec.ts`. Scoping them would trade a property that paints nothing for wrong RTL rendering.
- ~~With a `name`, masked inputs submit the masked text.~~ **False.** Probed with a real `FormData`: `KapiCurrencyInput` sends `1234.5`, `KapiDniInput` sends `12345678` and `KapiCuitInput` sends `20123456789` — exactly what the README table promises. The mask lives on the visible `type="text"` input, which carries no `name`; the raw value travels in a sibling hidden input.

### From the block 2 verifier (advisories, present on the baseline too)
- In a bare `.kapi` (no `KapiShell`/`KapiRoot`), an overlay open on the first render portals to `<body>` first, because the root is not in the document yet; it then moves and reopens.
- `KapiSelect`: PageUp/PageDown do nothing; the virtualised menu's scroll geometry differs slightly from the full list (first visible row 59 vs 62 after the same `scrollTop`).
- Changing `dir` at runtime does not re-measure sliding indicators until a resize.
- Not probed: components inside an iframe, the tour with a dialog open on first render, `KapiShapeSheet`/`KapiPanelDivider` as direct children of the shell content.

## 4. Known limits left on purpose

- `KapiSelect` auto-virtualisation is not applied with `renderOption` or content-sized menus (`variant="chip"`, inside `KapiInputGroup`).
- `KapiTabs`/`KapiSegmented` still create one `ResizeObserver` per instance (`KapiChatThread` depends on observer delivery order).
- Server pagination with `total: 0`: the table no longer resets the page to 1 by itself, so the app must reset `page` when a filter changes.
- `KapiTable` without `keyField` on rows with no `id` still selects every row on one click; there is a dev warning, the types do not force `keyField`.
- Behaviour changes shipped in this branch (all in the CHANGELOG): `KapiSelect` shows the raw value when it has no known option; `KapiCurrencyInput` accepts a leading `-`; an open date-picker calendar consumes Escape; a `KapiCard` that relied on shrinking inside the shell content now needs `flex: 1`; `deriveTheme` returns `--kapi-*` keys typed with a template string; `kapiToast` without a container and an overlay without any `.kapi` root warn once.
- Not covered by the audit at all: Firefox and Safari, React 18, Jest/webpack/Remix consumers, shadow DOM, hydration checks, memory.

## 5. Visual regression notes

- The RTL spec opens the demo with `?dir=rtl` (RTL from the first render). Do not go back to setting `dir` after load: it left Chromium raster residue and failed intermittently.
- Do not run `pnpm check` or other heavy work while `sh visual/run.sh` runs: under CPU load `captureContent` can grow the viewport twice and produce a taller capture (815 → 830 px), and a `--update` in that state writes a wrong baseline.

## 6. gestion (consumer app, untouched)

Suggested migrations, none applied:
- `AppRail.tsx`: account trigger uses internal classes → `KapiRailAccount`.
- `variant="primary"` at `LicenciasFilters.tsx:54` and `NuevaSolicitudModal.tsx:107` → `tone` + `variant`.
- `KapiAlert variant="warning"` at `NuevaSolicitudModal.tsx:188` → `tone`.
- `danger: true` at `LicenciasPage.tsx:76` → `tone: "danger"`.
- Candidates for the new APIs: `allOption` in `LicenciasFilters`, `useFieldErrors` in `NuevaSolicitudModal`, `breadcrumbs` in `PageTitle`.
- Reset `page` on filter change in `LicenciasPage` (see the `total: 0` note above).

## 7. Housekeeping

- Security reminder from the earlier session: revoke the GitHub PATs and the npm token, and change the sudo password.

## How to resume

1. Read `odd/tasks/adopcion.md` until `## Log`, then this file.
2. `git log --oneline 926b196..75ab667` shows what was delivered.
3. Suggested order: section 2 decisions → S22 rest → S23 → S18 component index.
