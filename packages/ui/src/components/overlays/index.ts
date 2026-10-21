// Overlays · menús, modales, offcanvas, dropdown, tooltip, photo view, shape sheet…
export { CapyContextMenu } from "./CapyContextMenu";
export type { CapyMenuItem, CapyContextMenuProps } from "./CapyContextMenu";
export { CapyMenuButton } from "./CapyMenuButton";
export type { CapyMenuButtonProps } from "./CapyMenuButton";
export { CapyDropdown } from "./CapyDropdown";
export type { CapyDropdownDrop, CapyDropdownOption, CapyDropdownProps } from "./CapyDropdown";
export { CapyTooltip } from "./CapyTooltip";
export type { CapyTooltipProps, CapyTooltipSide } from "./CapyTooltip";
export { CapyPhotoView, DEFAULT_PHOTO_VIEW_LABELS } from "./CapyPhotoView";
export type { CapyPhotoViewLabels, CapyPhotoViewProps } from "./CapyPhotoView";
export { CapyShapeSheet, DEFAULT_SHAPE_SHEET_LABELS } from "./CapyShapeSheet";
export type { CapyShapeSheetProps, CapyShapeSheetLabels } from "./CapyShapeSheet";
export { CapyModal, DEFAULT_MODAL_LABELS } from "./CapyModal";
export type { CapyModalLabels, CapyModalProps, CapyModalSize } from "./CapyModal";
export { CapySplitModal, DEFAULT_SPLIT_MODAL_LABELS } from "./CapySplitModal";
export type { CapySplitModalAside, CapySplitModalProps, CapySplitModalLabels } from "./CapySplitModal";
export { CapyConfirm, DEFAULT_CONFIRM_LABELS } from "./CapyConfirm";
export type { CapyConfirmLabels, CapyConfirmProps, CapyConfirmVariant } from "./CapyConfirm";
export { CapyDialogHost, DEFAULT_DIALOG_LABELS } from "./CapyDialogHost";
export type { CapyDialogHostProps, CapyDialogLabels } from "./CapyDialogHost";
export {
  capyAlert,
  capyCloseDialogs,
  capyConfirm,
  capyLoading,
  confirmErrorMessage,
  createDialogStore
} from "./dialogStore";
export type {
  CapyAlertOptions,
  CapyAlertDialogVariant,
  CapyConfirmOptions,
  CapyDialogRequest,
  CapyDialogSnapshot,
  CapyDialogStore,
  CapyLoadingHandle,
  CapyLoadingState,
  CapyLoadingTask
} from "./dialogStore";
export { CapyLoading } from "./CapyLoading";
export type { CapyLoadingProps } from "./CapyLoading";
export { CapyOffcanvas, DEFAULT_OFFCANVAS_LABELS } from "./CapyOffcanvas";
export type { CapyOffcanvasProps, CapyOffcanvasCompanion, CapyOffcanvasLabels } from "./CapyOffcanvas";
export { CapyOffcanvasStack, useCapyOffcanvasPanel, useCapyOffcanvasStack } from "./CapyOffcanvasStack";
export type {
  CapyOffcanvasPanelApi,
  CapyOffcanvasPanelConfig,
  CapyOffcanvasStackApi
} from "./CapyOffcanvasStack";
export { CapyOverlayPortal } from "./overlayPortal";
export type { CapyOverlayPortalProps } from "./overlayPortal";
export { CapyCanvasForm, DEFAULT_CANVAS_FORM_LABELS } from "./CapyCanvasForm";
export type { CapyCanvasFormLabels, CapyCanvasFormProps } from "./CapyCanvasForm";
export { CapyCommandPalette, DEFAULT_COMMAND_PALETTE_LABELS } from "./CapyCommandPalette";
export type {
  CapyCommand,
  CapyCommandGroup,
  CapyCommandPaletteLabels,
  CapyCommandPaletteProps
} from "./CapyCommandPalette";
export { CapyPopover } from "./CapyPopover";
export type { CapyPopoverProps } from "./CapyPopover";
export { isOutsidePopover, placePopover, samePlacement, shiftIntoView } from "./popoverLogic";
export type {
  CapyPlacePopoverOptions,
  CapyPopoverAlign,
  CapyPopoverAnchor,
  CapyPopoverFlip,
  CapyPopoverPlacement,
  CapyPopoverPoint,
  CapyPopoverRect,
  CapyPopoverSide,
  CapyPopoverSize,
  CapyPopoverWidth
} from "./popoverLogic";
