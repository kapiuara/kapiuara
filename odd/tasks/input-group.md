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
- [x] T2. `CapyInputGroup` — one border/radius/focus ring across segments (input, select, button, text addon); outer corners only; works with sizes; pure class logic tested; demo page. `inputGroupLogic.ts` RED (module missing) → GREEN 6/6; `pnpm check` (ui) 798 tests; screenshots `#/inputs/grupo` light/dark/390px reviewed (fresh demo build: dev HMR was stale for `CapySelect.tsx`).
- [x] T3. `CapyTableFilter` on the group — column selector as compact prefix ("Todas" default), search icon, clear; same props/behavior. Root `pnpm check` green (ui 798, access 23; 3 pre-existing lint warnings), root `pnpm build` exit 0; screenshots `#/data/tabla-tools` desktop + 390px: "ana" → "5 de 30", clear button "Limpiar", no horizontal scroll at 390.

## Acceptance criteria
- `pnpm check` and `pnpm build` green from repo root.
- Visual check (headless screenshots light/dark, desktop + 390px) of the demo and the table filter.

## Routes
T0 inline (one understood file + test). T1–T3 delegated to one writer, one commit per task.

## Delivery
Single PR from `feat/input-group`. Merge is the user's call.

## Progress / evidence
- T0 `95bf9fe` (inline).
- T1 `d7b533e` (delegated writer): `.capy-inputbox` wrapper only when an adornment is present (markup unchanged otherwise); `className` goes to the box when adorned; `prefix` omitted from HTML attrs (RDFa clash); prefix/suffix ids join `aria-describedby`; clear button `aria-label` from `labels.clear` ("Limpiar"), `tabIndex=-1` like CapySelect.

- T2 `d05a283` (delegated writer): size propagates by context to `CapyInput`/`CapySelect` (own `size` wins), by CSS to `CapyButton`; group status also via `:has(.capy-input--err, .capy-inputbox--err)`; select menu inside a group gets `capysel__menu--hug` (min-width max-content) so a narrow trigger does not squeeze options.

- T3 (delegated writer): `CapyInputGroup` [`CapySelect` compact (~83px) | `CapyInput` search + `Search` icon + `clearable`]; with `label` the whole group goes in a `CapyField` (label → text input; select gets its own id). Props, debounce, `labels`, count and `role="search"` unchanged; bar wraps (`flex-wrap`).

- Native review (1 lens, reliability, consent granted) over `main..e4184bc`: **approved**, acknowledged (lineage `review-1239b04acf8fbaf1`, authority burned). Dev server restarted (HMR was stale).

## Follow-ups (advisory review findings)
- FIXED (`selectControlId`: inside a group the select keeps its own id; RED 4 failing → GREEN 10/10): `CapyInputGroup.tsx:42-48` — a group with a CapyInput and a CapySelect (no explicit ids) inside one `CapyField` makes both take the field's `controlId` → duplicate ids. `CapyTableFilter` avoids it (select gets its own id), but the documented pattern hits it.
- WARNING: `CapyInput.tsx:179-186` — the clear path (native value setter + synthetic `input` event) has no automated test.
- SUGGESTION: `CapyTableFilter.tsx:94-96` — rebuilt markup (label path, size via context, clear) has no regression test.

## Next step
PR open; merge is the user's call. Fix the duplicate-id follow-up next.
