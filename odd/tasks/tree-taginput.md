# tree-taginput

## Objective

Add the two components the front audit found missing for ucugestión (a tree for org units/careers and a multi-value text field) and make CI build the demo so a broken catalog never merges.

## Why

- No Tree/TreeView and no TagInput exist under any name; ucugestión needs hierarchical selection (units, careers) and free multi-value entry (emails, codes).
- CI runs check + library build only; `build:demo` can break silently.

## Scope

- T1 CI: run `pnpm --filter @capy/ui build:demo` and upload `dist-demo` as a workflow artifact (private repo: no Pages).
- T2 `CapyTree` (navigation): WAI-ARIA tree pattern. Data by props (`nodes: { id, label, children?, disabled? }[]`), controlled/uncontrolled `expanded` and `selected` (single, optional `multiple` with `aria-multiselectable`), `onSelect`, roving tabindex, keys Up/Down/Left/Right/Home/End/Enter/Space and type-ahead, `renderLabel` for rich content, lazy children via `onExpand` + `loading` per node optional. Logic in `treeLogic.ts` (flatten visible, next/prev/parent/first-child, type-ahead) tested; DOM test + axe; passthrough; labels if it has copy; demo view.
- T3 `CapyTagInput` (inputs): text input producing `string[]` (`value`/`onChange(values)`), commit on Enter/comma/paste-split/blur, Backspace on empty removes last, chips removable (reuse `CapyTag` look), `validate?(text) => string | null` per tag, `maxTags`, dedupe, field contract (`name` as repeated hidden inputs, `onBlur`, `ref`, `invalid`/`required`, `CapyField`), labels, logic in `tagInputLogic.ts` tested, DOM test + axe, passthrough, demo view.

## Constraints

- Zero runtime deps; conventions of CLAUDE.md (ref as prop, named exports, passthrough, locale, field contract, tokens only, motion system).

## Delivery

Single PR, one commit per task. Route: delegated writer.

## Checks

`pnpm check`, `pnpm build`, `pnpm --filter @capy/ui build:demo` from `capy/`, green.

## Tasks

- [x] T1 CI demo build (route: delegated writer)
- [x] T2 CapyTree (route: delegated writer)
- [x] T3 CapyTagInput (route: delegated writer)

## Progress / evidence

- T1: `ci.yml` runs `pnpm --filter @capy/ui build:demo` after `pnpm build` and uploads `packages/ui/dist-demo` with `actions/upload-artifact@v4` (name `demo`, retention 14 days); CLAUDE.md CI line updated. RED/GREEN: not applicable (CI config, no runnable test). Check: `pnpm --filter @capy/ui build:demo` green locally. Commit: see `git log` (`ci: ...`).
- T2: `CapyTree` + `treeLogic.ts` (flattenVisible, findAncestors, resolveTabStop, toggles, matchTypeahead, treeKeyAction), CSS in `navigation.css` (chevron uses `--capy-dur-fast` + `--capy-ease`), label key `tree`, navigation barrel, demo view `TreeDemo` (org units, multiple, lazy children). RED: `treeLogic.test.ts` failed before `treeLogic.ts` existed (module not found); GREEN: 24 logic tests + 8 DOM tests (axe) pass. Checks: ui vitest 148 files / 1448 tests green, typecheck clean, lint 0 errors (3 pre-existing warnings), format:check clean, `build:demo` green. Commit: `feat(ui): ...CapyTree`.
- T3: `CapyTagInput` + `tagInputLogic.ts` (splitTags, hasSeparator, splitDraft, spliceText, addTags with validate/maxTags/dedupe, removeTagAt), `CapyTagInput.css`, label key `tagInput`, inputs barrel, demo view `TagInputDemo`. RED: `tagInputLogic.test.ts` failed before `tagInputLogic.ts` existed (unresolved import); GREEN: 11 logic tests + 10 DOM tests (axe, field contract) pass. Final checks from `capy/`: `pnpm check` green (ui 150 files / 1469 tests, access 5 / 40; 3 pre-existing lint warnings), `pnpm build` green, `pnpm --filter @capy/ui build:demo` green. Commit: `feat(ui): ...CapyTagInput`.

## Next step

Open the PR from `feat/tree-taginput` (human decision).
