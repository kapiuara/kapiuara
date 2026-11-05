// Layout · shell composable (rail y panel OPCIONALES) y piezas del panel contextual.
export { KapiShell } from "./KapiShell";
export type { KapiShellProps } from "./KapiShell";
export { KapiThemeScript } from "./KapiThemeScript";
export type { KapiThemeScriptProps } from "./KapiThemeScript";
export { KapiRail, DEFAULT_RAIL_LABELS } from "./KapiRail";
export { KapiRailAccount } from "./KapiRailAccount";
export type { KapiRailAccountProps } from "./KapiRailAccount";
export type {
  KapiRailItem,
  KapiRailLabels,
  KapiRailProps,
  KapiRailEntry,
  KapiRailPinned,
  KapiRailSeparator,
  KapiRailVariant,
  KapiRailZone
} from "./KapiRail";
export { KapiContextSlot, DEFAULT_CONTEXT_SLOT_LABELS } from "./KapiContextSlot";
export type { KapiContextSlotProps, KapiContextSlotLabels } from "./KapiContextSlot";
export {
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "./KapiPanelParts";
export type { KapiPanelItemProps } from "./KapiPanelParts";
export { KapiCard, KapiCardBody, KapiCardFooter, KapiCardHeader } from "./KapiCard";
export type { KapiCardHeaderProps, KapiCardProps } from "./KapiCard";
export { cardClasses, hasCardHeader } from "./cardLogic";
export { KapiDivider, dividerClasses } from "./KapiDivider";
export type { KapiDividerOrientation, KapiDividerProps } from "./KapiDivider";
export { KapiAccountMenu, DEFAULT_ACCOUNT_MENU_LABELS } from "./KapiAccountMenu";
export type {
  KapiAccountMenuBuiltin,
  KapiAccountMenuProps,
  KapiAccountMenuUser,
  KapiAccountMenuLabels
} from "./KapiAccountMenu";
export { KapiNotificationBell, DEFAULT_NOTIFICATION_BELL_LABELS } from "./KapiNotificationBell";
export type {
  KapiNotification,
  KapiNotificationBellLabels,
  KapiNotificationBellProps
} from "./KapiNotificationBell";
export { NOTIFICATION_BELL_PLACEMENT, bellTriggerLabel } from "./notificationBellLogic";
export { KapiAccessCard } from "./KapiAccessCard";
export type { KapiAccessCardProps } from "./KapiAccessCard";
export { accessCardAffordance, accessCardClasses, isActivationKey } from "./accessCardLogic";
export type { KapiAccessCardTone, KapiAccessCardAffordance } from "./accessCardLogic";
export { KapiStack } from "./KapiStack";
export type { KapiStackProps } from "./KapiStack";
export { KapiCluster } from "./KapiCluster";
export type { KapiClusterProps } from "./KapiCluster";
export { KapiGrid } from "./KapiGrid";
export type { KapiGridProps } from "./KapiGrid";
export { KapiMasonry } from "./KapiMasonry";
export type { KapiMasonryProps } from "./KapiMasonry";
export type { KapiGap, KapiAlign, KapiClusterAlign, KapiClusterJustify } from "./layoutPrimitives";
export { KapiPageHeader } from "./KapiPageHeader";
export type { KapiPageHeaderProps } from "./KapiPageHeader";
export { KapiScrollArea, DEFAULT_SCROLL_AREA_LABELS } from "./KapiScrollArea";
export type { KapiScrollAreaLabels, KapiScrollAreaProps } from "./KapiScrollArea";
