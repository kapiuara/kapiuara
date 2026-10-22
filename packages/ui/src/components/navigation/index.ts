// Navigation · wizard, panel contextual, paneles colapsables…
// (el rail y el shell viven en ../layout)
export { CapyWizard, DEFAULT_WIZARD_LABELS } from "./CapyWizard";
export type { CapyWizardLabels, CapyWizardOrientation, CapyWizardProps, CapyWizardStep } from "./CapyWizard";
export { CapySteps, DEFAULT_STEPS_LABELS } from "./CapySteps";
export type {
  CapyStep,
  CapyStepStatus,
  CapyStepsLabels,
  CapyStepsOrientation,
  CapyStepsProps,
  CapyStepsSize
} from "./CapySteps";
export { resolveSteps, stepsClasses } from "./stepsLogic";
export type { ResolvedSteps } from "./stepsLogic";
export { CapyContextPanel, CapyContextSections, DEFAULT_CONTEXT_PANEL_LABELS } from "./CapyContextPanel";
export type {
  CapyContextPanelItem,
  CapyContextPanelProps,
  CapyContextPanelLabels,
  CapyContextPanelSearch,
  CapyContextPanelSection,
  CapyContextSectionsProps
} from "./CapyContextPanel";
export {
  CapyCollapsiblePanel,
  CapyCollapsiblePanelStripItem,
  DEFAULT_COLLAPSIBLE_PANEL_LABELS
} from "./CapyCollapsiblePanel";
export type {
  CapyCollapsiblePanelLabels,
  CapyCollapsiblePanelProps,
  CapyCollapsiblePanelSide,
  CapyCollapsiblePanelStripItemProps
} from "./CapyCollapsiblePanel";
export { CapyTabPanel, CapyTabs } from "./CapyTabs";
export type { CapyTabItem, CapyTabPanelProps, CapyTabsProps } from "./CapyTabs";
export { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";
export { CapyBreadcrumb, DEFAULT_BREADCRUMB_LABELS } from "./CapyBreadcrumb";
export type { CapyBreadcrumbItem, CapyBreadcrumbLabels, CapyBreadcrumbProps } from "./CapyBreadcrumb";
export { breadcrumbKinds } from "./breadcrumbLogic";
export type { CapyBreadcrumbItemKind } from "./breadcrumbLogic";
export { CapyAccordion } from "./CapyAccordion";
export type { CapyAccordionItem, CapyAccordionProps } from "./CapyAccordion";
export { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
export { CapyTree, DEFAULT_TREE_LABELS } from "./CapyTree";
export type { CapyTreeLabels, CapyTreeProps } from "./CapyTree";
export type { CapyTreeNode } from "./treeLogic";
export { CapyFilterChips, DEFAULT_FILTER_CHIPS_LABELS } from "./CapyFilterChips";
export type { CapyFilterChipsLabels, CapyFilterChipsProps } from "./CapyFilterChips";
export { filterChipClasses, activeChipIndex, nextChipIndex, chipAriaLabel } from "./filterChipsLogic";
export type { CapyFilterChipItem, CapyFilterChipTone } from "./filterChipsLogic";
export { useCapyPanelMini } from "./panelMini";
export type { CapyPanelMiniState } from "./panelMini";
export type { CapyPanelCollapsedMode } from "./panelMiniLogic";
export { CapyNavBadge } from "./CapyNavBadge";
export type { CapyNavBadgeProps } from "./CapyNavBadge";
export { NAV_BADGE_MAX, NAV_BADGE_PANEL_MAX, navBadgeA11yText, navBadgeView } from "./navBadgeLogic";
export type { CapyNavBadgeValue, CapyNavBadgeView } from "./navBadgeLogic";
export { CapyPanelGroup } from "./CapyPanelGroup";
export type { CapyPanelGroupItem, CapyPanelGroupProps } from "./CapyPanelGroup";
export { panelGroupClasses, resolveOpen, formatCount, PANEL_GROUP_COUNT_MAX } from "./panelGroupLogic";
export { canCollapse, ctxPanelClasses, resolveCollapsed } from "./contextPanelLogic";
export type { CapyContextPanelSide } from "./contextPanelLogic";
