// Overlays · menús, modales, offcanvas, dropdown, tooltip, photo view, shape sheet…
export { KapiContextMenu } from "./KapiContextMenu";
export type { KapiMenuItem, KapiContextMenuProps } from "./KapiContextMenu";
export type { KapiMenuItemTone } from "../tone";
export { KapiMenuButton } from "./KapiMenuButton";
export type { KapiMenuButtonProps } from "./KapiMenuButton";
export { KapiDropdown } from "./KapiDropdown";
export type { KapiDropdownDrop, KapiDropdownOption, KapiDropdownProps } from "./KapiDropdown";
export { KapiTooltip } from "./KapiTooltip";
export type { KapiTooltipProps, KapiTooltipSide } from "./KapiTooltip";
export { KapiPhotoView, DEFAULT_PHOTO_VIEW_LABELS } from "./KapiPhotoView";
export type { KapiPhotoViewLabels, KapiPhotoViewProps } from "./KapiPhotoView";
export { KapiShapeSheet, DEFAULT_SHAPE_SHEET_LABELS } from "./KapiShapeSheet";
export type { KapiShapeSheetProps, KapiShapeSheetLabels } from "./KapiShapeSheet";
export { KapiModal, DEFAULT_MODAL_LABELS } from "./KapiModal";
export type { KapiModalClassNames, KapiModalLabels, KapiModalProps, KapiModalSize } from "./KapiModal";
export { KapiSplitModal, DEFAULT_SPLIT_MODAL_LABELS } from "./KapiSplitModal";
export type { KapiSplitModalAside, KapiSplitModalProps, KapiSplitModalLabels } from "./KapiSplitModal";
export { KapiConfirm, DEFAULT_CONFIRM_LABELS } from "./KapiConfirm";
export type { KapiConfirmLabels, KapiConfirmProps, KapiConfirmTone, KapiConfirmVariant } from "./KapiConfirm";
export { KapiDialogHost, DEFAULT_DIALOG_LABELS } from "./KapiDialogHost";
export type { KapiDialogHostProps, KapiDialogLabels } from "./KapiDialogHost";
export {
  kapiAlert,
  kapiAlertDialog,
  kapiCloseDialogs,
  kapiConfirm,
  kapiLoading,
  /** @deprecated Interno, se quita en 1.0. */
  createDialogStore
} from "./dialogStore";
export type {
  KapiAlertOptions,
  KapiAlertDialogOptions,
  KapiAlertDialogTone,
  KapiAlertDialogVariant,
  KapiConfirmOptions,
  KapiDialogRequest,
  KapiDialogSnapshot,
  KapiDialogStore,
  KapiLoadingHandle,
  KapiLoadingState,
  KapiLoadingTask
} from "./dialogStore";
export { DEFAULT_LOADING_LABELS, KapiLoading } from "./KapiLoading";
export type { KapiLoadingLabels, KapiLoadingProps } from "./KapiLoading";
export { KapiOffcanvas, DEFAULT_OFFCANVAS_LABELS } from "./KapiOffcanvas";
export type { KapiOffcanvasProps, KapiOffcanvasCompanion, KapiOffcanvasLabels } from "./KapiOffcanvas";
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
  KapiCommandPaletteLabels,
  KapiCommandPaletteProps
} from "./KapiCommandPalette";
export { KapiPopover } from "./KapiPopover";
export type { KapiPopoverProps } from "./KapiPopover";
export {
  /** @deprecated Interno, se quita en 1.0. */
  isOutsidePopover,
  placePopover,
  /** @deprecated Interno; usa `usePlacement` en su lugar. Se quita en 1.0. */
  samePlacement,
  /** @deprecated Interno, se quita en 1.0. */
  shiftIntoView
} from "./popoverLogic";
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
export type { KapiViewportProps, KapiViewportLabels, KapiViewportState } from "./KapiViewport";
export { KapiImageViewer, DEFAULT_IMAGE_VIEWER_LABELS } from "./KapiImageViewer";
export type { KapiImageViewerProps, KapiImageViewerLabels, KapiImageViewerItem } from "./KapiImageViewer";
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
