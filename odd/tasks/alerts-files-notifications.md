# alerts-files-notifications

Objective: imperative dialogs at parity with ucugestionfront's `useCustomAlert`, then block 3 (file viewer + download, notification bell, minute step).
Branch: feat/alerts-files-notifications · Delivery: ask-on-risk · Runner: vitest (`pnpm --filter @kapiuara/ui exec vitest run --maxWorkers=1 <paths>`), gate `pnpm check` (tests with `--maxWorkers=2`: RAM is limited).

## Specs

- S1 Dialog parity: "analzia el hoos de useCustomAlert o algo asi fiajte los ientes tipos de alertas a ver si aca podemos tner lo mismo". ucugestionfront usage: simpleAlert 553, loadingAlert 204, showConfirmAlert 161, closeAllAlerts 16, others 0. Needed: (a) opening a confirm/alert closes open loadings (SweetAlert shows one alert at a time; the dominant pattern is `loadingAlert(); api().then(() => simpleAlert(success))`); (b) `onConfirm` async option on kapiuaraConfirm: confirm button shows a spinner, dialog stays open, a rejection shows its message inside the dialog and keeps it open, success resolves `true` and closes; (c) `kapiuaraCloseDialogs()` settles every queued dialog as closed and closes all loadings; (d) confirm variants `info` and `question`.
- S2 File viewer + download: "dal esegui con los bloques" (block 3: "visor de PDF y archivos + hook de descarga de blobs"). ucugestionfront uses file-saver `saveAs` (3), manual `a.download` (5), `createObjectURL` (6 files), `<object>` for PDFs (3).
- S3 Notification bell (block 3: "campana de notificaciones"). ucugestionfront `NotificationDropdown`: badge with unread count, list with unread highlight, click marks read and navigates, "marcar todas leídas", "Ver todas".
- S4 `minuteStep` on KapiuaraDatePicker time column (time/datetime already exist).

## Tasks

- T1 S1 · route: delegated (writer trigger a, parallel with T2/T3) · status: done · e22c507, 2e569e1
- T2 S2 · route: delegated (writer trigger a) · status: done · 148358e, 66fc392, 0e7ce2b
- T3 S3 · route: delegated (writer trigger a) · status: done · 8f4aabb, 2e569e1
- T4 S4 · route: inline (<100 lines) · status: done · 840a5d7
- T5 docs + visual baselines · route: inline · status: done · 892410c

## Log

- L1 (2026-10-21) "entra a /prog/ucu/ucugestionfrot ny analzia el hoos de useCustomAlert o algo asi fiajte los ientes tipos de alertas a ver si aca podemos tner lo mismo y dal esegui con los bloques"
- L2 Read-only analysis of ucugestionfront `src/utility/hooks/useCustomAlert.js` and `NotificationDropdown.jsx`; KapiuaraDatePicker already has `mode="time" | "datetime"` (block 3 TimePicker reduces to `minuteStep`).
- L3 Native review per commit: 840a5d7, e22c507, 8f4aabb, 148358e approved (granted). 892410c (docs only): review start returned `invalid_request`, recorded as unavailable.
- L4 Correction batch 2e569e1 + 66fc392: run-owned loadings survive a queued dialog (hidden, closeAll still clears them); confirmErrorMessage never throws and is internal; bell guards invalid Date and truncates relative time; bell helpers off the barrel; viewer URL scheme allowlist, fileKind extension-first, host-only URL → null; docs for unsandboxed PDF and onConfirm that must settle. Both approved.
- L5 Review of 66fc392 found the allowlist bypassable with tab/newline or leading C0 controls; fixed in 0e7ce2b (approved). Gate: typecheck, lint, format OK; ui 1716 tests, access 40; visual 61 passed, no baseline change.
