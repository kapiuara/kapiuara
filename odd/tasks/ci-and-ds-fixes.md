# Feature: CI gate + DS bug fixes (post-audit batch 1)

## Objective

Act on the 2026-10-19 audit, priorities 1 and 2: a CI gate that covers every package, and the confirmed bugs / phone-width breakages in `@kapiuara/ui` and `@kapiuara/access`.

## Problem / why

- No CI at all; `@kapiuara/access` and `@kapiuara/tokens` are skipped by `pnpm check` (no `check` script), so regressions there go unnoticed.
- CLAUDE.md claims GitLab Package Registry and lists TS2883 as a live gotcha; both are stale.
- Confirmed bugs: dark-mode tooltip unreadable; `PermissionProvider` refetch loop / no error path / reload race.
- Three layouts overflow at 360px.

## Scope / constraints

- Repo is a **private GitHub repo**; no registry exists. Package name/scope is undecided (brand needs a unique name) → **no publishing, keep `private: true`, no changesets** in this batch.
- Zero runtime deps in `@kapiuara/ui`. Tokens `--kapiuara-*`, no hardcoded values. Logic in `*Logic.ts` + vitest. Spanish comments/UI copy, English identifiers (match repo).
- TS stays 6.0.3.

## Tasks

- [x] T1. CI + full gate — `.github/workflows/ci.yml` (pnpm install --frozen-lockfile, `pnpm check`, `pnpm build`); `check` script in `@kapiuara/access` and `@kapiuara/tokens`; fix stale CLAUDE.md (registry decision, TS2883 line) and stale READMEs (`ds-suave`, `.v2-suave`, `V2Shell`, access "faltan tests").
- [x] T2. Bugs — tooltip dark contrast (`suave.css:2023-2024`); `PermissionProvider` stable resolver, error state, reload race (`packages/access/src/context.tsx`), with tests (RED first).
- [x] T3. 360px layouts — `.kapiuara-acct` (`suave.css:1930`), `.kapiuara-detail-body` (`suave.css:492`), `.kapiuara-wz--v` (`suave.css:2389`).

## Acceptance criteria

- `pnpm check` from repo root runs check in all three packages and is green; `pnpm build` green.
- Tooltip readable in light and dark. Provider: inline `resolve` does not refetch on every render; rejected resolver exposes an error and does not hang; stale reload responses are discarded.
- No horizontal overflow at 360px for account menu, detail body, vertical wizard.

## Routes (per task)

- T1: delegated (2+ files, config + docs).
- T2: delegated (CSS + TS + tests).
- T3: delegated (CSS + visual check).

## Delivery

Strategy `ask-on-risk`; forecast ~300 authored lines → single PR from `chore/ci-and-ds-fixes`. Push/PR are the user's call.

## Progress / evidence

- Branch `chore/ci-and-ds-fixes` created from `main` (16c8fcc).
- T1 done in `997e764`. `pnpm check` (root): exit 0, runs check in ui, access (typecheck + 12 tests) and tokens (typecheck). `pnpm build` (root): exit 0. `pnpm --filter @kapiuara/ui build`: exit 0 → TS2883 gotcha removed. `pnpm install --frozen-lockfile`: up to date. Access/tokens check = typecheck + test only (no ESLint/Prettier: would need new devDeps/config; deferred). CI not yet observed running on GitHub (not pushed).
- T2 done in `dee2e5b`. Tooltip: tokens `--kapiuara-tip-bg/--kapiuara-tip-fg` (light `#2a2740`/`#fff` unchanged; dark = `--kapiuara-ink`/`--kapiuara-bg`); headless Chrome computed colors: light rgb(42,39,64)/rgb(255,255,255), dark rgb(236,233,247)/rgb(20,18,29). No RED for CSS (no CSS test runner; checked headless instead). Provider: resolver in ref + `createLatestLoader` (sequence id, dispose on unmount) + `error` in context; `ready` turns true after the first settle, even on error. Helper lives in `context.tsx` because a separate `*Logic.ts` file was outside the authorized edit surface. RED against the original `context.tsx`: 8 failed / 13 passed (incl. "expected vi.fn() to be called 1 times, but got 3 times", "expected false to be true" for ready on rejection). GREEN: 21/21. jsdom added as an `@kapiuara/access` devDep for the provider tests. `pnpm check`: exit 0.
- T3 done in `3f50d79`. Media queries at 768px (shell breakpoint); new token `--kapiuara-rail-bar-h: 88px` (rail bar measured at 86px in a 360px mobile emulation). Headless Chrome 360x740 against the running demo: account menu left 8 / right 352, bottom 644 < rail top 654, scrollWidth 360; vertical wizard flex-direction column, rail 300px, main 300px (before: row, rail 200px); detail body single column, scrollWidth 360 (the demo already collapsed it at ≤1100px, so this route does not isolate the new DS rule). `pnpm check` + `pnpm build`: exit 0.

- Native review (4 lenses, consent granted) over `main..HEAD` at 6f1959d: **approved** and acknowledged (lineage `review-1b5e08b2ef7cc717`, authority burned). Parent spot check: `pnpm check` exit 0 (ui 737, access 21 tests).

## Follow-ups (advisory review findings, not in this batch)

- WARNING: a failed `reload()` keeps the previous snapshot (`packages/access/src/context.tsx:97-101`), so after a user switch the old user's permissions stay granted. Should fail closed.
- WARNING: `packages/access/README.md:35-37` contradicts the error semantics.
- SUGGESTION: explicit `permissions: contents: read` in CI; `--kapiuara-rail-bar-h` is a measured constant; `reload` has no in-flight signal; rename the load-state variable at `context.tsx:90`.
- ESLint/Prettier for `@kapiuara/access` and `@kapiuara/tokens` (needs devDeps/config).

## Next step

Decide on the follow-ups (reload fail-closed recommended); push/PR is the user's call.
