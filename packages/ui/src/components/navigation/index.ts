// Navigation · wizard, panel contextual, paneles colapsables…
// (el rail y el shell viven en ../layout)
export { KapiWizard, DEFAULT_WIZARD_LABELS } from "./KapiWizard";
export type {
  KapiWizardClassNames,
  KapiWizardLabels,
  KapiWizardNavVariant,
  KapiWizardOrientation,
  KapiWizardProps,
  KapiWizardStep
} from "./KapiWizard";
export { KapiSteps, DEFAULT_STEPS_LABELS } from "./KapiSteps";
export type {
  KapiStep,
  KapiStepStatus,
  KapiStepsLabels,
  KapiStepsOrientation,
  KapiStepsClassNames,
  KapiStepsProps,
  KapiStepsSize
} from "./KapiSteps";
export type { ResolvedSteps as KapiResolvedSteps } from "./stepsLogic";
export { KapiContextPanel, KapiContextSections, DEFAULT_CONTEXT_PANEL_LABELS } from "./KapiContextPanel";
export type {
  KapiContextPanelClassNames,
  KapiContextPanelItem,
  KapiContextPanelProps,
  KapiContextPanelLabels,
  KapiContextPanelSearch,
  KapiContextPanelSection,
  KapiContextSectionsProps
} from "./KapiContextPanel";
export {
  KapiCollapsiblePanel,
  KapiCollapsiblePanelStripItem,
  DEFAULT_COLLAPSIBLE_PANEL_LABELS
} from "./KapiCollapsiblePanel";
export type {
  KapiCollapsiblePanelLabels,
  KapiCollapsiblePanelClassNames,
  KapiCollapsiblePanelProps,
  KapiCollapsiblePanelSide,
  KapiCollapsiblePanelStripItemProps
} from "./KapiCollapsiblePanel";
export { DEFAULT_TABS_LABELS, KapiTabPanel, KapiTabs } from "./KapiTabs";
export type {
  KapiTabsClassNames,
  KapiTabItem,
  KapiTabPanelProps,
  KapiTabsLabels,
  KapiTabsOverflow,
  KapiTabsProps,
  KapiTabsSize
} from "./KapiTabs";
export { tabId } from "./tabsLogic";
export { DEFAULT_NAV_LABELS, KapiNav } from "./KapiNav";
export { KapiNavItem } from "./KapiNavItem";
export type { KapiNavItemProps } from "./KapiNavItem";
export { KapiNavLink } from "./KapiNavLink";
export type { KapiNavLinkProps } from "./KapiNavLink";
export { KapiNavRail } from "./KapiNavRail";
export type { KapiNavRailProps } from "./KapiNavRail";
export { DEFAULT_NAV_PANEL_LABELS, KapiNavPanel } from "./KapiNavPanel";
export type { KapiNavPanelLabels, KapiNavPanelProps } from "./KapiNavPanel";
export { useKapiNav, useNavMemory } from "./useKapiNav";
export type { UseKapiNavOptions, UseKapiNavResult } from "./useKapiNav";
export { deriveNav, findNavPath, firstLeaf, matchNavId } from "./navModelLogic";
export type { KapiDeriveNavOptions, KapiNavCrumb, KapiNavState, KapiNavTreeLike } from "./navModelLogic";
export type { KapiNavNode } from "./navModel";
export type {
  KapiNavClassNames,
  KapiNavEntry,
  KapiNavGroup,
  KapiNavJustify,
  KapiNavLabels,
  KapiNavOrientation,
  KapiNavProps,
  KapiNavSize,
  KapiNavVariant
} from "./KapiNav";
export { KapiPrevNext, DEFAULT_PREV_NEXT_LABELS } from "./KapiPrevNext";
export type {
  KapiPrevNextClassNames,
  KapiPrevNextLabels,
  KapiPrevNextLink,
  KapiPrevNextProps
} from "./KapiPrevNext";
export { KapiSkipLink, DEFAULT_SKIP_LINK_LABELS } from "./KapiSkipLink";
export type { KapiSkipLinkLabels, KapiSkipLinkProps } from "./KapiSkipLink";
export { KapiBreadcrumb, DEFAULT_BREADCRUMB_LABELS } from "./KapiBreadcrumb";
export type { KapiBreadcrumbItem, KapiBreadcrumbLabels, KapiBreadcrumbProps } from "./KapiBreadcrumb";
export type { KapiBreadcrumbItemKind } from "./breadcrumbLogic";
export { KapiAccordion } from "./KapiAccordion";
export type { KapiAccordionClassNames, KapiAccordionItem, KapiAccordionProps } from "./KapiAccordion";
export { KapiTree, DEFAULT_TREE_LABELS } from "./KapiTree";
export type { KapiTreeClassNames, KapiTreeLabels, KapiTreeProps } from "./KapiTree";
export { treeBranchOf } from "./treeLogic";
export type { KapiTreeNode, KapiTreeOpensAsBranch, KapiTreeReorderDetail } from "./treeLogic";
export { KapiFilterChips, DEFAULT_FILTER_CHIPS_LABELS } from "./KapiFilterChips";
export type {
  KapiFilterChipsClassNames,
  KapiFilterChipsLabels,
  KapiFilterChipsProps
} from "./KapiFilterChips";
export type { KapiFilterChipItem, KapiFilterChipTone } from "./filterChipsLogic";
export { useKapiPanelMini } from "./panelMini";
export type { KapiPanelMiniState } from "./panelMini";
export type { KapiPanelCollapsedMode } from "./panelMiniLogic";
/*
 * Se llama `MiniNavItem` adentro y sale con el prefijo: el nombre corto es correcto en su modulo.
 *
 * Es publico porque `useKapiPanelMini` lo es: ese hook le dice a la app que dibuje SU tira cuando
 * el panel se pliega, y la pieza para dibujarla estaba del lado de adentro. Un consumidor la
 * reimplemento a mano y le salio peor —la pildora solo aparecia en el item activo, asi que el
 * resto eran letras sueltas sin forma de boton—, que es lo que pasa cuando la libreria pide algo
 * y se guarda la herramienta.
 */
