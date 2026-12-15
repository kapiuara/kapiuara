# Feature: access improvements, shared lint and locale provider (batch 6 of the full roadmap)

## Objective

1. `@kapiuara/access`: a generic NavItem, a `<Can>` that waits for readiness, and multi-level wildcards.
2. Every package passes the same lint and format gate.
3. `@kapiuara/ui` gets a `KapiuaraLocaleProvider` so one app can override the DS labels in one place.

## Problem / why (explorer audit 2026-10-19)

- `NavItem` (`access/src/nav.ts`) drops extra fields at the type level, even though `filterNav` keeps them at runtime.
- `<Can>` ignores `ready`. While permissions load, every check is false, so the "denied" fallback flashes.
- The permission separator is `:`. Only the first segment is wildcard-checked: `a:*` works, but `a:b:*` grants nothing.
- `access` and `tokens` have no ESLint or Prettier. The tooling and its config live only in `packages/ui`.
- 22 components take a `labels` prop. 16 merge with `withLabels`; 6 use a raw spread, where an `undefined` value erases the default. An app has no single place to localize or override copy.

## Decisions (parent; user away, pre-authorized run)

- Wildcards: the matcher walks each `:` prefix from right to left, so `a:b:*` grants `a:b:c` and `a:b:c:d`. `a:*` keeps its meaning and does not grant `a`.
  - **No bare `"*"` grant-all.** It is security-sensitive and was not requested.
- `<Can loading={…}>` is opt-in. When the prop is set and `!ready`, it renders `loading`. `fallback` still means "denied", and `RequirePermission` already uses the same names.
- `NavItem<TMeta = unknown>` with `meta?: TMeta`; `filterNav` and `allowed` become generic.
- Lint and format: per-package devDeps at exactly the versions `packages/ui` uses, so the lockfile gains no new packages. Copy ui's config.
- Locale: `KapiuaraLocaleProvider` plus `useLabels(key, defaults, prop)`. Precedence: defaults < provider < `labels` prop. Zero cost without a provider.
  - DatePicker and DateRangePicker share the key `calendar`.
  - `formatDuration` pluralization stays out of scope.

## Tasks

- [x] T1. access core: multi-level wildcards (characterization tests first, then the new cases), generic `NavItem`, `<Can loading>`, plus tests for `Can` and `RequirePermission`. Update the access README.
- [x] T2. Lint and format for `access` and `tokens`: eslint config, `.prettierrc.json`, `.prettierignore`, scripts, `check` = typecheck + lint + format:check (+ test), and the initial format fixes. CLAUDE.md gate line updated.
- [x] T3. `KapiuaraLocaleProvider`, `useLabels` and `useKapiuaraLocale` (with tests), exported from the barrel. Migrate the 22 `labels` components; the 6 raw-spread ones are fixed along the way. Document it in the README, CLAUDE.md and CHANGELOG.

## Acceptance criteria

- `pnpm check` and `pnpm build` are green; the root `check` now lints every package.
- Wildcard, `Can` and NavItem behavior is covered by tests, and the existing tests still pass.
- A provider override shows up in a component, a `labels` prop beats the provider, and nothing changes without a provider (tests).

## Routes

Every task goes to one writer, sequentially, one commit per task. The map is at the scratchpad file `b6-map.md`.

## Delivery

One PR. Merge is pre-authorized once CI is green and the review approves. Review runs per commit if the branch exceeds the review budget.

## Progress / evidence

- Branch created from `e99ccd5`.
- T1 (route: delegated writer). Characterization tests for the current matcher (exact, `a:*` grants `a:b`/`a:b:c`, not `a`, other prefixes denied) passed before the change. RED: `a:b:*` grants `a:b:c` failed (1 failed, 11 passed); `<Can loading>` while not ready failed (1 failed, 8 passed); `NavItem<Meta>` type test failed `tsc` (`Type 'NavItem' is not generic`). GREEN: `vitest run` 5 files / 40 tests passed, `tsc --noEmit` clean. Bare `"*"` grants nothing (tested). Commit `2815677`.
- T2 (route: delegated writer). devDeps copied from `packages/ui` at the exact same ranges; `pnpm install` reported "Already up to date" and the lockfile `packages:`/`snapshots:` sections are byte-identical before/after (only importer entries added, +42 lines). Initial fixes were format-only (`prettier --write`: access `demo/demo.css`, `vite.config.ts`; tokens `src/tokens.ts`, `tsup.config.ts`); ESLint reported nothing. `pnpm check` green in access (lint + format + 40 tests) and tokens. Commit `5b18f5f`.

- T3 (route: delegated writer). RED: new `KapiuaraLocaleProvider.test.tsx` had 7 failing (provider override, provider updates, and the raw-spread cases) before the migration. GREEN: 15/15 locale tests and the `tableLogic` locale case pass; `pnpm check` in ui is 116 files / 1104 tests, ESLint 0 errors (3 warnings that already existed). `rules-of-hooks` caught one hook after an early return (`KapiuaraOfflineBanner`), which was moved up. Deviation: the audit counted 6 raw-spread components, but there are 5 (`KapiuaraTable`, `KapiuaraTableFilter`, `KapiuaraPagination`, `KapiuaraTour`, `KapiuaraCountdown`). Total stays 22 (17 `withLabels` + 5). `tableLogic` sorts with the provider's locale (an optional `locale` argument on `compareSortValues`/`sortRows`). The demo got an English section in `PaginationDemo`. Out of scope: `formatDuration` pluralization and the hardcoded "menos de 1 segundo" in `countdownLogic`.
- Root verification: `pnpm install --frozen-lockfile` OK, `pnpm check` green in all three packages (access and tokens now run lint + format:check), `pnpm build` OK.
- Native review approved (one lens, reliability). Advisory fixes: invalid provider `locale` (e.g. `en_US`) no longer throws in table sorting (`safeLocale` with cache; RED `RangeError` → GREEN); access `vite.config.ts` test glob aligned to `*.test.{ts,tsx}` (the `vitest.config.ts` already ran `Can.test.tsx`, so that finding was a false positive); `<Can role>` now tested. Also fixed a flaky KapiuaraPhotoView focus-return test: the restore ran in a passive effect after the dialog unmount, so focus sat on `<body>` for a moment under load; moved to `useLayoutEffect` (4 full runs + 2 root `pnpm check` green).

## Next step

PR and merge. Roadmap complete after this.
