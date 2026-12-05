# UX gaps from the UI UX Pro Max audit (0.48.0)

Objective: close the ten gaps listed in `docs/ux-guidelines/README.md` («Huecos encontrados»), each
with its test, and release them as `@kapiuara/ui` 0.48.0. Branch `feat/huecos-ux`, delivery
`ask-on-risk`, runner `pnpm check` (vitest + typecheck + lint + format) plus `test:visual`.

## Specs

- **S1** (user 2026-12-04, verbatim) «dale metele entonces», answering the proposal «una 0.48 que
  los cierre todos, cada uno con su test». Scope: the ten rows of the gaps table.
- **S2** Each closed gap leaves the README table in the same commit as its fix and its test.
- **S3** A disabled `KapiButton` looks disabled.
- **S4** A `KapiButton` with `loading` keeps focus (no native `disabled`), still never submits or
  fires `onClick`, and announces `aria-disabled` + `aria-busy`.
- **S5** The focusable content of `KapiAppFrame`/`KapiShell` (`tabIndex=-1`) shows no focus ring.
- **S6** A `readOnly` `KapiInput` looks different from an editable one.
- **S7** The `KapiContextSlot` reopen button is out of the tab order while hidden.
- **S8** `KapiTagInput` and `KapiAutocomplete` ignore Enter during IME composition.
- **S9** Long unbroken text (URLs) wraps in alerts, empty states and card bodies.
- **S10** `KapiTable` row hover only applies on devices that hover.
- **S11** `KapiRail` bottom-bar labels that are cut can be read whole.
- **S12** `KapiTabs` reach the touch target size on coarse pointers.

## Tasks

| ID  | Specs  | What                                 | Route  | Status |
| --- | ------ | ------------------------------------ | ------ | ------ |
| T1  | S3, S4 | Button disabled look + loading focus | inline | done   |
| T2  | S5     | Frame content focus ring             | inline | done   |
| T3  | S6     | Read-only input look                 | inline | done   |
| T4  | S7     | Reopen button out of tab order       | inline | done   |
| T5  | S8     | IME guard                            | inline | done   |
| T6  | S9     | overflow-wrap                        | inline | done   |
| T7  | S10    | Hover only on hover devices          | inline | done   |
| T8  | S11    | Rail labels readable                 | inline | done   |
| T9  | S12    | Tabs touch size                      | inline | done   |
| T10 | S1     | Visual reseal, CHANGELOG, 0.48.0     | inline | done   |

## Log

- **L1** (2026-12-04, user, verbatim) «dale metele entonces».
- **L2** (2026-12-04) All ten gaps closed with RED→GREEN tests (CSS ones in
  `src/styles/uxGaps048.test.ts`, mutation-checked for the hover rule). Decisions: the base-class
  rules (disabled button, read-only field) live in `kapi.css` because `cssRules` showed components
  that draw those classes without importing the co-located sheets; base ceiling raised to 94.800.
  T8 became a `shortLabel` API because Chromium on Linux has no Spanish hyphenation dictionary.
  Verified in the demo (Chromium, phone bar and states). `pnpm check` green (6288 tests; the
  `KapiTable.tsx` exhaustive-deps warning is pre-existing on main). `test:visual:update`: 495
  passed, 66 baselines moved, sampled: all are disabled buttons that now look disabled.
