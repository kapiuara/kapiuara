// Layout · shell composable (rail y panel OPCIONALES) y piezas del panel contextual.
export { CapyShell } from "./CapyShell";
export type { CapyShellProps } from "./CapyShell";
export { CapyRail, DEFAULT_RAIL_LABELS } from "./CapyRail";
export type {
  CapyRailItem,
  CapyRailLabels,
  CapyRailProps,
  CapyRailEntry,
  CapyRailPinned,
  CapyRailSeparator,
  CapyRailVariant,
  CapyRailZone
} from "./CapyRail";
export { CapyContextSlot, DEFAULT_CONTEXT_SLOT_LABELS } from "./CapyContextSlot";
export type { CapyContextSlotProps, CapyContextSlotLabels } from "./CapyContextSlot";
export {
  CapyPanelDivider,
  CapyPanelHint,
  CapyPanelItem,
  CapyPanelLabel,
  CapyPanelList
} from "./CapyPanelParts";
export type { CapyPanelItemProps } from "./CapyPanelParts";
export { CapyCard, CapyCardBody, CapyCardFooter, CapyCardHeader } from "./CapyCard";
export type { CapyCardHeaderProps, CapyCardProps } from "./CapyCard";
export { cardClasses, hasCardHeader } from "./cardLogic";
export { CapyDivider, dividerClasses } from "./CapyDivider";
export type { CapyDividerOrientation, CapyDividerProps } from "./CapyDivider";
export { CapyAccountMenu, DEFAULT_ACCOUNT_MENU_LABELS } from "./CapyAccountMenu";
export type { CapyAccountMenuProps, CapyAccountMenuUser, CapyAccountMenuLabels } from "./CapyAccountMenu";
export { CapyNotificationBell, DEFAULT_NOTIFICATION_BELL_LABELS } from "./CapyNotificationBell";
export type {
  CapyNotification,
  CapyNotificationBellLabels,
  CapyNotificationBellProps
} from "./CapyNotificationBell";
export { NOTIFICATION_BELL_PLACEMENT, bellTriggerLabel } from "./notificationBellLogic";
export { CapyAccessCard } from "./CapyAccessCard";
export type { CapyAccessCardProps } from "./CapyAccessCard";
export { accessCardAffordance, accessCardClasses, isActivationKey } from "./accessCardLogic";
export type { CapyAccessCardTone, CapyAccessCardAffordance } from "./accessCardLogic";
export { CapyStack } from "./CapyStack";
export type { CapyStackProps } from "./CapyStack";
export { CapyCluster } from "./CapyCluster";
export type { CapyClusterProps } from "./CapyCluster";
export { CapyGrid } from "./CapyGrid";
export type { CapyGridProps } from "./CapyGrid";
export type { CapyGap, CapyAlign, CapyClusterAlign, CapyClusterJustify } from "./layoutPrimitives";
export { CapyPageHeader } from "./CapyPageHeader";
export type { CapyPageHeaderProps } from "./CapyPageHeader";
export { CapyScrollArea, DEFAULT_SCROLL_AREA_LABELS } from "./CapyScrollArea";
export type { CapyScrollAreaLabels, CapyScrollAreaProps } from "./CapyScrollArea";
