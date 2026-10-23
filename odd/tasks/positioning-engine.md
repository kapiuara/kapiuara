# Feature: single positioning engine (batch 3 of the full roadmap)

## Objective

One source of truth for floating-element placement in `@kapiuara/ui`: the pure `placePopover` engine (`components/overlays/popoverLogic.ts`) plus a `usePlacement` hook, used by every anchored overlay.

## Problem / why

`placePopover` exists, but only KapiuaraPopover and KapiuaraAnnotation use it. Select (`placeMenu`), Autocomplete (`menuPositionFrom`), MenuButton (`placeActionMenu` + `clampMenuLeft`), ContextMenu (`clampMenuPosition`) and Tour (`popoverPosition`) each repeat the flip/clamp math. Six components repeat the measure + `onViewportChange` wiring; only Popover has ResizeObserver, hidden-until-measured and an equality guard. Tooltip has a `prefer` axis-collapse quirk, and Autocomplete never flips, so it opens off-screen near the bottom.

## Scope / constraints

- Branch `refactor/positioning-engine` from `main` (`fc629e1`).
- Pin current behavior with unit tests BEFORE swapping implementations.
- Old helpers stay exported as thin wrappers over `placePopover`, so their existing tests stay green.
- Keep the existing CSS class names and data attributes (`kapiuarasel__menu--top/bottom`, `kapiuara-menubtn__menu--{side}--{align}`, `data-side`/`data-align`).
- Default `dir: "ltr"` keeps the output identical. No new runtime deps. Motion and perf rules from CLAUDE.md apply.

## Tasks

