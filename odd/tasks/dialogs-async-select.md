# dialogs-async-select
Objective: block 2 (imperative dialogs to replace SweetAlert, async/creatable select to replace react-select) plus a mechanical brand rename.
Branch: feat/dialogs-async-select · Delivery: ask-on-risk · Runner: vitest (`pnpm --filter @capy/ui test`), gate `pnpm check`.

## Specs
- S1 Imperative dialogs: "`capyConfirm()` / `capyLoading()` imperativos para reemplazar SweetAlert". `capyConfirm(options): Promise<boolean>` (true on confirm, false on any close), `capyAlert(options): Promise<void>` (single acknowledge button; SweetAlert `simpleAlert` has 553 usages), `capyLoading(message?)` → handle `{ update(message), close() }` plus `capyLoading.run(task, message?)`. Rendered by a `CapyDialogHost` mounted once (like `CapyToastContainer`), FIFO queue, one dialog at a time; calls made before the host mounts wait in the queue.
- S2 Select: "un select async / creatable / con grupos para reemplazar react-select". Groups already exist. Add `loadOptions(query, { signal })` with debounce, abort of stale requests, error message, labels of selected values kept when they leave the loaded options; and `onCreate(text)` that offers "Crear “text”" when no option matches exactly.
- S3 Brand: "el nombre puede que cambie asi qeu debe ser facil mapear el capy en todos lasdso y cambiarlo porotor por las dudas". A tested script renames every `capy`/`Capy`/`CAPY` (contents and file paths of tracked files); a test fails if the brand appears in any other casing.

## Tasks
- T1 S1 imperative dialogs · route: delegated (writer trigger a: parallel with T2, disjoint surfaces, 100+ lines each) · status: pending
- T2 S2 async/creatable select · route: delegated (writer trigger a) · status: pending
- T3 S3 brand rename script + casing invariant · route: inline · status: pending
- T4 docs (README, CHANGELOG, CLAUDE.md) + visual baselines · route: inline · status: pending

## Log
- L1 (2026-10-21) "dale" — approving: "El bloque 2 sería `capyConfirm()` / `capyLoading()` imperativos para reemplazar SweetAlert, más un select async / creatable / con grupos para reemplazar react-select."
- L2 (2026-10-21) "adema el nombre puede que cambie asi qeu debe ser facil mapear el capy en todos lasdso y cambiarlo porotor por las dudas"
- L3 Inventory: brand appears only as `capy` (6811), `Capy` (6487), `CAPY` (1) across 426 tracked text files; `Capy.ai`/`HappyCapy` are third-party names in docs.
