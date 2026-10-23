// Registro de textos del DS: una clave por componente (o familia) con copy propio.
import type { CapyLabelsOverride } from "../labelsLogic";
import type { CapyTableLabels } from "../data/CapyTable";
import type { CapyTableFilterLabels } from "../data/CapyTableFilter";
import type { CapyPaginationLabels } from "../data/CapyPagination";
import type { CapyBulkBarLabels } from "../feedback/CapyBulkBar";
import type { CapyUnsavedBarLabels } from "../feedback/CapyUnsavedBar";
import type { CapyOfflineBannerLabels } from "../feedback/CapyOfflineBanner";
import type { CapyTourLabels } from "../feedback/CapyTour";
import type { CapyCountdownLabels } from "../feedback/countdownLogic";
import type { CapyDateRangePickerLabels } from "../inputs/CapyDateRangePicker";
import type { CapyFacetedSearchLabels } from "../inputs/CapyFacetedSearch";
import type { CapySelectLabels } from "../inputs/CapySelect";
import type { CapyNumberStepperLabels } from "../inputs/CapyNumberStepper";
import type { CapyFileUploadLabels } from "../inputs/CapyFileUpload";
import type { CapyInputLabels } from "../inputs/CapyInput";
import type { CapyTagInputLabels } from "../inputs/CapyTagInput";
import type { CapyContextSlotLabels } from "../layout/CapyContextSlot";
import type { CapyAccountMenuLabels } from "../layout/CapyAccountMenu";
import type { CapyNotificationBellLabels } from "../layout/CapyNotificationBell";
import type { CapyOffcanvasLabels } from "../overlays/CapyOffcanvas";
import type { CapyPhotoViewLabels } from "../overlays/CapyPhotoView";
import type { CapyShapeSheetLabels } from "../overlays/CapyShapeSheet";
import type { CapySplitModalLabels } from "../overlays/CapySplitModal";
import type { CapyContextPanelLabels } from "../navigation/CapyContextPanel";
import type { CapyWizardLabels } from "../navigation/CapyWizard";
import type { CapyStepsLabels } from "../navigation/CapySteps";
import type { CapyBreadcrumbLabels } from "../navigation/CapyBreadcrumb";
import type { CapyRailLabels } from "../layout/CapyRail";
import type { CapyScrollAreaLabels } from "../layout/CapyScrollArea";
import type { CapyFabLabels } from "../feedback/CapyFab";
import type { CapyRatingLabels } from "../inputs/CapyRating";
import type { CapyCuitInputLabels } from "../inputs/CapyMaskedInput";
import type { CapyLinkLabels } from "./linkLabels";
import type { CapyTagLabels } from "../display/CapyTag";
import type { CapyFileViewerLabels } from "../display/CapyFileViewer";
import type { CapyCommentComposerLabels } from "../display/CapyCommentComposer";
import type { CapyToastLabels } from "../feedback/CapyToastContainer";
import type { CapyAutocompleteLabels } from "../inputs/CapyAutocomplete";
import type { CapyCollapsiblePanelLabels } from "../navigation/CapyCollapsiblePanel";
import type { CapyFilterChipsLabels } from "../navigation/CapyFilterChips";
import type { CapyTreeLabels } from "../navigation/CapyTree";
import type { CapyCanvasFormLabels } from "../overlays/CapyCanvasForm";
import type { CapyCommandPaletteLabels } from "../overlays/CapyCommandPalette";
import type { CapyConfirmLabels } from "../overlays/CapyConfirm";
import type { CapyContextMenuLabels } from "../overlays/CapyContextMenu";
import type { CapyDialogLabels } from "../overlays/CapyDialogHost";
import type { CapyModalLabels } from "../overlays/CapyModal";
import type { UnsavedGuardLabels } from "../../hooks/useUnsavedGuard";

/**
 * Clave → tipo de los textos de cada componente. Es una `interface` a propósito: una app puede
 * sumar sus propias claves por module augmentation (`declare module "@capy/ui" { interface
 * CapyLabelRegistry { … } }`) y usar `useLabels` en sus componentes.
 * `calendar` lo comparten `CapyDatePicker` y `CapyDateRangePicker` (este suma `pickStart`/`pickEnd`).
 * `link` lo comparten los enlaces con `newTab` (`CapyPanelGroup`, `CapyContextPanel`, `CapyRail`,
 * `CapyAccessCard`).
 * `canvasForm` y `unsavedGuard` solo se configuran desde el provider (sin prop `labels` propia).
 */
export interface CapyLabelRegistry {
  accountMenu: CapyAccountMenuLabels;
  autocomplete: CapyAutocompleteLabels;
  breadcrumb: CapyBreadcrumbLabels;
  bulkBar: CapyBulkBarLabels;
  calendar: CapyDateRangePickerLabels;
  canvasForm: CapyCanvasFormLabels;
  collapsiblePanel: CapyCollapsiblePanelLabels;
  commandPalette: CapyCommandPaletteLabels;
  commentComposer: CapyCommentComposerLabels;
  confirm: CapyConfirmLabels;
  contextMenu: CapyContextMenuLabels;
  contextPanel: CapyContextPanelLabels;
  contextSlot: CapyContextSlotLabels;
  countdown: CapyCountdownLabels;
  cuitInput: CapyCuitInputLabels;
  dialog: CapyDialogLabels;
  fab: CapyFabLabels;
  facetedSearch: CapyFacetedSearchLabels;
  fileUpload: CapyFileUploadLabels;
  fileViewer: CapyFileViewerLabels;
  filterChips: CapyFilterChipsLabels;
  input: CapyInputLabels;
  link: CapyLinkLabels;
  modal: CapyModalLabels;
  notificationBell: CapyNotificationBellLabels;
  numberStepper: CapyNumberStepperLabels;
  offcanvas: CapyOffcanvasLabels;
  offlineBanner: CapyOfflineBannerLabels;
  pagination: CapyPaginationLabels;
  photoView: CapyPhotoViewLabels;
  rail: CapyRailLabels;
  rating: CapyRatingLabels;
  scrollArea: CapyScrollAreaLabels;
  select: CapySelectLabels;
  shapeSheet: CapyShapeSheetLabels;
  splitModal: CapySplitModalLabels;
  steps: CapyStepsLabels;
  table: CapyTableLabels;
  tableFilter: CapyTableFilterLabels;
  tag: CapyTagLabels;
  tagInput: CapyTagInputLabels;
  toast: CapyToastLabels;
  tour: CapyTourLabels;
  tree: CapyTreeLabels;
  unsavedBar: CapyUnsavedBarLabels;
  unsavedGuard: UnsavedGuardLabels;
  wizard: CapyWizardLabels;
}

/** Overrides por clave que recibe el provider: cada uno parcial (una clave en `undefined` no pisa). */
export type CapyLabelOverrides = {
  [K in keyof CapyLabelRegistry]?: CapyLabelsOverride<CapyLabelRegistry[K]>;
};
