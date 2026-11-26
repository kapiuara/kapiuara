// Navigation · wizard, panel contextual, paneles colapsables…
// (el rail y el shell viven en ../layout)
export { KapiWizard, DEFAULT_WIZARD_LABELS } from "./KapiWizard";
export type { KapiWizardLabels, KapiWizardOrientation, KapiWizardProps, KapiWizardStep } from "./KapiWizard";
export { KapiSteps, DEFAULT_STEPS_LABELS } from "./KapiSteps";
export type {
  KapiStep,
  KapiStepStatus,
  KapiStepsLabels,
  KapiStepsOrientation,
  KapiStepsProps,
  KapiStepsSize
} from "./KapiSteps";
export {
  /** @deprecated Interno; usa `KapiSteps` en su lugar. Se quita en 1.0. */
  resolveSteps,
  /** @deprecated Interno; usa `KapiSteps` en su lugar. Se quita en 1.0. */
  stepsClasses
} from "./stepsLogic";
export type { ResolvedSteps as KapiResolvedSteps } from "./stepsLogic";
export { KapiContextPanel, KapiContextSections, DEFAULT_CONTEXT_PANEL_LABELS } from "./KapiContextPanel";
export type {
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
  KapiCollapsiblePanelProps,
  KapiCollapsiblePanelSide,
  KapiCollapsiblePanelStripItemProps
} from "./KapiCollapsiblePanel";
export { KapiTabPanel, KapiTabs } from "./KapiTabs";
export type { KapiTabItem, KapiTabPanelProps, KapiTabsProps, KapiTabsSize } from "./KapiTabs";
export {
  /** @deprecated Interno; usa `KapiTabs` en su lugar. Se quita en 1.0. */
  nextTabId,
  /** @deprecated Interno; usa `KapiTabs` en su lugar. Se quita en 1.0. */
  tabClasses,
  tabId,
  /** @deprecated Interno; usa `KapiTabs` en su lugar. Se quita en 1.0. */
  tabPanelId
} from "./tabsLogic";
export { KapiBreadcrumb, DEFAULT_BREADCRUMB_LABELS } from "./KapiBreadcrumb";
export type { KapiBreadcrumbItem, KapiBreadcrumbLabels, KapiBreadcrumbProps } from "./KapiBreadcrumb";
export {
  /** @deprecated Interno; usa `KapiBreadcrumb` en su lugar. Se quita en 1.0. */
  breadcrumbKinds
} from "./breadcrumbLogic";
export type { KapiBreadcrumbItemKind } from "./breadcrumbLogic";
export { KapiAccordion } from "./KapiAccordion";
export type { KapiAccordionItem, KapiAccordionProps } from "./KapiAccordion";
export {
  /** @deprecated Interno; usa `KapiAccordion` en su lugar. Se quita en 1.0. */
  normalizeOpenIds,
  /** @deprecated Interno; usa `KapiAccordion` en su lugar. Se quita en 1.0. */
  toggleOpenId
} from "./accordionLogic";
export { KapiTree, DEFAULT_TREE_LABELS } from "./KapiTree";
export type { KapiTreeLabels, KapiTreeProps } from "./KapiTree";
export type { KapiTreeNode } from "./treeLogic";
export { KapiFilterChips, DEFAULT_FILTER_CHIPS_LABELS } from "./KapiFilterChips";
export type { KapiFilterChipsLabels, KapiFilterChipsProps } from "./KapiFilterChips";
export {
  /** @deprecated Interno; usa `KapiFilterChips` en su lugar. Se quita en 1.0. */
  filterChipClasses,
  /** @deprecated Interno; usa `KapiFilterChips` en su lugar. Se quita en 1.0. */
  activeChipIndex,
  /** @deprecated Interno; usa `KapiFilterChips` en su lugar. Se quita en 1.0. */
  nextChipIndex,
  /** @deprecated Interno; usa `KapiFilterChips` en su lugar. Se quita en 1.0. */
  chipAriaLabel
} from "./filterChipsLogic";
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
export type { MiniNavItemProps as KapiMiniNavItemProps } from "./MiniNavItem";
export { KapiNavBadge } from "./KapiNavBadge";
export type { KapiNavBadgeProps } from "./KapiNavBadge";
export {
  NAV_BADGE_MAX,
  NAV_BADGE_PANEL_MAX,
  /** @deprecated Interno; usa `KapiRail` o `KapiNavBadge` en su lugar. Se quita en 1.0. */
  navBadgeA11yText,
  /** @deprecated Interno; usa `KapiNavBadge` en su lugar. Se quita en 1.0. */
  navBadgeView
} from "./navBadgeLogic";
export type { KapiNavBadgeValue, KapiNavBadgeView } from "./navBadgeLogic";
export { KapiPanelGroup } from "./KapiPanelGroup";
export type { KapiPanelGroupItem, KapiPanelGroupProps } from "./KapiPanelGroup";
export {
  /** @deprecated Interno; usa `KapiPanelGroup` en su lugar. Se quita en 1.0. */
  panelGroupClasses,
  resolveOpen,
  /** @deprecated Interno; usa `KapiPanelGroup` en su lugar. Se quita en 1.0. */
  formatCount,
  PANEL_GROUP_COUNT_MAX
} from "./panelGroupLogic";
export {
  /** @deprecated Interno; usa `KapiContextPanel` en su lugar. Se quita en 1.0. */
  canCollapse,
  /** @deprecated Interno; usa `KapiContextPanel` en su lugar. Se quita en 1.0. */
  ctxPanelClasses,
  resolveCollapsed
} from "./contextPanelLogic";
export type { KapiContextPanelSide } from "./contextPanelLogic";
export { KapiToc, DEFAULT_TOC_LABELS } from "./KapiToc";
export type { KapiTocItem, KapiTocLabels, KapiTocPosition, KapiTocProps } from "./KapiToc";
export { activeTocId, isAtBottom, visibleTocItems } from "./tocLogic";
