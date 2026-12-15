# ds-quick-wins

## Objective

Close the quick wins found by the post-roadmap front audit: brand color theming, the font dependency, i18n leftovers and the Breadcrumb API.

## Why

- Overriding the accent only changes `--kapiuara-primary`; `-ink`/`-soft`/`-border` stay hardcoded violet (`suave.css` light and dark blocks), so a brand color renders next to violet.
- `@fontsource-variable/nunito` is a runtime `dependency` of `@kapiuara/ui`, against the "only react + lucide-react" rule, while the README already asks the host to import the font.
- Hardcoded Spanish outside `DEFAULT_*_LABELS` ("(se abre en una pestaña nueva)" ×4, default props in Wizard/MaskedInput/Fab/Rail/Breadcrumb/Rating) bypasses `KapiuaraLocaleProvider`; some copy uses voseo against the "español neutro" rule.
- `KapiuaraBreadcrumb` lacks `ref`/`id`/`style`/passthrough/labels.

## Scope

- T1 Derived primary tokens: `--kapiuara-primary-ink`, `-soft`, `-border` (and any other primary-derived token) computed with `color-mix` from `--kapiuara-primary` in light and dark, default violet visually equivalent; README theming section.
- T2 Font: `@fontsource-variable/nunito` out of runtime `dependencies` (optional peer + devDependency for the demo), README consistent.
- T3 i18n leftovers + neutral Spanish copy (labels via `useLabels`, registry keys).
- T4 `KapiuaraBreadcrumb` (and any other component the passthrough test reveals) follows the API conventions.

## Constraints

- Zero new runtime deps. Default light/dark look unchanged within rounding for the default violet.
- Default Spanish copy only changes where it was voseo.

## Delivery

