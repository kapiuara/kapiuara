# Feature: CI gate + DS bug fixes (post-audit batch 1)

## Objective
Act on the 2026-10-19 audit, priorities 1 and 2: a CI gate that covers every package, and the confirmed bugs / phone-width breakages in `@capy/ui` and `@capy/access`.

## Problem / why
- No CI at all; `@capy/access` and `@capy/tokens` are skipped by `pnpm check` (no `check` script), so regressions there go unnoticed.
- CLAUDE.md claims GitLab Package Registry and lists TS2883 as a live gotcha; both are stale.
- Confirmed bugs: dark-mode tooltip unreadable; `PermissionProvider` refetch loop / no error path / reload race.
- Three layouts overflow at 360px.

## Scope / constraints
- Repo is a **private GitHub repo**; no registry exists. Package name/scope is undecided (brand needs a unique name) → **no publishing, keep `private: true`, no changesets** in this batch.
- Zero runtime deps in `@capy/ui`. Tokens `--capy-*`, no hardcoded values. Logic in `*Logic.ts` + vitest. Spanish comments/UI copy, English identifiers (match repo).
- TS stays 6.0.3.

## Tasks
- [x] T1. CI + full gate — `.github/workflows/ci.yml` (pnpm install --frozen-lockfile, `pnpm check`, `pnpm build`); `check` script in `@capy/access` and `@capy/tokens`; fix stale CLAUDE.md (registry decision, TS2883 line) and stale READMEs (`ds-suave`, `.v2-suave`, `V2Shell`, access "faltan tests").
- [ ] T2. Bugs — tooltip dark contrast (`suave.css:2023-2024`); `PermissionProvider` stable resolver, error state, reload race (`packages/access/src/context.tsx`), with tests (RED first).
- [ ] T3. 360px layouts — `.capy-acct` (`suave.css:1930`), `.capy-detail-body` (`suave.css:492`), `.capy-wz--v` (`suave.css:2389`).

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
- T1 done in `997e764`. `pnpm check` (root): exit 0, runs check in ui, access (typecheck + 12 tests) and tokens (typecheck). `pnpm build` (root): exit 0. `pnpm --filter @capy/ui build`: exit 0 → TS2883 gotcha removed. `pnpm install --frozen-lockfile`: up to date. Access/tokens check = typecheck + test only (no ESLint/Prettier: would need new devDeps/config; deferred). CI not yet observed running on GitHub (not pushed).

## Next step
T2.
