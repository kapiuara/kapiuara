# Feature: performance quick wins + offline support

## Objective

Act on the 2026-10-19 performance audit (bundle and runtime quick wins) and add offline awareness to `@kapiuara/ui`.

## Problem / why

- Single-file `dist/suave.js`: importing only `KapiuaraButton` ships ~11.4 KB min / 4.6 KB gz vs 579 B from src (forwardRef/memo calls and singletons not tree-shaken).
- `KapiuaraTable` column resize commits `widths` on every pointermove (`KapiuaraTable.tsx:682-686`) → every memoized row re-renders; `onWidthsChange` fires per move.
- `useKapiuaraThemeState` returns a new object each render (`useKapiuaraTheme.ts:134`) used as context value (`KapiuaraShell.tsx:54`).
- Overlay reposition on capture-phase scroll does layout reads + setState per event without rAF (`KapiuaraSelect.tsx:283`, `KapiuaraAutocomplete.tsx:241`, `KapiuaraMenuButton.tsx:85`, `KapiuaraPopover.tsx:115`, `KapiuaraAnnotation.tsx:128`, `KapiuaraTour.tsx:90`).
- No offline handling anywhere (no `navigator.onLine` / `online` / `offline`).

## Scope / constraints

- Stacked on `fix/ds-hardening` (unmerged). Branch `perf/bundle-and-offline`.
- Zero runtime deps. Tokens `--kapiuara-*`. Logic in `*Logic.ts` + vitest. Spanish comments/UI copy, English identifiers. No breaking public API (package entry `@kapiuara/ui` and `@kapiuara/ui/styles.css` keep working).

## Tasks

- [x] T1. Per-module build — `preserveModules` (root `src`), exports/types still resolve, CSS entry unchanged; measure one-component consumer size before/after.
- [x] T2. Table resize — apply widths per animation frame during drag, commit `widths` + `onWidthsChange` on pointerup (keyboard resize unchanged).
- [x] T3. Runtime — memoize theme state; one rAF-throttled reposition per frame in overlays (shared helper).
- [x] T4. Offline — `useOnlineStatus()` + `KapiuaraOfflineBanner` (feedback), pure logic tested, demo route, barrels, CLAUDE.md/README mention.

## Acceptance criteria

- `pnpm check` and `pnpm build` green from repo root.
- T1: one-component consumer bundle measured and substantially smaller; `import { X } from "@kapiuara/ui"` + `@kapiuara/ui/styles.css` still resolve with types.
- T2/T3/T4 behaviors covered by unit tests (RED→GREEN where runnable) and recorded below.

## Routes

All tasks delegated to one writer, sequential, one commit per task.

## Delivery

`ask-on-risk`; forecast ~450 authored lines. Push/PR are the user's call.

## Progress / evidence

- Branch `perf/bundle-and-offline` created from `fa0ba60`.
- T1 (`74dcabc`, delegated writer): `build.rolldownOptions.output.preserveModules` + `preserveModulesRoot: "src"`, `entryFileNames` derived from the source path (otherwise names colliding with the homonymous `.css` came out as `KapiuaraSelect2.js`). `tsc` declarations now land next to each `.js` (`dist/index.d.ts`); `exports["."]` → `./dist/index.js` + `./dist/index.d.ts`; `./styles.css` → `dist/suave.css` unchanged (single CSS file). Externals as regex (`react*`, `react-dom*`, `lucide-react*`).
  - esbuild consumer (`--bundle --minify --format=esm`, react/lucide external), resolving `@kapiuara/ui` through package `exports`: only `KapiuaraButton` **11,376 B / 4,647 B gz → 579 B / 330 B gz**; `import *` 157,807 B / 51,982 B gz → 169,047 B / 55,752 B gz (+7%, everything-consumer pays slightly less cross-module minification). rolldown consumer: 593 B / 339 B gz (button), 168,656 B / 51,027 B gz (all).
  - Types: scratch `tsc --noEmit` consumer (`moduleResolution: bundler`, `skipLibCheck: false`) imports `@kapiuara/ui/styles.css` + components + `ToastStoreOptions` type → exit 0; `@kapiuara/ui` resolved to `dist/index.d.ts`; a `@ts-expect-error` bogus prop confirms real typing.
  - `pnpm build` (ui) exit 0; `pnpm check` (ui) exit 0, 752 tests. No TDD: build config, verified by measurement.
  - Not touched (outside edit surface): `MONOREPO.md` still mentions `dist/suave.js`; `packages/ui/PROGRESS.md` historical notes.
