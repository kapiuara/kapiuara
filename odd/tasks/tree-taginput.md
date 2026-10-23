# tree-taginput

## Objective

Add the two components the front audit found missing for ucugestión (a tree for org units/careers and a multi-value text field) and make CI build the demo so a broken catalog never merges.

## Why

- No Tree/TreeView and no TagInput exist under any name; ucugestión needs hierarchical selection (units, careers) and free multi-value entry (emails, codes).
- CI runs check + library build only; `build:demo` can break silently.

## Scope

- T1 CI: run `pnpm --filter @kapiuara/ui build:demo` and upload `dist-demo` as a workflow artifact (private repo: no Pages).
- T2 `KapiuaraTree` (navigation): WAI-ARIA tree pattern. Data by props (`nodes: { id, label, children?, disabled? }[]`), controlled/uncontrolled `expanded` and `selected` (single, optional `multiple` with `aria-multiselectable`), `onSelect`, roving tabindex, keys Up/Down/Left/Right/Home/End/Enter/Space and type-ahead, `renderLabel` for rich content, lazy children via `onExpand` + `loading` per node optional. Logic in `treeLogic.ts` (flatten visible, next/prev/parent/first-child, type-ahead) tested; DOM test + axe; passthrough; labels if it has copy; demo view.
- T3 `KapiuaraTagInput` (inputs): text input producing `string[]` (`value`/`onChange(values)`), commit on Enter/comma/paste-split/blur, Backspace on empty removes last, chips removable (reuse `KapiuaraTag` look), `validate?(text) => string | null` per tag, `maxTags`, dedupe, field contract (`name` as repeated hidden inputs, `onBlur`, `ref`, `invalid`/`required`, `KapiuaraField`), labels, logic in `tagInputLogic.ts` tested, DOM test + axe, passthrough, demo view.

## Constraints

- Zero runtime deps; conventions of CLAUDE.md (ref as prop, named exports, passthrough, locale, field contract, tokens only, motion system).

## Delivery

Single PR, one commit per task. Route: delegated writer.

## Checks

`pnpm check`, `pnpm build`, `pnpm --filter @kapiuara/ui build:demo` from `kapiuara/`, green.

## Tasks

- [x] T1 CI demo build (route: delegated writer)
- [x] T2 KapiuaraTree (route: delegated writer)
- [x] T3 KapiuaraTagInput (route: delegated writer)
- [x] T4 Review advisories (route: delegated writer)
- [x] T5 T4 review follow-ups (route: delegated writer)

## Progress / evidence

- T1: `ci.yml` runs `pnpm --filter @kapiuara/ui build:demo` after `pnpm build` and uploads `packages/ui/dist-demo` with `actions/upload-artifact` (name `demo`, retention 14 days; pinned in T4 to `ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2`); CLAUDE.md CI line updated. RED/GREEN: not applicable (CI config, no runnable test). Check: `pnpm --filter @kapiuara/ui build:demo` green locally. Commit: `abdf9b5`.
- T2: `KapiuaraTree` + `treeLogic.ts` (flattenVisible, findAncestors, resolveTabStop, toggles, matchTypeahead, treeKeyAction), CSS in `navigation.css` (chevron uses `--kapiuara-dur-fast` + `--kapiuara-ease`), label key `tree`, navigation barrel, demo view `TreeDemo` (org units, multiple, lazy children). RED: `treeLogic.test.ts` failed before `treeLogic.ts` existed (module not found); GREEN: 24 logic tests + 8 DOM tests (axe) pass. Checks: ui vitest 148 files / 1448 tests green, typecheck clean, lint 0 errors (3 pre-existing warnings), format:check clean, `build:demo` green. Commit: `862f3d6`.
- T3: `KapiuaraTagInput` + `tagInputLogic.ts` (splitTags, hasSeparator, splitDraft, spliceText, addTags with validate/maxTags/dedupe, removeTagAt), `KapiuaraTagInput.css`, label key `tagInput`, inputs barrel, demo view `TagInputDemo`. RED: `tagInputLogic.test.ts` failed before `tagInputLogic.ts` existed (unresolved import); GREEN: 11 logic tests + 10 DOM tests (axe, field contract) pass. Final checks from `kapiuara/`: `pnpm check` green (ui 150 files / 1469 tests, access 5 / 40; 3 pre-existing lint warnings), `pnpm build` green, `pnpm --filter @kapiuara/ui build:demo` green. Commit: `5dab8dd`.
- T4 (native review advisories): KapiuaraTree DOM ids from `useId` + visible index (ids with spaces/special chars keep `aria-labelledby`/`aria-describedby`); handled keys (arrows, Home/End, Enter, Space, `*`) always `preventDefault`, `*`/non-printable never feed the type-ahead; `onExpand` only for `needsChildren` nodes (lazy, unloaded, not loading), demo guard removed; explicit action switch, `fromIndex` guarded at the call site with simplified modulo; KapiuaraTagInput `commit(candidates, tail)`, `validate` returning `""` counts as valid, `TagRejection` as a discriminated union (dead fallbacks dropped); logic helpers removed from the public barrels (only `KapiuaraTreeNode` type stays); CI pins `actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2`. RED: 5 new tests failed before the fix (needsChildren, empty validate, odd ids + axe, boundary preventDefault, onExpand contract; the 3 DOM ones re-confirmed against the T2 component); GREEN after. Coverage tests added (pass by design): controlled `selected`, uncontrolled tag input add/remove. Commit: `f06582b`.
- T5 (T4 review follow-ups): `expandNode`/`collapseNode` guard disabled/non-expandable nodes and membership (no duplicate ids, also in `*`); `TREE_KEYS` exported from `treeLogic.ts` (internal) as the single source for handled keys; Enter/Space and type-ahead only when the event target is the treeitem, so controls from `renderLabel` activate natively (documented in its JSDoc); `onExpand` JSDoc + CHANGELOG: clear `loading` after a failed fetch to retry; CHANGELOG notes the logic helpers are internal. RED: `TREE_KEYS` test (missing export) and the `renderLabel` Enter/Space test failed before the fix; the disabled-parent keyboard and `*` no-duplicate tests passed already (treeKeyAction filtered them) and stay as regression checks. GREEN after. Checks: `pnpm check`, `pnpm build`, `build:demo` green. Commit: T5 `fix(ui): ...`.

## Next step

Open the PR from `feat/tree-taginput` (human decision).
