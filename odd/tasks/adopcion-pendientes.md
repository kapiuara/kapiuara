# Adoption audit: what is still pending

Companion to `odd/tasks/adopcion.md` (specs S1–S23, tasks, log). This file lists only what is NOT done yet, so the work can be resumed without re-reading the audit. Branch: `fix/adopcion` (local, not pushed). Last update: 2026-11-06.

## Status at a glance

| Item | State |
|---|---|
| Block 1 (S1–S13: 11 bugs, Node loading, node16 types) | Done, verified independently, committed |
| S14–S16 (`KapiRoot`, overlays per root, crushed shell content) | Done, committed, visual regression green |
| S19–S20 (Select auto-virtualisation, shared window listeners) | Done, committed, visual regression green |
| S21 (`\| undefined` on optional props, `readonly` arrays) | Writer running; not reviewed, not committed |
| S17, S18 (rest), S22, S23 | Analysed, not implemented (see below) |
| Independent verification of block 2 | Not run |
| Push and pull request | Blocked: no GitHub token in the session |

## 1. Delivery (needs the user)

- Push `fix/adopcion` and open the PR: `git push -u origin fix/adopcion` from the repo root. CI has not run on any of these commits; locally the gate (`pnpm check`), `pnpm build`, the gestion typecheck and the Docker visual regression passed.
- No tag or release was made.

## 2. Analysed, not implemented

### S17: declaration hygiene (small)
- `dist/hooks/themeDeriveLogic.d.ts:1` imports `KapiTokenName` from `@kapiuara/tokens`, which is only a devDependency. A consumer with `skipLibCheck: false` gets `TS2307`. Source: `src/hooks/themeDeriveLogic.ts:17`.
- Direction: inline that type in the library (or re-declare the union locally) so the published `.d.ts` has no import from `@kapiuara/tokens`; add a build check that no `.d.ts` imports a package that is not a dependency or peer.
- Already done from S17: CSS imports are stripped from the `.d.ts` files (`scripts/fix-dts.mjs`).

### S18: README (remaining part)
- No example of server-side filtering (`manualFilter`, `KapiTableFilterState`); it was the only place the audit had to read types to get a table working.
- 35 exported components are absent from the README (`KapiCard`, `KapiStack`, `KapiGrid`, `KapiEmpty`, `KapiPopover`, `KapiProgress`, `KapiTag`…). They appear only in the demo's generated props reference. Direction: a component index in the README (one line per component, by category), generated or checked by a test so it cannot drift.
- Snippets that are pseudo-code and not valid syntax as written: around the old lines 117 (`render: …`), 1709 and 1974 (`…` inside a tag). Low priority.
- Already done: the two snippets that did not compile, the Server Components claim, the Node/SSR note, the embed (`KapiRoot`) section.

### S22: silent misuse (dev-only warnings, warn once)
The library has few dev warnings; these fail silently today:
- `kapiToast(...)` with no `KapiToastContainer` mounted: nothing is shown, nothing is logged (`kapiConfirm` without a host does warn, `overlays/dialogStore.ts:148`).
- An overlay or portal rendered outside any `.kapi` root: it portals to `body`, unstyled, with no warning (`hooks/kapiRoot.ts`).
- Duplicate option values in `KapiSelect`/`KapiTabs`/`KapiSegmented`: two `aria-selected` options.
- `value` without `onChange` on `KapiSelect`/`KapiTabs`: silently read-only (native inputs keep React's own warning).
- Pattern to follow: `data/useRowKeyWarning.ts` (dev only, once per instance, `process.env.NODE_ENV`).

### S23: minor defects
- `KapiNumberStepper` accepts `Infinity`, `0x1F`, and `2.5` with `step={1}`.
- Uncontrolled `KapiTable` selection keeps the ids of rows that were deleted, so the bulk bar shows a stale count.
- A native `<form>` reset does not reset `KapiSelect`.
- Two unscoped CSS rules: `[dir="rtl"]` / `[dir="ltr"]` set `--kapi-inline-sign` on any element of the host page (`src/styles/kapi.css:108-114`); scope them to `.kapi`.
- `package.json` has no `./package.json` export (`ERR_PACKAGE_PATH_NOT_EXPORTED` for tools that read it).
- With a `name`, masked inputs submit the masked text (`$ 1.234,50`, `12.345.678`); the README FormData table does not say so.

## 3. Known limits left on purpose (decide later)

- Multi-select with thousands of selected values is still slow: the remaining cost is drawing thousands of chips in the control (10 000 options × 5 000 selected: mount ~960 ms in jsdom). Needs a "+N" collapse or chip virtualisation: a design decision.
- `KapiSelect` auto-virtualisation is not applied with `renderOption` (unknown row heights) or content-sized menus (`variant="chip"`, inside `KapiInputGroup`). Not checked in a real browser, only jsdom; it reuses the existing `virtual` path.
- `KapiShapeSheet` and `KapiPanelDivider` still shrink as direct children of the shell content area (not a normal placement).
- `KapiTabs`/`KapiSegmented` still create one `ResizeObserver` per instance (window listeners are shared now). A shared observer was not safe: `KapiChatThread` depends on observer delivery order.
- Server pagination with `total: 0`: the table no longer resets the page to 1 by itself, so the app must reset `page` when a filter changes.
- `KapiTable` without `keyField` on rows with no `id` still selects every row on one click; there is now a dev warning, but the types do not force `keyField` (that would break existing callers).
- Behaviour changes shipped in this branch that apps should know (all in the CHANGELOG): `KapiSelect` shows the raw value when it has no known option; `KapiCurrencyInput` accepts a leading `-`; an open date-picker calendar consumes Escape; a `KapiCard` that relied on shrinking inside the shell content now needs `flex: 1`; the sliding indicator re-measures one frame after a window resize.
- Not covered by the audit at all: Firefox and Safari, React 18, Jest/webpack/Remix consumers, iframe and shadow DOM embedding, hydration checks, memory.

## 4. gestion (consumer app, untouched)

Suggested migrations, none applied:
- `AppRail.tsx`: account trigger uses internal classes → `KapiRailAccount`.
- `variant="primary"` at `LicenciasFilters.tsx:54` and `NuevaSolicitudModal.tsx:107` → `tone` + `variant`.
- `KapiAlert variant="warning"` at `NuevaSolicitudModal.tsx:188` → `tone`.
- `danger: true` at `LicenciasPage.tsx:76` → `tone: "danger"`.
- Candidates for the new APIs: `allOption` in `LicenciasFilters`, `useFieldErrors` in `NuevaSolicitudModal`, `breadcrumbs` in `PageTitle`.
- Reset `page` on filter change in `LicenciasPage` (see the `total: 0` note above).

## 5. Housekeeping

- Scratch directories left by the audit and verification agents (safe to delete): `/tmp/kapi-bughunt.ViW9qL`, `/tmp/kapi-audit.hAsBcr`, `/tmp/kapi-consumer-wClqcW`, `/tmp/kapi-verify-O6xOhR`, `/tmp/kapi-t11-62OHkb`, plus git-ignored caches in `packages/ui/node_modules/.vitest-cache`.
- Security reminder from the earlier session: revoke the GitHub PATs and the npm token, and change the sudo password.

## How to resume

1. Read `odd/tasks/adopcion.md` until `## Log`, then this file.
2. `git log --oneline main..fix/adopcion` to see what is committed; `git status` for an unreviewed S21 diff.
3. Next in order: review and gate S21 → independent verifier for block 2 → S17 → S22 → S23 → S18 component index.