Strategy: single PR, stacked on `feat/ds-polish` (PR #12) and rebased on `main` once it merges. Route: delegated writer (2+ non-trivial files).

## Checks

`pnpm check` and `pnpm build` from `kapiuara/`, green.

## Tasks

- [x] T1 derived primary tokens + README theming
- [x] T2 font dependency
- [x] T3 i18n leftovers + neutral copy
- [x] T4 Breadcrumb / passthrough stragglers
- [x] T5 review advisories R3-001 / R3-002

## Progress / evidence

- T1 (route: delegated writer). `suave.css`: ink/soft/border derived with `color-mix` from `--kapiuara-primary` (light: ink oklab 89% + #000, soft srgb 12% + card, border srgb 28% + card; dark: ink oklab 57% + #fff, soft oklab 16% + card, border oklab 66% + #000) and the 5 light primary-tinted shadows mix the primary with transparent (exact rgba equivalent). Default violet vs old hex, ΔE OKLab×100: light 1.34 / 0.21 / 0.05, dark 0.85 / 0.29 / 1.68 (all < 2). `themeRootStyle` unchanged (it already sets only `--kapiuara-primary` on the root, where the derived tokens resolve). RED: new `src/styles/primaryTokens.test.ts` failed 3/3 on the old CSS (hex values); GREEN 3/3 after. README "Tema y color de marca" + CHANGELOG. Checks: tsc, eslint, prettier on touched files.
- T2 (route: delegated writer). `@fontsource-variable/nunito` moved from `dependencies` to `devDependencies` + optional `peerDependencies` (`peerDependenciesMeta`). `pnpm install`: added 0 packages, lockfile 3+/3- lines; `pnpm install --frozen-lockfile` passes. README (consumo de estilos + Fuente) and CHANGELOG updated. RED: none (package metadata, no runnable deterministic test); structural checks: lockfile diff, frozen install, prettier.
- T3 (route: delegated writer). New registry keys `link` (shared new-tab hint: PanelGroup, ContextPanel/ContextSections, Rail, AccessCard), `wizard`, `fab`, `rail`, `rating` (+ `of`, the hardcoded "de" in its accessible name), `cuitInput`; each with exported `DEFAULT_<X>_LABELS` + type; old text props keep winning (`prop ?? tx.key`). CuitInput has no own `labels` prop (it already forwards `KapiuaraInput` labels): provider key + `invalidMessage`. Voseo → tuteo (no tú/usted precedent in DS copy; tuteo chosen as neutral LatAm UI form): FileUpload, DateRangePicker, CuitInput, useUnsavedGuard. Breadcrumb aria label moved to T4 (same component rewrite). RED: new `locale/labelKeys.test.tsx` + updated DatePicker assertion: 11 failed before implementation; GREEN: full ui suite 119 files / 1141 tests. tsc + eslint (0 errors) + prettier.
- T4 (route: delegated writer). `KapiuaraBreadcrumb`: `ref`, `Omit<HTMLAttributes<HTMLElement>, "children">` + `...rest` before own props, `labels` (key `breadcrumb`, `navigation: "Ubicación"`), native `aria-label`; old `ariaLabel` kept as deprecated alias (wins, for compatibility). Cheap stragglers fixed: `KapiuaraDivider`, `KapiuaraRating` (full rest), `KapiuaraPanelGroup`, `KapiuaraAccessCard` (`KapiuaraRootProps`). RED: 4 new passthrough cases failed (2 Breadcrumb + 2 stragglers); GREEN: passthrough 26/26.

- Commits after the rebase onto `origin/main`: T1 `e2c0bfc`, T2 `8c951ea`, T3 `d75a4e5`, T4 `746d10d` (pre-rebase: 88d9281, 7290b74, c1e22ca, 0487b4b).
- T5 (route: delegated writer). R3-001: `KapiuaraWizard` ReactNode label props fall back to `labels` only on `undefined` (local `orLabel`), so an explicit `null` renders nothing as before; the other `prop ?? tx.key` sites are string props and stay. CLAUDE.md convention updated. R3-002: tests for wizard `back`/`finish` from the provider and `backLabel`/`finishLabel` winning, plus a labeled `KapiuaraDivider` passthrough case. RED: the null-label test failed (1/41) before the fix; GREEN 41/41. Checks: `pnpm check`.

## Follow-ups

- [closed by `odd/tasks/ds-conventions-sweep.md` T1/T2] Passthrough: no `className`/`style`/`id` yet (scan): `KapiuaraPagination`, `KapiuaraTableFilter`, `KapiuaraFacetedSearch`, `KapiuaraField`, `KapiuaraFileUpload`, `KapiuaraPageHeader`, `KapiuaraShell`, `KapiuaraCanvasForm`, `KapiuaraSplitModal`. Not covered by `passthrough.test.tsx` and unverified: `KapiuaraTable`, `KapiuaraInputGroup`, `KapiuaraAccordion`, `KapiuaraFilterChips`, `KapiuaraTabs`, `KapiuaraCommandPalette`, `KapiuaraOffcanvas`, `KapiuaraOffcanvasStack`, `KapiuaraPopover`, `KapiuaraModal` (only `id`), `KapiuaraSelect`, `KapiuaraDatePicker`, `KapiuaraDateRangePicker`, masked inputs. Props-only (accept them but untested): display (Avatar, AvatarGroup, Badge, IconTile, Stat, Tag), Empty, NumberStepper, Card*, Cluster, Grid, Stack, Panel* pieces, CollapsiblePanelStripItem, ContextSections, and the input wrappers.
- [closed by `odd/tasks/ds-conventions-sweep.md` T3] i18n: text props that still carry a Spanish default outside `useLabels`: `KapiuaraTag` removeLabel, `KapiuaraBulkBar` clearLabel, `KapiuaraUnsavedBar` discard/save, `KapiuaraConfirm` cancel, `KapiuaraTable` empty/loading, `KapiuaraCanvasForm` submit/cancel, `KapiuaraShapeSheet` label, close labels of `KapiuaraToastContainer`/`KapiuaraSplitModal`/`KapiuaraOffcanvas`/`KapiuaraModal`, `KapiuaraCommandPalette` placeholder/empty, `KapiuaraAutocomplete` noResults/loading, `KapiuaraFileUpload` hint, `KapiuaraSelect` placeholder/noOptions/loading, `KapiuaraFilterChips` aria, `KapiuaraContextPanel`/`KapiuaraCollapsiblePanel` collapse/expand/aria, `KapiuaraContextSlot` aria, and the `useUnsavedGuard` dialog copy.
- Demo copy (`demo/views`) still uses voseo; it is host content, not DS defaults.
