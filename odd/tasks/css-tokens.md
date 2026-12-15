# Feature: CSS token hardening (batch 4 of the full roadmap)

## Objective

Every color, shadow, scrim, spacing, font size and radius in `@kapiuara/ui` CSS comes from a `--kapiuara-*` token, dark mode stops showing light-only colors and purple shadows, and the two visual nits in the demo are fixed.

## Problem / why (explorer audit 2026-10-19)

- No spacing, font-size, shadow or scrim tokens exist. There are about 344 raw spacing values, 159 font sizes, 158 radii and 50 shadows; suave.css holds most of them.
- Dark-mode bugs:
  - `#6f6c87` (suave.css:450, 504, 997, 1016) has no dark override.
  - `#e4e0f3` (suave.css:1169).
  - `#fff` in KapiuaraSelect.css:6.
  - `color: #fff` on a danger background at KapiuaraAccountMenu.tsx:235.
  - Shadows keep their purple tint in dark mode; only the bars and CommandPalette have overrides.
- KapiuaraAccountMenu has inline font-size, padding and gap styles.
- Visual nits:
  - The Acta "Resultado" column is clipped at 1440px (`.acta__layout` only collapses at 960px).
  - `.kapiuara-accesscard__desc` is one line with an ellipsis, so the text is cut at 390px.

## Scope / constraints

- Branch `refactor/css-tokens` from `main` (`3d2033b`).
- Light mode renders identically: tokens take exact-equivalent values and different recipes stay different tokens. Odd values that offset a border stay raw.
- Raw on purpose: 1, 1.5 and 2px borders and hairlines, outline widths and offsets, the 9999px spotlight, the 10px scrollbar, local z-index 0-4, the offcanvas calc expressions.
- **No `@layer kapiuara` in this batch.** Wrapping would let unlayered host resets beat Suave, invert the `!important` gates and weaken the dark tokens against host overrides. This was decided while the user was away and is documented in CLAUDE.md.
- No runtime deps; CSS stays plain and nested under `.kapiuara-suave`.

## Tasks

- [x] T1. Shadow, ring and scrim tokens, each with a dark override. Fix the dark color bugs (`#6f6c87` → `--kapiuara-ink-3`, `#e4e0f3` → `--kapiuara-border`, Select `#fff` → `--kapiuara-primary-fg`). Move KapiuaraAccountMenu inline styles to classes and use `--kapiuara-danger-fg` for the badge.
- [x] T2. Spacing, font-size and radius scales. Migrate suave.css.
- [x] T3. Migrate the remaining CSS files: KapiuaraTable, navigation, display, shell, KapiuaraSelect, CommandPalette, feedback, inputsExtra, PageHeader, Card, FilterChips and the rest. Update CLAUDE.md with the token families and the `@layer` decision.
- [x] T4. Visual nits: the Acta layout and columns at 1440px, and AccessCard descriptions clamped to 2 lines.

## Acceptance criteria

- `pnpm check` and `pnpm build` are green.
- A scripted count of raw colors, shadows, spacing, font sizes and radii outside token blocks drops to only the documented raw-on-purpose values.
- Visual check on a demo build: screenshots of key views in light and dark at 1440px and 390px, compared before and after, with no light-mode regressions. The Acta column and the AccessCard description show in full.

## Routes

All tasks go to one delegated writer, done sequentially with one commit per task. The explorer map is in the scratchpad at `tokens-map.md`.

## Delivery

One PR. Merge is pre-authorized after green CI and an approved review (unattended run, 2026-10-19).

## Progress / evidence

- Branch created from `3d2033b`.
- Baseline: demo build + 32 headless screenshots (8 views × 1440/390 × light/dark); a re-run is pixel-identical, so diffs are exact.
- T1 (delegated writer): 37 shadow/scrim/edge tokens + 3 color-mix rings, each shadow/scrim with a black-based dark override; all box-shadow/scrim literals in src migrated (only the 9999px tour spotlight keeps its geometry, with a token color). Removed the per-component dark overrides (bars, CommandPalette). Dark bugs fixed (`#6f6c87`, `#e4e0f3`, Select on-primary). KapiuaraAccountMenu has no inline styles; the badge uses `--kapiuara-danger-fg`. Light diff vs baseline: identical except the `#6f6c87`→`--kapiuara-ink-3` text (tabs, pills, persp) — the listed fix. Tests: CSS-only, no meaningful RED; `pnpm check` green (1036 tests).
- T2 (delegated writer): spacing (`--kapiuara-space-1…18`, N × 2px), radius (`xs/inner/sm/ctl-sm/md/group/lg/xl/pill` + `--kapiuara-radius`) and type (`--kapiuara-fs-3xs…4xl` + `caption/body/ctl-lg`) scales; suave.css migrated by an exact-value script (323 replacements). Odd spacing (1/3/5/7/9/11/13/15/17px), negatives and rare sizes (16/18/23/24/26px type, 2/13/15/18/20px radius) stay raw. Screenshots: all 32 pixel-identical to T1. `pnpm check` green. Diff exceeds ~400 lines (mechanical migration).
- T3 (delegated writer): the same exact-value script migrated the other 35 CSS files (src components, shell.css, touch.css and the demo CSS; 495 replacements); the demo's last raw colors (`#ddd`/`#fff` fallbacks, `#fff` on primary) moved to tokens. CLAUDE.md documents the token families, the black-based dark shadows, the raw-on-purpose list and the no-`@layer` decision. Screenshots: all 32 pixel-identical to T2; `::backdrop` resolves `--kapiuara-scrim-cmdk`/`--kapiuara-scrim` in light and dark (CDP check). `pnpm check` green. Diff exceeds ~400 lines (mechanical migration).
- T4 (delegated writer): the Acta layout answers to its own width (container query, collapses below 980px instead of a 960px viewport media query), the aside is 260px and the `#`/Escrito/Oral columns are a bit narrower; at 1440px the table wrap is 740px with no horizontal overflow (was 700 for 748 of table) and Resultado shows in full. `.kapiuara-accesscard__desc` clamps to 2 lines (at 390px the "Abre otro sistema…" description measures 32px, two full lines). `pnpm check` green.
- Raw-value count (src + demo CSS, outside token definitions; counts px occurrences), before → after: colors 72 → 0; shadow literals 61 → 6 (geometry-only rings colored by tokens and the 9999px tour spotlight); spacing 612 → 135 (odd px 1–17, five negatives, rare layout sizes 26/38/40/48/58px); font sizes 192 → 16 (9/10/16/18/23/24/26px); radii 172 → 15 (2/3/4/13/15/18/20px).
- Final screenshots vs baseline: 8 of 16 light shots are pixel-identical; the other 8 differ only by the `#6f6c87` → `--kapiuara-ink-3` fix (tab and pill text) and the Acta layout fix. Dark: shadows and scrims are black-based, and tabs and pills use the dark `--kapiuara-ink-3`.
- Native review approved (one lens, reliability). Advisory fixes: literal fallbacks restored in the Offcanvas and CommandPalette `::backdrop` (older engines don't inherit custom properties there); ring token scope documented. `--kapiuara-danger-fg` finding was a false positive (defined at suave.css token block, light `#fff` / dark `#1f0b12`); `.kapiuara-acct__item--danger` has no competing hover color.

## Next step

PR and merge.
