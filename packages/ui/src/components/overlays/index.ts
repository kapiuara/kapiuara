// Overlays · menús, modales, offcanvas, dropdown, tooltip, photo view, shape sheet…
export { KapiContextMenu } from "./KapiContextMenu";
export type { KapiMenuItem, KapiContextMenuClassNames, KapiContextMenuProps } from "./KapiContextMenu";
export type { KapiMenuItemTone } from "../tone";
export { KapiMenuButton } from "./KapiMenuButton";
export type { KapiMenuButtonClassNames, KapiMenuButtonProps } from "./KapiMenuButton";
export { KapiTooltip } from "./KapiTooltip";
export type { KapiTooltipClassNames, KapiTooltipProps, KapiTooltipSide } from "./KapiTooltip";
export { KapiPhotoView, DEFAULT_PHOTO_VIEW_LABELS } from "./KapiPhotoView";
export type { KapiPhotoViewLabels, KapiPhotoViewProps } from "./KapiPhotoView";
export { KapiShapeSheet, DEFAULT_SHAPE_SHEET_LABELS } from "./KapiShapeSheet";
export type { KapiShapeSheetClassNames, KapiShapeSheetProps, KapiShapeSheetLabels } from "./KapiShapeSheet";
export { KapiModal, DEFAULT_MODAL_LABELS } from "./KapiModal";
export type { KapiModalClassNames, KapiModalLabels, KapiModalProps, KapiModalSize } from "./KapiModal";
export { KapiSplitModal, DEFAULT_SPLIT_MODAL_LABELS } from "./KapiSplitModal";
export type {
  KapiSplitModalAside,
  KapiSplitModalClassNames,
  KapiSplitModalProps,
  KapiSplitModalLabels
} from "./KapiSplitModal";
export { KapiConfirm, DEFAULT_CONFIRM_LABELS } from "./KapiConfirm";
export type {
  KapiConfirmClassNames,
  KapiConfirmLabels,
  KapiConfirmProps,
  KapiConfirmTone
} from "./KapiConfirm";
export type { KapiConfirmInput, KapiConfirmSecondaryAction } from "./confirmInputLogic";
export { KapiDialogHost, DEFAULT_DIALOG_LABELS } from "./KapiDialogHost";
export type { KapiDialogHostProps, KapiDialogLabels } from "./KapiDialogHost";
export { kapiAlertDialog, kapiCloseDialogs, kapiConfirm, kapiLoading } from "./dialogStore";
export type {
  KapiAlertDialogOptions,
  KapiAlertDialogTone,
  KapiConfirmOptions,
  KapiDialogRequest,
  KapiDialogSnapshot,
  KapiDialogStore,
  KapiLoadingHandle,
  KapiLoadingState,
  KapiLoadingTask
} from "./dialogStore";
export { DEFAULT_LOADING_LABELS, KapiLoading } from "./KapiLoading";
export type { KapiLoadingClassNames, KapiLoadingLabels, KapiLoadingProps } from "./KapiLoading";
export { KapiOffcanvas, DEFAULT_OFFCANVAS_LABELS } from "./KapiOffcanvas";
export type {
  KapiOffcanvasClassNames,
  KapiOffcanvasFullWidthBelow,
  KapiOffcanvasProps,
  KapiOffcanvasCompanion,
  KapiOffcanvasLabels
} from "./KapiOffcanvas";
export type { KapiOffcanvasSide } from "./offcanvasSide";
export { KapiOffcanvasStack, useKapiOffcanvasPanel, useKapiOffcanvasStack } from "./KapiOffcanvasStack";
export type {
  KapiOffcanvasPanelApi,
  KapiOffcanvasPanelConfig,
  KapiOffcanvasStackControls
} from "./KapiOffcanvasStack";
export { KapiOverlayPortal } from "./overlayPortal";
export type { KapiOverlayPortalProps } from "./overlayPortal";
export { KapiCanvasForm, DEFAULT_CANVAS_FORM_LABELS } from "./KapiCanvasForm";
export type { KapiCanvasFormLabels, KapiCanvasFormProps } from "./KapiCanvasForm";
export { KapiCommandPalette, DEFAULT_COMMAND_PALETTE_LABELS } from "./KapiCommandPalette";
export type {
  KapiCommand,
  KapiCommandGroup,
  KapiCommandPaletteClassNames,
  KapiCommandPaletteLabels,
  KapiCommandPaletteProps
} from "./KapiCommandPalette";
export { KapiPopover } from "./KapiPopover";
export type { KapiPopoverProps } from "./KapiPopover";
export { placePopover } from "./popoverLogic";
export type {
  KapiPlacePopoverOptions,
  KapiPopoverAlign,
  KapiPopoverAnchor,
  KapiPopoverFlip,
  KapiPopoverPlacement,
  KapiPopoverPoint,
  KapiPopoverRect,
  KapiPopoverSide,
  KapiPopoverSize,
  KapiPopoverWidth
} from "./popoverLogic";

export { KapiShortcutsHelp, DEFAULT_SHORTCUTS_HELP_LABELS } from "./KapiShortcutsHelp";
export type {
  KapiShortcutsHelpProps,
  KapiShortcutsHelpLabels,
  KapiShortcutsHelpClassNames
} from "./KapiShortcutsHelp";

export { KapiViewport, DEFAULT_VIEWPORT_LABELS } from "./KapiViewport";
export type {
  KapiViewportClassNames,
  KapiViewportProps,
  KapiViewportLabels,
  KapiViewportState
} from "./KapiViewport";
export { KapiImageViewer, DEFAULT_IMAGE_VIEWER_LABELS } from "./KapiImageViewer";
export type {
  KapiImageViewerClassNames,
  KapiImageViewerProps,
  KapiImageViewerLabels,
  KapiImageViewerItem
} from "./KapiImageViewer";
export {
  VIEWPORT_IDENTITY,
  clampViewport,
  doubleTapScale,
  fitScale,
  fitViewport,
  panBounds,
  pinchCenter,
  pinchDistance,
  zoomAt
} from "./viewportLogic";
export type { KapiViewportLimits, KapiViewportSize } from "./viewportLogic";
