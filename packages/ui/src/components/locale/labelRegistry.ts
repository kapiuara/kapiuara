// Registro de textos del DS: una clave por componente (o familia) con copy propio.
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiChartLabels } from "../data/chartFrame";
import type { KapiEventCalendarLabels } from "../data/KapiEventCalendar";
import type { KapiHeatmapLabels } from "../data/KapiHeatmap";
import type { KapiSparklineLabels } from "../data/KapiSparkline";
import type { KapiTableLabels } from "../data/KapiTable";
import type { KapiTableFilterLabels } from "../data/KapiTableFilter";
import type { KapiPaginationLabels } from "../data/KapiPagination";
import type { KapiAlertLabels } from "../feedback/KapiAlert";
import type { KapiEmptyLabels } from "../feedback/KapiEmpty";
import type { KapiSpinnerLabels } from "../feedback/KapiSpinner";
import type { KapiBrandLoaderLabels } from "../feedback/KapiBrandLoader";
import type { KapiShortcutsHelpLabels } from "../overlays/KapiShortcutsHelp";
import type { KapiViewportLabels } from "../overlays/KapiViewport";
import type { KapiImageViewerLabels } from "../overlays/KapiImageViewer";
import type { KapiBulkBarLabels } from "../feedback/KapiBulkBar";
import type { KapiUnsavedBarLabels } from "../feedback/KapiUnsavedBar";
import type { KapiOfflineBannerLabels } from "../feedback/KapiOfflineBanner";
import type { KapiTourLabels } from "../feedback/KapiTour";
import type { KapiCountdownLabels } from "../feedback/countdownLogic";
import type { KapiDateRangePickerLabels } from "../inputs/KapiDateRangePicker";
import type { KapiFacetedSearchLabels } from "../inputs/KapiFacetedSearch";
import type { KapiSearchChipLabels } from "../inputs/KapiSearchChip";
import type { KapiSelectLabels } from "../inputs/KapiSelect";
import type { KapiChecklistLabels } from "../inputs/KapiChecklist";
import type { KapiNumberStepperLabels } from "../inputs/KapiNumberStepper";
import type { KapiPinInputLabels } from "../inputs/KapiPinInput";
import type { KapiPasswordRequirementsLabels } from "../inputs/KapiPasswordRequirements";
import type { KapiCodeBlockLabels } from "../display/KapiCodeBlock";
import type { KapiCalloutLabels } from "../display/KapiCallout";
import type { KapiDiffLabels } from "../display/KapiDiff";
import type { KapiTocLabels } from "../navigation/KapiToc";
import type { KapiSkipLinkLabels } from "../navigation/KapiSkipLink";
import type { KapiPrevNextLabels } from "../navigation/KapiPrevNext";
import type { KapiHeadingAnchorLabels } from "../display/KapiHeadingAnchor";
import type { KapiDragHandleLabels } from "../inputs/KapiDragHandle";
import type { KapiAppFooterLabels } from "../layout/KapiAppFooter";
import type { KapiFileUploadLabels } from "../inputs/KapiFileUpload";
import type { KapiCopyButtonLabels } from "../inputs/KapiCopyButton";
import type { KapiInputLabels } from "../inputs/KapiInput";
import type { KapiTagInputLabels } from "../inputs/KapiTagInput";
import type { KapiContextSlotLabels } from "../layout/KapiContextSlot";
import type { KapiPageHeaderLabels } from "../layout/KapiPageHeader";
import type { KapiAccountMenuLabels } from "../layout/KapiAccountMenu";
import type { KapiAccountButtonLabels } from "../layout/KapiAccountButton";
import type { KapiAppLauncherLabels } from "../layout/KapiAppLauncher";
import type { KapiNotificationBellLabels } from "../layout/KapiNotificationBell";
import type { KapiOffcanvasLabels } from "../overlays/KapiOffcanvas";
import type { KapiPhotoViewLabels } from "../overlays/KapiPhotoView";
import type { KapiShapeSheetLabels } from "../overlays/KapiShapeSheet";
import type { KapiSplitModalLabels } from "../overlays/KapiSplitModal";
import type { KapiContextPanelLabels } from "../navigation/KapiContextPanel";
import type { KapiWizardLabels } from "../navigation/KapiWizard";
import type { KapiStepsLabels } from "../navigation/KapiSteps";
import type { KapiBreadcrumbLabels } from "../navigation/KapiBreadcrumb";
import type { KapiRailLabels } from "../layout/KapiRail";
import type { KapiProductCardLabels } from "../layout/KapiProductCard";
import type { KapiBottomNavLabels } from "../navigation/KapiBottomNav";
import type { KapiScrollAreaLabels } from "../layout/KapiScrollArea";
import type { KapiFabLabels } from "../feedback/KapiFab";
import type { KapiRatingLabels } from "../inputs/KapiRating";
import type { KapiCuitInputLabels } from "../inputs/KapiMaskedInput";
import type { KapiLinkLabels } from "./linkLabels";
import type { KapiAvatarGroupLabels } from "../display/KapiAvatarGroup";
import type { KapiLoadingLabels } from "../overlays/KapiLoading";
import type { KapiTagLabels } from "../display/KapiTag";
import type { KapiFileViewerLabels } from "../display/KapiFileViewer";
import type { KapiCommentComposerLabels } from "../display/KapiCommentComposer";
import type { KapiToastLabels } from "../feedback/KapiToastContainer";
import type { KapiAutocompleteLabels } from "../inputs/KapiAutocomplete";
import type { KapiCollapsiblePanelLabels } from "../navigation/KapiCollapsiblePanel";
import type { KapiFilterChipsLabels } from "../navigation/KapiFilterChips";
import type { KapiTreeLabels } from "../navigation/KapiTree";
import type { KapiCanvasFormLabels } from "../overlays/KapiCanvasForm";
import type { KapiCommandPaletteLabels } from "../overlays/KapiCommandPalette";
import type { KapiConfirmLabels } from "../overlays/KapiConfirm";
import type { KapiContextMenuLabels } from "../overlays/KapiContextMenu";
import type { KapiDialogLabels } from "../overlays/KapiDialogHost";
import type { KapiModalLabels } from "../overlays/KapiModal";
import type { KapiMessageBubbleLabels } from "../chat/KapiMessageBubble";
import type { KapiChatListLabels } from "../chat/KapiChatList";
import type { KapiChatThreadLabels } from "../chat/KapiChatThread";
import type { KapiComposerLabels } from "../chat/KapiComposer";
import type { KapiTypingIndicatorLabels } from "../chat/KapiTypingIndicator";
import type { UnsavedGuardLabels } from "../../hooks/useUnsavedGuard";

