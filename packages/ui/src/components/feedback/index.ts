// Feedback · alertas, toasts, skeleton, fab, tour…
export { KapiAlert, alertRole, DEFAULT_ALERT_LABELS } from "./KapiAlert";
export type {
  KapiAlertLabels,
  KapiAlertProps,
  KapiAlertRole,
  KapiAlertTone,
  KapiAlertVariant
} from "./KapiAlert";
export { KapiToastContainer, DEFAULT_TOAST_LABELS } from "./KapiToastContainer";
export type { KapiToastContainerProps, KapiToastLabels } from "./KapiToastContainer";
export {
  kapiToast,
  toastStore,
  createToastStore,
  TOAST_ACTION_DURATION,
  TOAST_DEFAULT_DURATION
} from "./toastStore";
export type {
  KapiToastAction,
  KapiToastItem,
  KapiToastMessage,
  KapiToastOptions,
  KapiToastPromiseMessages,
  KapiToastShowOptions,
  KapiToastStore,
  KapiToastStoreOptions,
  KapiToastTone,
  KapiToastUpdate,
  KapiToastVariant
} from "./toastStore";
export { KapiSkeleton } from "./KapiSkeleton";
export type { KapiSkeletonProps } from "./KapiSkeleton";
export { KapiFab, DEFAULT_FAB_LABELS } from "./KapiFab";
export type {
  KapiFabAction,
  KapiFabLabels,
  KapiFabPanelApi,
  KapiFabPlacement,
  KapiFabProps
} from "./KapiFab";
export { KapiTour, useKapiTour } from "./KapiTour";
export type { KapiTourLabels, KapiTourProps } from "./KapiTour";
export { TOUR_STORAGE_KEY, tourStorageKey } from "./tourLogic";
export type { TourStep as KapiTourStep } from "./tourLogic";
export { KapiProgress } from "./KapiProgress";
export type { KapiProgressProps, KapiProgressSize } from "./KapiProgress";
export { circleDash, clampPercent, formatPercent, progressClasses } from "./progressLogic";
export type { KapiProgressTone } from "./progressLogic";
export { KapiEmpty } from "./KapiEmpty";
export type { KapiEmptyProps } from "./KapiEmpty";
export { KapiCountdown } from "./KapiCountdown";
export type { KapiCountdownProps } from "./KapiCountdown";
export { KapiUnsavedBar, DEFAULT_UNSAVED_BAR_LABELS } from "./KapiUnsavedBar";
export type { KapiUnsavedBarProps, KapiUnsavedBarLabels } from "./KapiUnsavedBar";
export { KapiBulkBar, DEFAULT_BULK_BAR_LABELS } from "./KapiBulkBar";
export type { KapiBulkBarProps, KapiBulkBarLabels } from "./KapiBulkBar";
export { selectedCountLabel } from "./bulkBarLogic";
export { KapiOfflineBanner, DEFAULT_OFFLINE_BANNER_LABELS } from "./KapiOfflineBanner";
export type { KapiOfflineBannerProps, KapiOfflineBannerLabels } from "./KapiOfflineBanner";
export {
  DEFAULT_RESTORED_DURATION,
  nextOfflineBannerPhase,
  offlineBannerClasses
} from "./offlineBannerLogic";
export type { KapiOfflineBannerPhase } from "./offlineBannerLogic";
export {
  DEFAULT_COUNTDOWN_LABELS,
  DEFAULT_COUNTDOWN_LOCALE,
  bucketFor,
  // Renombrados sólo acá, en la salida: adentro de `feedback/` los nombres cortos se leen bien,
  // pero como nombres públicos de la librería no dicen de qué hablan. `describe` además choca con
  // el global del runner de tests, así que el auto-import de un editor lo ofrece dentro de un
  // archivo de tests. La lógica sigue llamándose igual en `countdownLogic.ts`.
  breakdown as countdownBreakdown,
  chipText,
  describe as describeCountdown,
  formatClock,
  formatDuration,
  parseTarget,
  remainingMs,
  resolveTones
} from "./countdownLogic";
export type {
  KapiCountdownBucket,
  KapiCountdownLabels,
  KapiCountdownTarget,
  KapiCountdownToneMap,
  KapiCountdownUnitForms,
  KapiCountdownTone
} from "./countdownLogic";
