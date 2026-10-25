# Feature: DS hardening (post-audit batch 2)

## Objective

Fix the important findings of the 2026-10-19 audit that remain after `ci-and-ds-fixes`: the permissions fail-closed gap, the motion system leaks, touch fallbacks, and viewport units.

## Problem / why

- `PermissionProvider`: a failed `reload()` keeps the previous user's snapshot → stale permissions stay granted. README contradicts the error semantics.
- Motion "single source of truth" is only partially met: loose literals (`shell.css` 0.3s / 0.2s, Offcanvas fallbacks), the gate misses `::backdrop`, loop spinners freeze under reduced motion, JS checks ignore `data-motion="reduced"`, `TOAST_LEAVE_MS = 200` drifts from `--kapiuara-dur-fast` (150ms), the indicator CSS block is copied 4×, `kapiuara-table-spin` duplicates `kapiuara-spin`.
- Touch: `useGlobalRightClick` suppresses the native long-press menu on Android; the cell copy button is hover-only.
- Overlays use `vh` (iOS URL bar / keyboard clip); `KapiuaraContextSlot` reads the mobile query once at mount.

## Scope / constraints

- Stacked on `chore/ci-and-ds-fixes` (unmerged). Branch `fix/ds-hardening`.
- Zero runtime deps in `@kapiuara/ui`. Tokens `--kapiuara-*`. Logic in `*Logic.ts` + vitest. Spanish comments/UI copy, English identifiers.
- No breaking public API changes in this batch.

## Tasks

- [x] T1. Access fail-closed — a failed load/reload clears the snapshot (deny all) and exposes `error`; README matches. Tests RED first.
- [x] T2. Motion single source — literals → tokens, gate covers `::backdrop` and keeps loops spinning, one `prefersReducedMotion` helper that also honors `data-motion`, toast leave timing derived from CSS, shared indicator CSS, reuse `kapiuara-spin`; CLAUDE.md motion notes updated.
- [x] T3. Touch fallbacks — right-click hook ignores touch long-press; copy button reachable on `(hover: none)` and `:focus-visible`.
- [x] T4. Viewport — `vh` → `dvh` with `vh` fallback in overlays; `KapiuaraContextSlot` reacts to crossing the mobile breakpoint.

## Later (not in this batch)

Single positioning engine (`placePopover` for Select/Autocomplete/Tooltip/MenuButton/ContextMenu/Tour), breakpoint/spacing/type tokens, API conventions sweep before 1.0, DOM + a11y tests, a11y backlog B, `@layer kapiuara`, prefixed storage keys, ESLint/Prettier for access/tokens.

## Acceptance criteria

- `pnpm check` and `pnpm build` green from repo root.
- Each task's behavior observed (tests or headless check) and recorded below with its commit.

## Routes

All tasks delegated to one writer, sequential, one commit per task.

## Delivery

`ask-on-risk`; forecast ~400 authored lines. Push/PR are the user's call.

## Progress / evidence

- Branch `fix/ds-hardening` created from `822ce2f`.
- T1 `c5932af` (delegated): RED — new test "reload falla tras una carga buena" failed (`can("a:x")` was `true`); GREEN — error branch sets `snapshot: null`; `@kapiuara/access` `pnpm check`: 23/23 tests passed. README + doc comment aligned.

- T2 `a254357` (delegated): RED/GREEN — `reducedMotion.test.ts` failed (module missing) then 5/5; `toastStore.test.ts` 3 new tests failed (`remove` missing, fallback not injectable) then 8/8. CSS: shell literals → `--kapiuara-dur-*`, Offcanvas fallbacks → tokens + `data-motion` collapse, gate covers `*::backdrop`, loops stay `infinite` (2.4s/2.8s), `kapiuara-table-spin` keyframes → `kapiuara-spin`, indicator rule shared once in `suave.css`. `@kapiuara/ui` `pnpm check`: 745/745 tests. Headless (Chrome CDP, demo `#/overlays/dialogos`): with `data-motion="reduced"` spinner `kapiuara-spin infinite 2.4s`, skeleton `infinite 2.8s`; open Offcanvas `::backdrop` and panel `transition-duration: 1e-05s` (normal: `0.4s`). `ToastStoreOptions` type not re-exported from `feedback/index.ts` (outside edit surface).

- T3 `da8bc1b` (delegated): RED — 4 new `shouldInterceptContextMenu` tests failed (not a function); GREEN 11/11 in `rightClick.test.ts`. Hook tracks last `pointerdown` (capture) and skips `preventDefault` for touch. Copy button revealed on `td:focus-within`, `:focus-visible` and `@media (hover: none)`; verified via CSSOM in headless Chrome (headless reports `hover: none`, so the visual hover-device case could not be emulated). `@kapiuara/ui` `pnpm check`: 749/749.

- T4 `4b2b898` (delegated): `vh` → `dvh` with `vh` fallback in modal (`suave.css`), `KapiuaraSplitModal.css` (3), `KapiuaraCommandPalette.css` (2), `overlays.css` (1). RED — `breakpointOpenLogic.test.ts` failed (module missing); GREEN 3/3. `KapiuaraContextSlot` subscribes to `useMediaQuery(SHELL_MOBILE_QUERY)`: entering mobile closes the drawer, leaving restores the last desktop state. Headless resize (Chrome CDP, 1280↔600): desktop open → mobile collapsed → (user opens) → desktop open; user-collapsed on desktop stays collapsed after a 600px round trip. Note: Vite 8 minifies CSS with lightningcss for baseline targets that all support `dvh`, so `dist/suave.css` drops the `vh` fallback (source keeps it).
- Final: root `pnpm check` green (access 23/23, ui 752/752, 3 pre-existing lint warnings); root `pnpm build` green.

- `e7d5e1c` (parent, inline): export `ToastStoreOptions` from the feedback barrel (writer's edit surface excluded it). Parent spot check: root `pnpm check` exit 0 (access 23, ui 752).
- Native review (1 lens, reliability, consent granted) over `822ce2f..e7d5e1c`: **approved**, acknowledged (lineage `review-8beb28e47ab250d7`, authority burned).
- Known limitation: Vite 8's CSS minifier drops the `vh` fallback before `dvh` in `dist/suave.css` (source keeps it). Only matters for browsers without `dvh` (pre Safari 15.4 / Chrome 108).

## Follow-ups (advisory review findings)

- WARNING: `KapiuaraContextSlot.tsx:69-79` breakpoint wiring (effect order, refs, controlled mode) has no test; only the pure helper is tested.
- SUGGESTION: toast `animationend` removal untested in DOM (a renamed keyframe would silently fall back to the timer).
- SUGGESTION: keyboard ContextMenu key after a touch is no longer intercepted (`useGlobalRightClick.ts:76-77`).
- SUGGESTION: `prefersReducedMotion(from)` doesn't fall back to the document `.kapiuara-suave` when `from` is outside one (`reducedMotion.ts:26`).
  These point to the "DOM tests" item in Later.

## Next step

Push/PR are the user's call. Next batch candidates: DOM + a11y tests (covers the follow-ups), single positioning engine.
