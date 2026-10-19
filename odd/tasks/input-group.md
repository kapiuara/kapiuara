# Feature: input adornments + CapyInputGroup (and table sticky drag fix)

## Objective
Let inputs carry icons/text inside (adornments) and let several controls render as one visual unit (input group). Use it in `CapyTableFilter` so the column selector becomes a compact prefix of the search box.

## Problem / why
- `CapyInput` accepts no icon, prefix or suffix.
- `CapyTableFilter` renders a `CapyInput` and a `CapySelect` side by side as two equal-weight controls; most users only type (search all columns), the column choice is secondary.
- Reusable beyond the table: amounts (`$`), units (`kg`), search with icon, clear button, input + "Copiar" button, phone with country code.

## Scope / constraints
- Branch `feat/input-group` (includes the earlier sticky fix `95bf9fe`). Single PR.
- Zero runtime deps. Tokens `--capy-*`, shared control heights (`--capy-ctl-h*`), motion tokens. Logic in `*Logic.ts` + vitest. Spanish comments/UI copy, English identifiers.
- Additive API only: existing `CapyInput`/`CapyTableFilter` usages keep working.

## Tasks
- [x] T0. Table sticky drag fix — `needsDraftLeftPaint` compares against the last painted `left` (`95bf9fe`). RED 3 failing → GREEN 11/11; `pnpm check` 784.
- [x] T1. `CapyInput` adornments — `startIcon`/`endIcon` (ReactNode) and `prefix`/`suffix` text, `clearable` optional; a11y (decorative icons `aria-hidden`), sizes sm/md/lg, status colors, disabled. `inputLogic.ts` RED (module missing) → GREEN 8/8; `pnpm check` (ui) 792 tests green; headless check: clear empties a controlled input via native `input` event, focus stays, ring on `:focus-within`.
- [ ] T2. `CapyInputGroup` — one border/radius/focus ring across segments (input, select, button, text addon); outer corners only; works with sizes; pure class logic tested; demo page.
- [ ] T3. `CapyTableFilter` on the group — column selector as compact prefix ("Todas" default), search icon, clear; same props/behavior.

## Acceptance criteria
- `pnpm check` and `pnpm build` green from repo root.
- Visual check (headless screenshots light/dark, desktop + 390px) of the demo and the table filter.

## Routes
T0 inline (one understood file + test). T1–T3 delegated to one writer, one commit per task.

## Delivery
Single PR from `feat/input-group`. Merge is the user's call.

## Progress / evidence
- T0 `95bf9fe` (inline).
- T1 (delegated writer): `.capy-inputbox` wrapper only when an adornment is present (markup unchanged otherwise); `className` goes to the box when adorned; `prefix` omitted from HTML attrs (RDFa clash); prefix/suffix ids join `aria-describedby`; clear button `aria-label` from `labels.clear` ("Limpiar"), `tabIndex=-1` like CapySelect.

## Next step
T2.
