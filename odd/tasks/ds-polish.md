# ds-polish

## Objective

Close the small follow-ups left after the roadmap: locale-aware duration plurals, month names from `Intl`, and an optional layered CSS entry.

## Why

- `formatDuration` and the countdown copy hardcode Spanish plurals ("menos de 1 segundo"), bypassing `KapiuaraLocaleProvider`.
- `datePickerLogic.ts` hardcodes Spanish month names, so a provider `locale` cannot change them.
- Hosts that want their own resets/overrides to win without specificity fights have no `@layer` option (the default stays unlayered, see CLAUDE.md).

## Scope

- In: T1-T3 below, tests, CLAUDE.md/CHANGELOG notes.
- Out (decided, with reason):
  - Half-step spacing tokens: odd values (9/11/13px…) are border compensations of the 2px scale, not a scale of their own; tokens would add names without meaning. They stay raw (already documented).
  - Adopting `@kapiuara/tokens` in `@kapiuara/ui`: premature while the token API keeps moving; `suave.css` stays the source.

## Constraints

- Zero new runtime deps; `Intl` only.
- Spanish (`es`) output must stay byte-identical by default (existing tests are the contract).
- Default CSS entry unchanged; the layered entry is opt-in.

## Tasks

- [x] T1 `formatDuration` / countdown plurals via `Intl.PluralRules` + locale, defaults unchanged.
- [x] T2 Month (and weekday, if hardcoded) names derived from `Intl.DateTimeFormat` with the active locale, `es` default identical.
- [x] T3 Optional `@kapiuara/ui/styles.layered.css` (whole CSS wrapped in `@layer kapiuara`) generated at build, exported in `package.json`, documented.
- [x] T4 Close the T2 follow-ups: `KapiuaraDateRangePicker` uses the provider locale names, `calendarNames`/`localizedCalendarLabels` re-exported, `calendarDayLabel` via `Intl` for non-`es` locales (`es` template unchanged).
- [x] T5 Native review advisories: Gregorian calendar + Latin digits in `Intl` names/day labels; default Spanish countdown units always use `es` plural rules; the six new `CountdownLabels` keys optional; range picker spreads only `calendarNames`; `layerCss` extracted as a pure, tested function.

## Delivery

Strategy: single PR (forecast < 400 lines). Route: delegated writer (2+ non-trivial files).

## Checks

`pnpm check` and `pnpm build` from `kapiuara/`, green.

## Progress / evidence

- T1 (delegated writer) — commit `e1ffdac` `feat(ui): plurales de KapiuaraCountdown por Intl.PluralRules y etiquetas`.
  - RED: 4 new tests failed (`expected '1 día y 1 hora' to be '1 day and 1 hour'`, `'2 segundos'` vs `'2 sekundy'`, `menos de 1 segundo` vs `less than 1 second`, provider accessible name), 36 passed.
  - GREEN: `vitest run src/components/feedback/` 109/109; `pnpm --filter @kapiuara/ui check` green. Existing `es` assertions unchanged.
- T2 (delegated writer) — commit `6ad5175` `feat(ui): meses y días del calendario por Intl.DateTimeFormat`.
  - RED: 5 new tests failed (`calendarNames is not a function` ×4, grid "October 2026" not found under `KapiuaraLocaleProvider locale="en"`).
  - GREEN: `vitest run src/components/inputs/` 320/320; `pnpm --filter @kapiuara/ui check` green. `es` names equal `MESES`/`WEEKDAYS`/`WEEKDAY_NAMES`.
  - Follow-ups (closed in T4): `KapiuaraDateRangePicker` still uses `DEFAULT_CALENDAR_LABELS` (one-line switch to `localizedCalendarLabels(useKapiuaraLocale())`); `calendarNames`/`localizedCalendarLabels` not yet re-exported from `inputs/index.ts`; `calendarDayLabel` keeps the Spanish "de" template.
- T3 (delegated writer) — commit `7a78604` `feat(ui): entrada CSS opcional con @layer kapiuara`.
  - No RED: build-time script, no runnable unit test; structural checks instead.
  - Export named `./styles.layered.css` (mirrors the existing `./styles.css`; the file is `dist/suave.layered.css`). Built `suave.css` has no `@charset`/`@import` today; the script hoists them anyway (regex checked on a sample with `@charset`, `@import url("a;b.css")`, `@import "x.css" layer(y)`).
  - Checks: `pnpm check` and `pnpm build` from `kapiuara/` green; `dist/suave.layered.css` starts with `@layer kapiuara {`.
- T4 (delegated writer) — commit `b4d1d57` `feat(ui): locale en el rango de fechas y en el nombre de cada día`.
  - RED: 3 new tests failed (`expected 'lunes 19 de octubre de 2026' to be 'Monday, October 19, 2026'`; DatePicker gridcell "Monday, October 19, 2026" not found; RangePicker grid "October 2026" not found), 46 passed.
  - GREEN: `vitest run src/components/inputs/` 323/323; `pnpm check` from `kapiuara/` green. `es`/`es-*`/no-locale day labels keep the "de" template.
- T5 (delegated writer) — commit `fix(ui): avisos de la revisión: calendario gregoriano, plural por defecto y capa CSS testeada`.
  - RED: 5 tests failed + 1 file failed to load: `expected 'دی' to be 'ژانویه'` (fa-IR month), `'۱۴۰۵ مهر ۲۷, دوشنبه'` lacks `2026`, `expected '21 segundo' to be '21 segundos'` (ru), `TypeError: Cannot read properties of undefined (reading 'one')` (legacy 3-key labels), provider `ru` accessible name, and `Failed to resolve import "./layerCss.mjs"`.
  - GREEN: feedback + inputs + scripts 440/440; `pnpm check` and `pnpm build` from `kapiuara/` green; `dist/suave.layered.css` starts with `@layer kapiuara {`.
  - Item 4: `DEFAULT_DATE_RANGE_LABELS` only adds `pickStart`/`pickEnd` (no key collides with the calendar defaults); switched to `calendarNames` anyway, and the existing range `en` test asserts `pickStart` ("Elegí la fecha de inicio") survives.
  - Item 5: vitest `include` extended with `scripts/**/*.test.mjs`.
