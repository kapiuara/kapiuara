Objective: split KapiSelect.tsx (921 lines) into readable, separately testable parts and share the patterns other components repeat; same public API and visuals.
Branch: refactor/select-partes · Delivery: single PR · Runner: vitest (`pnpm check`), visual in Docker.

## Specs

- S1 (L1): "dale fiajte como rsolverlo y quequede bien y comodo y escalable  yanteinble" — KapiSelect split by responsibility: where options come from (static, async, cache, reloadKey), creating options (onCreate), keyboard decisions (pure, tested), and the portaled menu rendering.
- S2: patterns duplicated across components go through one shared hook: typeahead buffer (KapiSelect, KapiTree) and outside press (KapiSelect, KapiMenuButton, KapiDatePicker, KapiDateRangePicker). Value state uses `useControllableState`.
- S3: no visible or API change: existing tests (KapiSelect*, asyncSelectLogic, selectLogic, Tree, MenuButton, DatePicker) and the visual regression stay green without updating baselines.

## Tasks

- T1 S2 inline — `hooks/useTypeahead.ts` + `hooks/useOutsidePress.ts` with tests (RED first); adopt in Select, Tree, MenuButton, DatePicker, DateRangePicker.
- T2 S1 inline — `selectKeyLogic.ts` (pure key → intent) + test (RED first); KapiSelect handleKeyDown uses it.
- T3 S1 inline — `useSelectSource.ts` (known-option cache, async load, reloadKey) and `useSelectCreate.ts` (onCreate, busy, error).
- T4 S1 inline — `KapiSelectMenu.tsx` (portaled listbox, groups, create row, status).

## Log

- L1 (2026-11-05) "dale fiajte como rsolverlo y quequede bien y comodo y escalable  yanteinble" (answer to: "¿Parto `KapiSelect` (921 líneas) en hooks como hicimos con la tabla?")
