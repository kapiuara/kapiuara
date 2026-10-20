# ds-quick-wins

## Objective

Close the quick wins found by the post-roadmap front audit: brand color theming, the font dependency, i18n leftovers and the Breadcrumb API.

## Why

- Overriding the accent only changes `--capy-primary`; `-ink`/`-soft`/`-border` stay hardcoded violet (`suave.css` light and dark blocks), so a brand color renders next to violet.
- `@fontsource-variable/nunito` is a runtime `dependency` of `@capy/ui`, against the "only react + lucide-react" rule, while the README already asks the host to import the font.
- Hardcoded Spanish outside `DEFAULT_*_LABELS` ("(se abre en una pestaña nueva)" ×4, default props in Wizard/MaskedInput/Fab/Rail/Breadcrumb/Rating) bypasses `CapyLocaleProvider`; some copy uses voseo against the "español neutro" rule.
- `CapyBreadcrumb` lacks `ref`/`id`/`style`/passthrough/labels.

## Scope

- T1 Derived primary tokens: `--capy-primary-ink`, `-soft`, `-border` (and any other primary-derived token) computed with `color-mix` from `--capy-primary` in light and dark, default violet visually equivalent; README theming section.
- T2 Font: `@fontsource-variable/nunito` out of runtime `dependencies` (optional peer + devDependency for the demo), README consistent.
- T3 i18n leftovers + neutral Spanish copy (labels via `useLabels`, registry keys).
- T4 `CapyBreadcrumb` (and any other component the passthrough test reveals) follows the API conventions.

## Constraints

- Zero new runtime deps. Default light/dark look unchanged within rounding for the default violet.
- Default Spanish copy only changes where it was voseo.

## Delivery

Strategy: single PR, stacked on `feat/ds-polish` (PR #12) and rebased on `main` once it merges. Route: delegated writer (2+ non-trivial files).

## Checks

`pnpm check` and `pnpm build` from `capy/`, green.

## Tasks

- [x] T1 derived primary tokens + README theming
- [x] T2 font dependency
- [x] T3 i18n leftovers + neutral copy
- [x] T4 Breadcrumb / passthrough stragglers

## Progress / evidence

- T1 (route: delegated writer). `suave.css`: ink/soft/border derived with `color-mix` from `--capy-primary` (light: ink oklab 89% + #000, soft srgb 12% + card, border srgb 28% + card; dark: ink oklab 57% + #fff, soft oklab 16% + card, border oklab 66% + #000) and the 5 light primary-tinted shadows mix the primary with transparent (exact rgba equivalent). Default violet vs old hex, ΔE OKLab×100: light 1.34 / 0.21 / 0.05, dark 0.85 / 0.29 / 1.68 (all < 2). `themeRootStyle` unchanged (it already sets only `--capy-primary` on the root, where the derived tokens resolve). RED: new `src/styles/primaryTokens.test.ts` failed 3/3 on the old CSS (hex values); GREEN 3/3 after. README "Tema y color de marca" + CHANGELOG. Checks: tsc, eslint, prettier on touched files.
- T2 (route: delegated writer). `@fontsource-variable/nunito` moved from `dependencies` to `devDependencies` + optional `peerDependencies` (`peerDependenciesMeta`). `pnpm install`: added 0 packages, lockfile 3+/3- lines; `pnpm install --frozen-lockfile` passes. README (consumo de estilos + Fuente) and CHANGELOG updated. RED: none (package metadata, no runnable deterministic test); structural checks: lockfile diff, frozen install, prettier.
- T3 (route: delegated writer). New registry keys `link` (shared new-tab hint: PanelGroup, ContextPanel/ContextSections, Rail, AccessCard), `wizard`, `fab`, `rail`, `rating` (+ `of`, the hardcoded "de" in its accessible name), `cuitInput`; each with exported `DEFAULT_<X>_LABELS` + type; old text props keep winning (`prop ?? tx.key`). CuitInput has no own `labels` prop (it already forwards `CapyInput` labels): provider key + `invalidMessage`. Voseo → tuteo (no tú/usted precedent in DS copy; tuteo chosen as neutral LatAm UI form): FileUpload, DateRangePicker, CuitInput, useUnsavedGuard. Breadcrumb aria label moved to T4 (same component rewrite). RED: new `locale/labelKeys.test.tsx` + updated DatePicker assertion: 11 failed before implementation; GREEN: full ui suite 119 files / 1141 tests. tsc + eslint (0 errors) + prettier.
- T4 (route: delegated writer). `CapyBreadcrumb`: `ref`, `Omit<HTMLAttributes<HTMLElement>, "children">` + `...rest` before own props, `labels` (key `breadcrumb`, `navigation: "Ubicación"`), native `aria-label`; old `ariaLabel` kept as deprecated alias (wins, for compatibility). Cheap stragglers fixed: `CapyDivider`, `CapyRating` (full rest), `CapyPanelGroup`, `CapyAccessCard` (`CapyRootProps`). RED: 4 new passthrough cases failed (2 Breadcrumb + 2 stragglers); GREEN: passthrough 26/26.

## Follow-ups

- Passthrough: no `className`/`style`/`id` yet (scan): `CapyPagination`, `CapyTableFilter`, `CapyFacetedSearch`, `CapyField`, `CapyFileUpload`, `CapyPageHeader`, `CapyShell`, `CapyCanvasForm`, `CapySplitModal`. Not covered by `passthrough.test.tsx` and unverified: `CapyTable`, `CapyInputGroup`, `CapyAccordion`, `CapyFilterChips`, `CapyTabs`, `CapyCommandPalette`, `CapyOffcanvas`, `CapyOffcanvasStack`, `CapyPopover`, `CapyModal` (only `id`), `CapySelect`, `CapyDatePicker`, `CapyDateRangePicker`, masked inputs. Props-only (accept them but untested): display (Avatar, AvatarGroup, Badge, IconTile, Stat, Tag), Empty, NumberStepper, Card*, Cluster, Grid, Stack, Panel* pieces, CollapsiblePanelStripItem, ContextSections, and the input wrappers.
- i18n: text props that still carry a Spanish default outside `useLabels`: `CapyTag` removeLabel, `CapyBulkBar` clearLabel, `CapyUnsavedBar` discard/save, `CapyConfirm` cancel, `CapyTable` empty/loading, `CapyCanvasForm` submit/cancel, `CapyShapeSheet` label, close labels of `CapyToastContainer`/`CapySplitModal`/`CapyOffcanvas`/`CapyModal`, `CapyCommandPalette` placeholder/empty, `CapyAutocomplete` noResults/loading, `CapyFileUpload` hint, `CapySelect` placeholder/noOptions/loading, `CapyFilterChips` aria, `CapyContextPanel`/`CapyCollapsiblePanel` collapse/expand/aria, `CapyContextSlot` aria, and the `useUnsavedGuard` dialog copy.
- Demo copy (`demo/views`) still uses voseo; it is host content, not DS defaults.
