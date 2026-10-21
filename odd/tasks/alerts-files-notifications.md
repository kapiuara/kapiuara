# alerts-files-notifications
Objective: imperative dialogs at parity with ucugestionfront's `useCustomAlert`, then block 3 (file viewer + download, notification bell, minute step).
Branch: feat/alerts-files-notifications · Delivery: ask-on-risk · Runner: vitest (`pnpm --filter @capy/ui exec vitest run --maxWorkers=1 <paths>`), gate `pnpm check` (tests with `--maxWorkers=2`: RAM is limited).

## Specs
- S1 Dialog parity: "analzia el hoos de useCustomAlert o algo asi fiajte los ientes tipos de alertas a ver si aca podemos tner lo mismo". ucugestionfront usage: simpleAlert 553, loadingAlert 204, showConfirmAlert 161, closeAllAlerts 16, others 0. Needed: (a) opening a confirm/alert closes open loadings (SweetAlert shows one alert at a time; the dominant pattern is `loadingAlert(); api().then(() => simpleAlert(success))`); (b) `onConfirm` async option on capyConfirm: confirm button shows a spinner, dialog stays open, a rejection shows its message inside the dialog and keeps it open, success resolves `true` and closes; (c) `capyCloseDialogs()` settles every queued dialog as closed and closes all loadings; (d) confirm variants `info` and `question`.
- S2 File viewer + download: "dal esegui con los bloques" (block 3: "visor de PDF y archivos + hook de descarga de blobs"). ucugestionfront uses file-saver `saveAs` (3), manual `a.download` (5), `createObjectURL` (6 files), `<object>` for PDFs (3).
- S3 Notification bell (block 3: "campana de notificaciones"). ucugestionfront `NotificationDropdown`: badge with unread count, list with unread highlight, click marks read and navigates, "marcar todas leídas", "Ver todas".
- S4 `minuteStep` on CapyDatePicker time column (time/datetime already exist).

## Tasks
- T1 S1 · route: delegated (writer trigger a, parallel with T2/T3) · status: pending
- T2 S2 · route: delegated (writer trigger a) · status: pending
- T3 S3 · route: delegated (writer trigger a) · status: pending
- T4 S4 · route: inline (<100 lines) · status: pending
- T5 docs + visual baselines · route: inline · status: pending

## Log
- L1 (2026-10-21) "entra a /prog/ucu/ucugestionfrot ny analzia el hoos de useCustomAlert o algo asi fiajte los ientes tipos de alertas a ver si aca podemos tner lo mismo  y dal esegui con los bloques"
- L2 Read-only analysis of ucugestionfront `src/utility/hooks/useCustomAlert.js` and `NotificationDropdown.jsx`; CapyDatePicker already has `mode="time" | "datetime"` (block 3 TimePicker reduces to `minuteStep`).
