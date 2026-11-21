// Layout · shell composable (rail y panel OPCIONALES) y piezas del panel contextual.
export { KapiShell } from "./KapiShell";
export type { KapiShellClassNames, KapiShellProps } from "./KapiShell";
export { KapiCollapse } from "./KapiCollapse";
export type { KapiCollapseProps } from "./KapiCollapse";
export { KapiRoot } from "./KapiRoot";
export type { KapiRootProps } from "./KapiRoot";
export { KapiThemeScript } from "./KapiThemeScript";
export type { KapiThemeScriptProps } from "./KapiThemeScript";
export { KapiRail, DEFAULT_RAIL_LABELS } from "./KapiRail";
export { KapiRailAccount } from "./KapiRailAccount";
export type { KapiRailAccountProps } from "./KapiRailAccount";
export type {
  KapiRailItem,
  KapiRailLabels,
  KapiRailClassNames,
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
  KapiPanelList,
  KapiPanelSearch
} from "./KapiPanelParts";
export type { KapiPanelItemProps, KapiPanelSearchProps } from "./KapiPanelParts";
export { KapiCard, KapiCardBody, KapiCardFooter, KapiCardHeader } from "./KapiCard";
export type { KapiCardClassNames, KapiCardHeaderProps, KapiCardProps } from "./KapiCard";
export {
  /** @deprecated Interno; usa `KapiCard` en su lugar. Se quita en 1.0. */
  cardClasses,
  /** @deprecated Interno; usa `KapiCard` en su lugar. Se quita en 1.0. */
  hasCardHeader
} from "./cardLogic";
export {
  KapiDivider,
  /** @deprecated Interno, se quita en 1.0. */
  dividerClasses
} from "./KapiDivider";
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
export {
  NOTIFICATION_BELL_PLACEMENT,
  /** @deprecated Interno; usa `KapiNotificationBell` en su lugar. Se quita en 1.0. */
  bellTriggerLabel
} from "./notificationBellLogic";
export { KapiAccessCard } from "./KapiAccessCard";
export type { KapiAccessCardProps } from "./KapiAccessCard";
export {
  /** @deprecated Interno; usa `KapiAccessCard` en su lugar. Se quita en 1.0. */
  accessCardAffordance,
  /** @deprecated Interno; usa `KapiAccessCard` en su lugar. Se quita en 1.0. */
  accessCardClasses,
  /** @deprecated Interno; usa `KapiAccessCard` en su lugar. Se quita en 1.0. */
  isActivationKey
} from "./accessCardLogic";
export type { KapiAccessCardTone, KapiAccessCardAffordance } from "./accessCardLogic";
export { KapiStack } from "./KapiStack";
export type { KapiStackProps } from "./KapiStack";
export { KapiBox } from "./KapiBox";
export type { KapiBoxElement, KapiBoxProps } from "./KapiBox";
export { KapiCenter } from "./KapiCenter";
export type { KapiCenterProps } from "./KapiCenter";
export { KapiCol } from "./KapiCol";
export type { KapiColProps } from "./KapiCol";
export type { KapiBreakpoint, KapiBreakpoints, KapiColOrder, KapiResponsive } from "./gridSpanLogic";
export { KapiCluster } from "./KapiCluster";
export type { KapiClusterProps } from "./KapiCluster";
export { KapiGrid } from "./KapiGrid";
export type { KapiGridProps } from "./KapiGrid";
export { KapiMasonry } from "./KapiMasonry";
export type { KapiMasonryProps } from "./KapiMasonry";
export type { KapiGap, KapiAlign, KapiClusterAlign, KapiClusterJustify } from "./layoutPrimitives";
export { KapiPageHeader } from "./KapiPageHeader";
export type { KapiPageHeaderClassNames, KapiPageHeaderProps } from "./KapiPageHeader";
export { KapiScrollArea, DEFAULT_SCROLL_AREA_LABELS } from "./KapiScrollArea";
export type { KapiScrollAreaLabels, KapiScrollAreaProps } from "./KapiScrollArea";
