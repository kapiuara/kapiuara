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
export { resolveSteps, stepsClasses } from "./stepsLogic";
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
export { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";
export { KapiBreadcrumb, DEFAULT_BREADCRUMB_LABELS } from "./KapiBreadcrumb";
export type { KapiBreadcrumbItem, KapiBreadcrumbLabels, KapiBreadcrumbProps } from "./KapiBreadcrumb";
export { breadcrumbKinds } from "./breadcrumbLogic";
export type { KapiBreadcrumbItemKind } from "./breadcrumbLogic";
export { KapiAccordion } from "./KapiAccordion";
export type { KapiAccordionItem, KapiAccordionProps } from "./KapiAccordion";
export { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
export { KapiTree, DEFAULT_TREE_LABELS } from "./KapiTree";
export type { KapiTreeLabels, KapiTreeProps } from "./KapiTree";
export type { KapiTreeNode } from "./treeLogic";
export { KapiFilterChips, DEFAULT_FILTER_CHIPS_LABELS } from "./KapiFilterChips";
export type { KapiFilterChipsLabels, KapiFilterChipsProps } from "./KapiFilterChips";
export { filterChipClasses, activeChipIndex, nextChipIndex, chipAriaLabel } from "./filterChipsLogic";
export type { KapiFilterChipItem, KapiFilterChipTone } from "./filterChipsLogic";
export { useKapiPanelMini } from "./panelMini";
export type { KapiPanelMiniState } from "./panelMini";
export type { KapiPanelCollapsedMode } from "./panelMiniLogic";
export { KapiNavBadge } from "./KapiNavBadge";
export type { KapiNavBadgeProps } from "./KapiNavBadge";
export { NAV_BADGE_MAX, NAV_BADGE_PANEL_MAX, navBadgeA11yText, navBadgeView } from "./navBadgeLogic";
export type { KapiNavBadgeValue, KapiNavBadgeView } from "./navBadgeLogic";
export { KapiPanelGroup } from "./KapiPanelGroup";
export type { KapiPanelGroupItem, KapiPanelGroupProps } from "./KapiPanelGroup";
export { panelGroupClasses, resolveOpen, formatCount, PANEL_GROUP_COUNT_MAX } from "./panelGroupLogic";
export { canCollapse, ctxPanelClasses, resolveCollapsed } from "./contextPanelLogic";
export type { KapiContextPanelSide } from "./contextPanelLogic";