- T2 (`6381884`, delegated writer): `tableResizeLogic.ts` (`startResizeDrag`/`moveResizeDrag`/`endResizeDrag`/`draftStickyLefts`) + `hooks/rafThrottle.ts` (one call per frame, last args, `cancel`/`flush`, timer fallback without rAF). `KapiuaraTable` paints the draft width straight onto the column cells (`data-col`) and recomputed sticky `left`s once per frame; `widths` + `onColumnWidthsChange` commit once on pointerup; pointercancel/commit first restore React's inline style. Keyboard resize unchanged.
  - RED: both new test files failed to resolve their modules; GREEN: 13/13. `pnpm check` (ui) exit 0, 765 tests.
  - Headless (`#/data/tabla-tools`, 20 pointermoves of 4 px on `nombre`): start 200 px → mid-drag th/td 280 px with **0** `onColumnWidthsChange` commits → after release 280 px, **1** commit, stored `{"nombre":280}`. Cancel path covered by unit test only (CDP cannot synthesize pointercancel).
- T3 (`fd0db68`, delegated writer): `useKapiuaraThemeState` returns a `useMemo` object (deps: theme, preference, accent, font, motion + stable callbacks); `KapiuaraShell` unchanged. `onViewportChange(fn)` in `hooks/rafThrottle.ts`: capture `scroll` + `resize`, `passive: true`, one `fn` per frame, cleanup removes listeners + cancels the frame. Initial measure stays synchronous in the layout effect. Used in KapiuaraSelect, KapiuaraAutocomplete, KapiuaraPopover (ResizeObserver left as is), KapiuaraAnnotation, KapiuaraTour. `rafThrottle`/`onViewportChange` exported from the hooks barrel.
  - RED: `useKapiuaraThemeState.test.tsx` identity test failed (`Object.is` on two renders); `onViewportChange is not a function` ×3. GREEN: 2/2 and 8/8. `pnpm check` (ui) exit 0, 770 tests (3 pre-existing lint warnings in untouched files).
  - Headless (`#/inputs/campos`, tab Selects): menu–anchor gap 6 px; 10 scroll events in one task → still 56 px (no sync reflow per event) → 6 px after the next frame.
  - **Skipped**: `KapiuaraMenuButton` lives at `src/components/overlays/KapiuaraMenuButton.tsx`, outside the authorized edit surface (`navigation/KapiuaraMenuButton.tsx` was listed). Pending follow-up: swap its listeners for `onViewportChange(update)`.
- T4 (`9a2c226`, delegated writer): `hooks/onlineStatusLogic.ts` (`readOnline`, `createOnlineStore` with stable snapshot + `since`, `SERVER_ONLINE_STATUS`) + `useOnlineStatus` (`useSyncExternalStore`, one shared store). `feedback/offlineBannerLogic.ts` (phases hidden/offline/restored) + `KapiuaraOfflineBanner` (+ `.css`: warning/success tokens, `--kapiuara-z-toast`, entry with `--kapiuara-dur-base`/`--kapiuara-ease`, reduced motion via the global gate, top placement ≤768px). Labels via `withLabels`; `forceOffline`, `showRestored`, `restoredDuration` (3000 ms), `className`/`style`. Exported from hooks + feedback barrels (root re-exports). Demo `#/feedback/sin-conexion`; README section; CLAUDE.md "Rendimiento" notes.
  - RED: both logic test files failed to resolve; GREEN 11/11.
  - Headless: initial none → forceOffline → `--offline` role=status/aria-live=polite with default copy → off → `--restored` → hidden after 3.6 s. CDP `Network.emulateNetworkConditions offline` → banner offline + `useOnlineStatus` online:false; back online → restored.
- Final gates: root `pnpm check` exit 0 (access 23 tests, ui 781 tests, 3 pre-existing lint warnings; a first run hit vitest worker-start timeouts under machine load, the rerun was clean). Root `pnpm build` exit 0. Button-only consumer still 579 B / 330 B gz.

- `dab54e2` (parent, inline): `KapiuaraMenuButton` → `onViewportChange(update)`; `MONOREPO.md` describes the per-module build. Root `pnpm check` exit 0 (access 23, ui 781).
- Native review (1 lens, reliability, consent granted) over `fa0ba60..dab54e2`: **approved**, acknowledged (lineage `review-855582d916bf8762`, authority burned).

## Follow-ups (advisory review findings)

- WARNING: `KapiuaraTable.tsx:709` — during a drag, `paintDraft` compares sticky `left` against the committed value, not the last painted one → a later sticky column can keep a stale `left` for a frame sequence when an earlier one shrinks back.
- SUGGESTION: `KapiuaraTable.tsx:714` — `clearDraft` restores the cssText saved at first paint; a React re-render mid-drag with new inline styles would be overwritten.
- SUGGESTION: `rafThrottle.test.ts:74-81` — the "no requestAnimationFrame" fallback test never removes rAF.
- SUGGESTION: `KapiuaraOfflineBanner.tsx:49-57` — restored→hidden timer, `forceOffline`, `showRestored` untested at component level.

## Next step

Push/PR are the user's call. Next: fix the sticky-left drag follow-up; DOM + a11y tests batch.
