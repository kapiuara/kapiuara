# ds-polish

## Objective

Close the small follow-ups left after the roadmap: locale-aware duration plurals, month names from `Intl`, and an optional layered CSS entry.

## Why

- `formatDuration` and the countdown copy hardcode Spanish plurals ("menos de 1 segundo"), bypassing `CapyLocaleProvider`.
- `datePickerLogic.ts` hardcodes Spanish month names, so a provider `locale` cannot change them.
- Hosts that want their own resets/overrides to win without specificity fights have no `@layer` option (the default stays unlayered, see CLAUDE.md).

## Scope

- In: T1-T3 below, tests, CLAUDE.md/CHANGELOG notes.
- Out (decided, with reason):
  - Half-step spacing tokens: odd values (9/11/13px…) are border compensations of the 2px scale, not a scale of their own; tokens would add names without meaning. They stay raw (already documented).
  - Adopting `@capy/tokens` in `@capy/ui`: premature while the token API keeps moving; `suave.css` stays the source.

## Constraints

- Zero new runtime deps; `Intl` only.
- Spanish (`es`) output must stay byte-identical by default (existing tests are the contract).
- Default CSS entry unchanged; the layered entry is opt-in.

## Tasks

- [x] T1 `formatDuration` / countdown plurals via `Intl.PluralRules` + locale, defaults unchanged.
- [ ] T2 Month (and weekday, if hardcoded) names derived from `Intl.DateTimeFormat` with the active locale, `es` default identical.
- [ ] T3 Optional `@capy/ui/suave.layered.css` (whole CSS wrapped in `@layer capy`) generated at build, exported in `package.json`, documented.

## Delivery

Strategy: single PR (forecast < 400 lines). Route: delegated writer (2+ non-trivial files).

## Checks

`pnpm check` and `pnpm build` from `capy/`, green.

## Progress / evidence

- T1 (delegated writer) — commit `feat(ui): plurales de CapyCountdown por Intl.PluralRules y etiquetas`.
  - RED: 4 new tests failed (`expected '1 día y 1 hora' to be '1 day and 1 hour'`, `'2 segundos'` vs `'2 sekundy'`, `menos de 1 segundo` vs `less than 1 second`, provider accessible name), 36 passed.
  - GREEN: `vitest run src/components/feedback/` 109/109; `pnpm --filter @capy/ui check` green. Existing `es` assertions unchanged.
