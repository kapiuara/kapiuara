# dialogs-async-select

Objective: block 2 (imperative dialogs to replace SweetAlert, async/creatable select to replace react-select) plus a mechanical brand rename.
Branch: feat/dialogs-async-select · Delivery: ask-on-risk · Runner: vitest (`pnpm --filter @kapiuara/ui test`), gate `pnpm check`.

## Specs

- S1 Imperative dialogs: "`kapiuaraConfirm()` / `kapiuaraLoading()` imperativos para reemplazar SweetAlert". `kapiuaraConfirm(options): Promise<boolean>` (true on confirm, false on any close), `kapiuaraAlert(options): Promise<void>` (single acknowledge button; SweetAlert `simpleAlert` has 553 usages), `kapiuaraLoading(message?)` → handle `{ update(message), close() }` plus `kapiuaraLoading.run(task, message?)`. Rendered by a `KapiuaraDialogHost` mounted once (like `KapiuaraToastContainer`), FIFO queue, one dialog at a time; calls made before the host mounts wait in the queue.
- S2 Select: "un select async / creatable / con grupos para reemplazar react-select". Groups already exist. Add `loadOptions(query, { signal })` with debounce, abort of stale requests, error message, labels of selected values kept when they leave the loaded options; and `onCreate(text)` that offers "Crear “text”" when no option matches exactly.
- S3 Brand: "el nombre puede que cambie asi qeu debe ser facil mapear el kapiuara en todos lasdso y cambiarlo porotor por las dudas". A tested script renames every `kapiuara`/`Kapiuara`/`KAPIUARA` (contents and file paths of tracked files); a test fails if the brand appears in any other casing.

## Tasks

- T1 S1 imperative dialogs · route: delegated (writer trigger a: parallel with T2, disjoint surfaces, 100+ lines each) · status: done · ef1cc87, 780497a, 6365545
- T2 S2 async/creatable select · route: delegated (writer trigger a) · status: done · caa2cb3, dd26daa, 6365545
- T3 S3 brand rename script + casing invariant · route: inline · status: done · fba21fb
- T4 docs (README, CHANGELOG, CLAUDE.md) + visual baselines · route: inline · status: done · 3c56771, cd849a1

## Log

- L1 (2026-10-21) "dale" — approving: "El bloque 2 sería `kapiuaraConfirm()` / `kapiuaraLoading()` imperativos para reemplazar SweetAlert, más un select async / creatable / con grupos para reemplazar react-select."
- L2 (2026-10-21) "adema el nombre puede que cambie asi qeu debe ser facil mapear el kapiuara en todos lasdso y cambiarlo porotor por las dudas"
- L3 Inventory: brand appears only as `kapiuara` (6811), `Kapiuara` (6487), `KAPIUARA` (1) across 426 tracked text files; `Capy.ai`/`HappyCapy` are third-party names in docs.
- L4 Smoke: real rename to `zorro` in a scratch clone → install, `pnpm -r format`, `pnpm check` (1524 tests), `build`, `build:demo` green; found and fixed a non-atomic write and an off-casing in a comment.
- L5 Native review: all 7 commits approved (rename, dialogs, select, docs, two correction batches, follow-up). Accepted advisories: no `confirmLabel` alias (never released); `console.error` on onCreate rejection kept (was an unhandled rejection before).
- L6 Gate: `pnpm check` steps green; ui 1593 tests with `--maxWorkers=2` (a full parallel run crashed the machine for RAM while other projects were running).
