// Navigation · wizard, panel contextual, paneles colapsables…
// (el rail y el shell viven en ../layout)
export { KapiuaraWizard, DEFAULT_WIZARD_LABELS } from "./KapiuaraWizard";
export type {
  KapiuaraWizardLabels,
  KapiuaraWizardOrientation,
  KapiuaraWizardProps,
  KapiuaraWizardStep
} from "./KapiuaraWizard";
export { KapiuaraSteps, DEFAULT_STEPS_LABELS } from "./KapiuaraSteps";
export type {
  KapiuaraStep,
  KapiuaraStepStatus,
  KapiuaraStepsLabels,
  KapiuaraStepsOrientation,
  KapiuaraStepsProps,
  KapiuaraStepsSize
} from "./KapiuaraSteps";
export { resolveSteps, stepsClasses } from "./stepsLogic";
export type { ResolvedSteps } from "./stepsLogic";
export {
  KapiuaraContextPanel,
  KapiuaraContextSections,
  DEFAULT_CONTEXT_PANEL_LABELS
} from "./KapiuaraContextPanel";
export type {
  KapiuaraContextPanelItem,
  KapiuaraContextPanelProps,
  KapiuaraContextPanelLabels,
  KapiuaraContextPanelSearch,
  KapiuaraContextPanelSection,
  KapiuaraContextSectionsProps
} from "./KapiuaraContextPanel";
export {
  KapiuaraCollapsiblePanel,
  KapiuaraCollapsiblePanelStripItem,
  DEFAULT_COLLAPSIBLE_PANEL_LABELS
} from "./KapiuaraCollapsiblePanel";
export type {
  KapiuaraCollapsiblePanelLabels,
  KapiuaraCollapsiblePanelProps,
  KapiuaraCollapsiblePanelSide,
  KapiuaraCollapsiblePanelStripItemProps
} from "./KapiuaraCollapsiblePanel";
export { KapiuaraTabPanel, KapiuaraTabs } from "./KapiuaraTabs";
export type { KapiuaraTabItem, KapiuaraTabPanelProps, KapiuaraTabsProps } from "./KapiuaraTabs";
export { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";
export { KapiuaraBreadcrumb, DEFAULT_BREADCRUMB_LABELS } from "./KapiuaraBreadcrumb";
export type {
  KapiuaraBreadcrumbItem,
  KapiuaraBreadcrumbLabels,
  KapiuaraBreadcrumbProps
} from "./KapiuaraBreadcrumb";
export { breadcrumbKinds } from "./breadcrumbLogic";
export type { KapiuaraBreadcrumbItemKind } from "./breadcrumbLogic";
export { KapiuaraAccordion } from "./KapiuaraAccordion";
export type { KapiuaraAccordionItem, KapiuaraAccordionProps } from "./KapiuaraAccordion";
export { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
export { KapiuaraTree, DEFAULT_TREE_LABELS } from "./KapiuaraTree";
export type { KapiuaraTreeLabels, KapiuaraTreeProps } from "./KapiuaraTree";
export type { KapiuaraTreeNode } from "./treeLogic";
export { KapiuaraFilterChips, DEFAULT_FILTER_CHIPS_LABELS } from "./KapiuaraFilterChips";
export type { KapiuaraFilterChipsLabels, KapiuaraFilterChipsProps } from "./KapiuaraFilterChips";
export { filterChipClasses, activeChipIndex, nextChipIndex, chipAriaLabel } from "./filterChipsLogic";
export type { KapiuaraFilterChipItem, KapiuaraFilterChipTone } from "./filterChipsLogic";
export { useKapiuaraPanelMini } from "./panelMini";
export type { KapiuaraPanelMiniState } from "./panelMini";
export type { KapiuaraPanelCollapsedMode } from "./panelMiniLogic";
export { KapiuaraNavBadge } from "./KapiuaraNavBadge";
export type { KapiuaraNavBadgeProps } from "./KapiuaraNavBadge";
export { NAV_BADGE_MAX, NAV_BADGE_PANEL_MAX, navBadgeA11yText, navBadgeView } from "./navBadgeLogic";
export type { KapiuaraNavBadgeValue, KapiuaraNavBadgeView } from "./navBadgeLogic";
export { KapiuaraPanelGroup } from "./KapiuaraPanelGroup";
export type { KapiuaraPanelGroupItem, KapiuaraPanelGroupProps } from "./KapiuaraPanelGroup";
export { panelGroupClasses, resolveOpen, formatCount, PANEL_GROUP_COUNT_MAX } from "./panelGroupLogic";
export { canCollapse, ctxPanelClasses, resolveCollapsed } from "./contextPanelLogic";
export type { KapiuaraContextPanelSide } from "./contextPanelLogic";