- [x] T1. Engine: extend `placePopover` (anchor Rect | Point | null; options `flip` `auto|keep-if-fits|if-overflow|false`, `shift`, `mainMin`, `width` `content|anchor|min-anchor|{max}`, align `auto`, `dir`; output adds `width`/`minWidth`/`centerX`). Pin the current helpers with characterization tests, then turn them into wrappers.
- [x] T2. Hook `usePlacement`: rect + measured or estimated size + `onViewportChange` + ResizeObserver + equality guard + hidden-until-measured. Migrate KapiuaraPopover and KapiuaraAnnotation onto it.
- [x] T3. Migrate KapiuaraSelect, KapiuaraAutocomplete (gains flip when there's no room below), KapiuaraMenuButton and KapiuaraContextMenu (measured size instead of the estimate, keeping the clamp).
- [x] T4. Migrate KapiuaraTour and KapiuaraTooltip (fix the `prefer` axis collapse); DatePicker popover flips up when there's no room below. Update CLAUDE.md ("Rendimiento"/overlays: one engine).

## Acceptance criteria

- `pnpm check` and `pnpm build` green; no positioning math is left outside `popoverLogic.ts`, apart from Fab drag (out of scope).
- Characterization tests prove identical output for the old helpers. Intentional behavior changes (Autocomplete flip, Tooltip prefer, DatePicker flip) have their own tests.
- Visual check on the demo build (scratchpad), with screenshots near the viewport edges.

## Routes

All tasks delegated to one writer (2+ non-trivial files per task), sequential, one commit per task. The explorer map is at the scratchpad file `positioning-map.md`.

## Delivery

One PR. The user pre-authorized merge after green CI and an approved review (2026-10-19, unattended run).

## Progress / evidence

- Branch created from `fc629e1`.
- T1 (delegated writer): characterization tests first (`placementCharacterization.test.ts`, 25 tests GREEN against the old helpers), then `placePopover` extended (Rect | Point | null anchors, `flip` `auto|if-overflow|false`, `shift` `true|false|"both"`, `mainMin`, `width` `content|anchor|min-anchor|{max}`, `align: "auto"`, `dir`, `fallback`; output adds `centerX`/`width`/`minWidth`) plus `samePlacement` and `shiftIntoView`. `placeMenu`, `menuPositionFrom`, `placeActionMenu`, `clampMenuLeft`, `clampMenuPosition`, `popoverPosition` are now thin wrappers; all old and characterization tests stay GREEN (`pnpm --filter @kapiuara/ui check`: 108 files / 1018 tests). Deviation: `keep-if-fits` was not added: MenuButton's "up" rule (`fits(above) || above >= below`) is algebraically identical to `auto`, so a separate policy would be dead code.
- T1 commit: `e88ea6e`.
- T2 (delegated writer): `hooks/usePlacement.ts` (rect + measured or `estimate` size + `onViewportChange` + `ResizeObserver` on anchor and floating + `samePlacement` guard + `visibility: hidden` until measured; sync first measure in `useLayoutEffect`). KapiuaraPopover (`width: "min-anchor"` for `matchAnchorWidth`) and KapiuaraAnnotation (`centerX`) migrated; Annotation gains ResizeObserver. RED→GREEN: the hook test caught that a real `DOMRect` carries `x`/`y` and was taken as a point; `toRect` now discriminates by `top` (engine test added). `pnpm --filter @kapiuara/ui check`: 109 files / 1024 tests.
- T2 commit: `ba97dbf`.
- T3 (delegated writer): KapiuaraSelect (`SELECT_MENU_PLACEMENT`), KapiuaraAutocomplete (`AUTOCOMPLETE_MENU_PLACEMENT`, gains flip + `data-side` on the menu), KapiuaraMenuButton (`ACTION_MENU_PLACEMENT`: auto align + clamp, same CSS classes) and KapiuaraContextMenu (`POINT_MENU_PLACEMENT`, measured size with the old estimate as fallback) run on `usePlacement`; all four gain ResizeObserver. RED→GREEN: `placeAutocompleteMenu` tests failed with "not a function" against the old module (3 RED), GREEN after. Equivalence test: engine + `ACTION_MENU_PLACEMENT` = `placeActionMenu` + `clampMenuLeft` for both directions. `usePlacement` gained `hideUntilPlaced` (off for menus that focus their first item on open: a `visibility: hidden` element cannot take focus). `pnpm --filter @kapiuara/ui check`: 109 files / 1031 tests.
- T3 commit: `6cab06f`.
- T4 (delegated writer): KapiuaraTour on `usePlacement` (`TOUR_PLACEMENT`, `measure: false` + 300×180 estimate, `width: {max: 300}`, `null` anchor → `fallback` 24/24; spotlight still measured separately). KapiuaraTooltip `resolveTooltipSide` runs on the engine with `flip: "if-overflow"` and now respects `prefer="bottom"`/`"left"` (RED: 2 failing tests "expected 'top' to be 'bottom'" / "expected 'right' to be 'left'", GREEN after). DatePicker and DateRangePicker: `useDatePopSide` (engine side decision) toggles `kapiuara-dp__pop--up` (CSS `top: auto; bottom: calc(100% + 6px)`), popover stays inline (RED: DOM test with stubbed layout failed on the missing class, GREEN after). CLAUDE.md "Rendimiento" documents the single engine. `pnpm check` (root): ui 109 files / 1036 tests, access 23 tests, all green (3 pre-existing lint warnings).
- T4 commit: `50d182a`.
- Visual check (demo build in the scratchpad, headless Chrome 800×600 over CDP, triggers pinned to the bottom/right edge): Popover flips to `top` and clamps to the right margin (right 792); Tooltip at the right edge resolves `left`; MenuButton opens `--top--right`; Select `kapiuarasel__menu--top`; Autocomplete menu `data-side="top"` above the input; DatePicker gets `kapiuara-dp__pop--up`. Screenshots read, no overlap or off-screen overlay. `pnpm build` (root) green.
- Native review approved (one lens, reliability). Advisory fixes: `samePlacement` now compares `centerX` (RED→GREEN in popoverLogic.test.ts); DatePicker layout spies restored in `afterEach`.

## Next step

Native review, PR and merge.
