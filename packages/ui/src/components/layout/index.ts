// Layout · shell composable (rail y panel OPCIONALES) y piezas del panel contextual.
export { KapiuaraShell } from "./KapiuaraShell";
export type { KapiuaraShellProps } from "./KapiuaraShell";
export { KapiuaraRail, DEFAULT_RAIL_LABELS } from "./KapiuaraRail";
export type {
  KapiuaraRailItem,
  KapiuaraRailLabels,
  KapiuaraRailProps,
  KapiuaraRailEntry,
  KapiuaraRailPinned,
  KapiuaraRailSeparator,
  KapiuaraRailVariant,
  KapiuaraRailZone
} from "./KapiuaraRail";
export { KapiuaraContextSlot, DEFAULT_CONTEXT_SLOT_LABELS } from "./KapiuaraContextSlot";
export type { KapiuaraContextSlotProps, KapiuaraContextSlotLabels } from "./KapiuaraContextSlot";
export {
  KapiuaraPanelDivider,
  KapiuaraPanelHint,
  KapiuaraPanelItem,
  KapiuaraPanelLabel,
  KapiuaraPanelList
} from "./KapiuaraPanelParts";
export type { KapiuaraPanelItemProps } from "./KapiuaraPanelParts";
export { KapiuaraCard, KapiuaraCardBody, KapiuaraCardFooter, KapiuaraCardHeader } from "./KapiuaraCard";
export type { KapiuaraCardHeaderProps, KapiuaraCardProps } from "./KapiuaraCard";
export { cardClasses, hasCardHeader } from "./cardLogic";
export { KapiuaraDivider, dividerClasses } from "./KapiuaraDivider";
export type { KapiuaraDividerOrientation, KapiuaraDividerProps } from "./KapiuaraDivider";
export { KapiuaraAccountMenu, DEFAULT_ACCOUNT_MENU_LABELS } from "./KapiuaraAccountMenu";
export type {
  KapiuaraAccountMenuProps,
  KapiuaraAccountMenuUser,
  KapiuaraAccountMenuLabels
} from "./KapiuaraAccountMenu";
export { KapiuaraNotificationBell, DEFAULT_NOTIFICATION_BELL_LABELS } from "./KapiuaraNotificationBell";
export type {
  KapiuaraNotification,
  KapiuaraNotificationBellLabels,
  KapiuaraNotificationBellProps
} from "./KapiuaraNotificationBell";
export { NOTIFICATION_BELL_PLACEMENT, bellTriggerLabel } from "./notificationBellLogic";
export { KapiuaraAccessCard } from "./KapiuaraAccessCard";
export type { KapiuaraAccessCardProps } from "./KapiuaraAccessCard";
export { accessCardAffordance, accessCardClasses, isActivationKey } from "./accessCardLogic";
export type { KapiuaraAccessCardTone, KapiuaraAccessCardAffordance } from "./accessCardLogic";
export { KapiuaraStack } from "./KapiuaraStack";
export type { KapiuaraStackProps } from "./KapiuaraStack";
export { KapiuaraCluster } from "./KapiuaraCluster";
export type { KapiuaraClusterProps } from "./KapiuaraCluster";
export { KapiuaraGrid } from "./KapiuaraGrid";
export type { KapiuaraGridProps } from "./KapiuaraGrid";
export type {
  KapiuaraGap,
  KapiuaraAlign,
  KapiuaraClusterAlign,
  KapiuaraClusterJustify
} from "./layoutPrimitives";
export { KapiuaraPageHeader } from "./KapiuaraPageHeader";
export type { KapiuaraPageHeaderProps } from "./KapiuaraPageHeader";
export { KapiuaraScrollArea, DEFAULT_SCROLL_AREA_LABELS } from "./KapiuaraScrollArea";
export type { KapiuaraScrollAreaLabels, KapiuaraScrollAreaProps } from "./KapiuaraScrollArea";