export { MiniNavItem as KapiMiniNavItem } from "./MiniNavItem";
export { KapiMiniNav } from "./KapiMiniNav";
export type { KapiMiniNavProps } from "./KapiMiniNav";
export type { KapiMiniNavItemClassNames, MiniNavItemProps as KapiMiniNavItemProps } from "./MiniNavItem";
export { KapiBottomNav, DEFAULT_BOTTOM_NAV_LABELS } from "./KapiBottomNav";
export type {
  KapiBottomNavClassNames,
  KapiBottomNavHideFrom,
  KapiBottomNavItem,
  KapiBottomNavLabels,
  KapiBottomNavPosition,
  KapiBottomNavProps
} from "./KapiBottomNav";
export { KapiNavBadge } from "./KapiNavBadge";
export type { KapiNavBadgeProps } from "./KapiNavBadge";
export { NAV_BADGE_MAX, NAV_BADGE_PANEL_MAX } from "./navBadgeLogic";
export type { KapiNavBadgeValue, KapiNavBadgeView } from "./navBadgeLogic";
export { KapiPanelGroup } from "./KapiPanelGroup";
export type { KapiPanelGroupClassNames, KapiPanelGroupItem, KapiPanelGroupProps } from "./KapiPanelGroup";
export { PANEL_GROUP_COUNT_MAX } from "./panelGroupLogic";
export type { KapiContextPanelSide } from "./contextPanelLogic";
export { KapiToc, DEFAULT_TOC_LABELS } from "./KapiToc";
export type { KapiTocItem, KapiTocLabels, KapiTocPosition, KapiTocProps } from "./KapiToc";
export { activeTocId, isAtBottom, visibleTocItems } from "./tocLogic";
export { KapiEdgeTab } from "./KapiEdgeTab";
export type { KapiEdgeTabClassNames, KapiEdgeTabProps, KapiEdgeTabSide } from "./KapiEdgeTab";
export { edgeTabVars } from "./edgeTabLogic";
