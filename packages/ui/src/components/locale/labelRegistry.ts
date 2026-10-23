// Registro de textos del DS: una clave por componente (o familia) con copy propio.
import type { KapiuaraLabelsOverride } from "../labelsLogic";
import type { KapiuaraTableLabels } from "../data/KapiuaraTable";
import type { KapiuaraTableFilterLabels } from "../data/KapiuaraTableFilter";
import type { KapiuaraPaginationLabels } from "../data/KapiuaraPagination";
import type { KapiuaraBulkBarLabels } from "../feedback/KapiuaraBulkBar";
import type { KapiuaraUnsavedBarLabels } from "../feedback/KapiuaraUnsavedBar";
import type { KapiuaraOfflineBannerLabels } from "../feedback/KapiuaraOfflineBanner";
import type { KapiuaraTourLabels } from "../feedback/KapiuaraTour";
import type { KapiuaraCountdownLabels } from "../feedback/countdownLogic";
import type { KapiuaraDateRangePickerLabels } from "../inputs/KapiuaraDateRangePicker";
import type { KapiuaraFacetedSearchLabels } from "../inputs/KapiuaraFacetedSearch";
import type { KapiuaraSelectLabels } from "../inputs/KapiuaraSelect";
import type { KapiuaraNumberStepperLabels } from "../inputs/KapiuaraNumberStepper";
import type { KapiuaraFileUploadLabels } from "../inputs/KapiuaraFileUpload";
import type { KapiuaraInputLabels } from "../inputs/KapiuaraInput";
import type { KapiuaraTagInputLabels } from "../inputs/KapiuaraTagInput";
import type { KapiuaraContextSlotLabels } from "../layout/KapiuaraContextSlot";
import type { KapiuaraAccountMenuLabels } from "../layout/KapiuaraAccountMenu";
import type { KapiuaraNotificationBellLabels } from "../layout/KapiuaraNotificationBell";
import type { KapiuaraOffcanvasLabels } from "../overlays/KapiuaraOffcanvas";
import type { KapiuaraPhotoViewLabels } from "../overlays/KapiuaraPhotoView";
import type { KapiuaraShapeSheetLabels } from "../overlays/KapiuaraShapeSheet";
import type { KapiuaraSplitModalLabels } from "../overlays/KapiuaraSplitModal";
import type { KapiuaraContextPanelLabels } from "../navigation/KapiuaraContextPanel";
import type { KapiuaraWizardLabels } from "../navigation/KapiuaraWizard";
import type { KapiuaraStepsLabels } from "../navigation/KapiuaraSteps";
import type { KapiuaraBreadcrumbLabels } from "../navigation/KapiuaraBreadcrumb";
import type { KapiuaraRailLabels } from "../layout/KapiuaraRail";
import type { KapiuaraScrollAreaLabels } from "../layout/KapiuaraScrollArea";
import type { KapiuaraFabLabels } from "../feedback/KapiuaraFab";
import type { KapiuaraRatingLabels } from "../inputs/KapiuaraRating";
import type { KapiuaraCuitInputLabels } from "../inputs/KapiuaraMaskedInput";
import type { KapiuaraLinkLabels } from "./linkLabels";
import type { KapiuaraTagLabels } from "../display/KapiuaraTag";
import type { KapiuaraFileViewerLabels } from "../display/KapiuaraFileViewer";
import type { KapiuaraCommentComposerLabels } from "../display/KapiuaraCommentComposer";
import type { KapiuaraToastLabels } from "../feedback/KapiuaraToastContainer";
import type { KapiuaraAutocompleteLabels } from "../inputs/KapiuaraAutocomplete";
import type { KapiuaraCollapsiblePanelLabels } from "../navigation/KapiuaraCollapsiblePanel";
import type { KapiuaraFilterChipsLabels } from "../navigation/KapiuaraFilterChips";
import type { KapiuaraTreeLabels } from "../navigation/KapiuaraTree";
import type { KapiuaraCanvasFormLabels } from "../overlays/KapiuaraCanvasForm";
import type { KapiuaraCommandPaletteLabels } from "../overlays/KapiuaraCommandPalette";
import type { KapiuaraConfirmLabels } from "../overlays/KapiuaraConfirm";
import type { KapiuaraContextMenuLabels } from "../overlays/KapiuaraContextMenu";
import type { KapiuaraDialogLabels } from "../overlays/KapiuaraDialogHost";
import type { KapiuaraModalLabels } from "../overlays/KapiuaraModal";
import type { UnsavedGuardLabels } from "../../hooks/useUnsavedGuard";