/**
 * Clave → tipo de los textos de cada componente. Es una `interface` a propósito: una app puede
 * sumar sus propias claves por module augmentation (`declare module "@kapiuara/ui" { interface
 * KapiLabelRegistry { … } }`) y usar `useLabels` en sus componentes.
 * `calendar` lo comparten `KapiDatePicker` y `KapiDateRangePicker` (este suma `pickStart`/`pickEnd`
 * y, para los rangos de una sola punta, `openEnd`/`openStart`).
 * `link` lo comparten los enlaces con `newTab` (`KapiPanelGroup`, `KapiContextPanel`, `KapiRail`,
 * `KapiCardAction`, `KapiProductCard`, `KapiBottomNav`,
 * `KapiAccessCard`).
 * `canvasForm` y `unsavedGuard` solo se configuran desde el provider (sin prop `labels` propia).
 */
export interface KapiLabelRegistry {
  accountButton: KapiAccountButtonLabels;
  accountMenu: KapiAccountMenuLabels;
  appFooter: KapiAppFooterLabels;
  appLauncher: KapiAppLauncherLabels;
  alert: KapiAlertLabels;
  empty: KapiEmptyLabels;
  spinner: KapiSpinnerLabels;
  shortcutsHelp: KapiShortcutsHelpLabels;
  viewport: KapiViewportLabels;
  imageViewer: KapiImageViewerLabels;
  autocomplete: KapiAutocompleteLabels;
  avatarGroup: KapiAvatarGroupLabels;
  bottomNav: KapiBottomNavLabels;
  brandLoader: KapiBrandLoaderLabels;
  breadcrumb: KapiBreadcrumbLabels;
  bulkBar: KapiBulkBarLabels;
  calendar: KapiDateRangePickerLabels;
  canvasForm: KapiCanvasFormLabels;
  chart: KapiChartLabels;
  chatList: KapiChatListLabels;
  chatThread: KapiChatThreadLabels;
  checklist: KapiChecklistLabels;
  collapsiblePanel: KapiCollapsiblePanelLabels;
  commandPalette: KapiCommandPaletteLabels;
  commentComposer: KapiCommentComposerLabels;
  composer: KapiComposerLabels;
  confirm: KapiConfirmLabels;
  contextMenu: KapiContextMenuLabels;
  contextPanel: KapiContextPanelLabels;
  contextSlot: KapiContextSlotLabels;
  countdown: KapiCountdownLabels;
  cuitInput: KapiCuitInputLabels;
  dialog: KapiDialogLabels;
  fab: KapiFabLabels;
  facetedSearch: KapiFacetedSearchLabels;
  fileUpload: KapiFileUploadLabels;
  fileViewer: KapiFileViewerLabels;
  filterChips: KapiFilterChipsLabels;
  heatmap: KapiHeatmapLabels;
  copyButton: KapiCopyButtonLabels;
  eventCalendar: KapiEventCalendarLabels;
  input: KapiInputLabels;
  codeBlock: KapiCodeBlockLabels;
  callout: KapiCalloutLabels;
  diff: KapiDiffLabels;
  link: KapiLinkLabels;
  loading: KapiLoadingLabels;
  messageBubble: KapiMessageBubbleLabels;
  modal: KapiModalLabels;
  notificationBell: KapiNotificationBellLabels;
  numberStepper: KapiNumberStepperLabels;
  pinInput: KapiPinInputLabels;
  passwordRequirements: KapiPasswordRequirementsLabels;
  offcanvas: KapiOffcanvasLabels;
  offlineBanner: KapiOfflineBannerLabels;
  pageHeader: KapiPageHeaderLabels;
  pagination: KapiPaginationLabels;
  photoView: KapiPhotoViewLabels;
  prevNext: KapiPrevNextLabels;
  headingAnchor: KapiHeadingAnchorLabels;
  dragHandle: KapiDragHandleLabels;
  productCard: KapiProductCardLabels;
  rail: KapiRailLabels;
  rating: KapiRatingLabels;
  scrollArea: KapiScrollAreaLabels;
  searchChip: KapiSearchChipLabels;
  select: KapiSelectLabels;
  toc: KapiTocLabels;
  shapeSheet: KapiShapeSheetLabels;
  skipLink: KapiSkipLinkLabels;
  sparkline: KapiSparklineLabels;
  splitModal: KapiSplitModalLabels;
  steps: KapiStepsLabels;
  table: KapiTableLabels;
  tableFilter: KapiTableFilterLabels;
  tag: KapiTagLabels;
  tagInput: KapiTagInputLabels;
  toast: KapiToastLabels;
  tour: KapiTourLabels;
  tree: KapiTreeLabels;
  typingIndicator: KapiTypingIndicatorLabels;
  unsavedBar: KapiUnsavedBarLabels;
  unsavedGuard: UnsavedGuardLabels;
  wizard: KapiWizardLabels;
}

/** Overrides por clave que recibe el provider: cada uno parcial (una clave en `undefined` no pisa). */
export type KapiLabelOverrides = {
  [K in keyof KapiLabelRegistry]?: KapiLabelsOverride<KapiLabelRegistry[K]> | undefined;
};