/**
 * Clave → tipo de los textos de cada componente. Es una `interface` a propósito: una app puede
 * sumar sus propias claves por module augmentation (`declare module "@kapiuara/ui" { interface
 * KapiuaraLabelRegistry { … } }`) y usar `useLabels` en sus componentes.
 * `calendar` lo comparten `KapiuaraDatePicker` y `KapiuaraDateRangePicker` (este suma `pickStart`/`pickEnd`).
 * `link` lo comparten los enlaces con `newTab` (`KapiuaraPanelGroup`, `KapiuaraContextPanel`, `KapiuaraRail`,
 * `KapiuaraAccessCard`).
 * `canvasForm` y `unsavedGuard` solo se configuran desde el provider (sin prop `labels` propia).
 */
export interface KapiuaraLabelRegistry {
  accountMenu: KapiuaraAccountMenuLabels;
  autocomplete: KapiuaraAutocompleteLabels;
  breadcrumb: KapiuaraBreadcrumbLabels;
  bulkBar: KapiuaraBulkBarLabels;
  calendar: KapiuaraDateRangePickerLabels;
  canvasForm: KapiuaraCanvasFormLabels;
  collapsiblePanel: KapiuaraCollapsiblePanelLabels;
  commandPalette: KapiuaraCommandPaletteLabels;
  commentComposer: KapiuaraCommentComposerLabels;
  confirm: KapiuaraConfirmLabels;
  contextMenu: KapiuaraContextMenuLabels;
  contextPanel: KapiuaraContextPanelLabels;
  contextSlot: KapiuaraContextSlotLabels;
  countdown: KapiuaraCountdownLabels;
  cuitInput: KapiuaraCuitInputLabels;
  dialog: KapiuaraDialogLabels;
  fab: KapiuaraFabLabels;
  facetedSearch: KapiuaraFacetedSearchLabels;
  fileUpload: KapiuaraFileUploadLabels;
  fileViewer: KapiuaraFileViewerLabels;
  filterChips: KapiuaraFilterChipsLabels;
  input: KapiuaraInputLabels;
  link: KapiuaraLinkLabels;
  modal: KapiuaraModalLabels;
  notificationBell: KapiuaraNotificationBellLabels;
  numberStepper: KapiuaraNumberStepperLabels;
  offcanvas: KapiuaraOffcanvasLabels;
  offlineBanner: KapiuaraOfflineBannerLabels;
  pagination: KapiuaraPaginationLabels;
  photoView: KapiuaraPhotoViewLabels;
  rail: KapiuaraRailLabels;
  rating: KapiuaraRatingLabels;
  scrollArea: KapiuaraScrollAreaLabels;
  select: KapiuaraSelectLabels;
  shapeSheet: KapiuaraShapeSheetLabels;
  splitModal: KapiuaraSplitModalLabels;
  steps: KapiuaraStepsLabels;
  table: KapiuaraTableLabels;
  tableFilter: KapiuaraTableFilterLabels;
  tag: KapiuaraTagLabels;
  tagInput: KapiuaraTagInputLabels;
  toast: KapiuaraToastLabels;
  tour: KapiuaraTourLabels;
  tree: KapiuaraTreeLabels;
  unsavedBar: KapiuaraUnsavedBarLabels;
  unsavedGuard: UnsavedGuardLabels;
  wizard: KapiuaraWizardLabels;
}

/** Overrides por clave que recibe el provider: cada uno parcial (una clave en `undefined` no pisa). */
export type KapiuaraLabelOverrides = {
  [K in keyof KapiuaraLabelRegistry]?: KapiuaraLabelsOverride<KapiuaraLabelRegistry[K]>;
};
