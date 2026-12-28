/*
 * `@kapiuara/ui/logic`: la parte de la librería que NO necesita React.
 *
 * ESTE ARCHIVO SE GENERA. No lo edites a mano: `node scripts/gen-logic-entry.mjs`, y
 * `scripts/logicEntry.test.mjs` lo verifica en cada `pnpm check`.
 *
 * Qué resuelve: hoy usar `isValidCuit` en un script, un backend o el test de otra app obliga a
 * importar el barrel entero y con él React. Estas son reglas que no cambian con el tiempo —el
 * dígito verificador del CUIT, el formato de moneda, el diff, el contraste WCAG— y que cada front
 * termina reescribiendo porque traerlas sale demasiado caro.
 *
 * El conjunto se DERIVA del grafo de imports: todo export público cuyo módulo no llega a React por
 * ningún camino. Escrito a mano se desincronizaría en el primer `import { useState }` que alguien
 * agregue a un archivo de lógica, y el subpaquete rompería en el consumidor y no acá.
 */

export { groupChatMessages } from "./components/chat/chatLogic";
export { DIRECT_LABEL_MAX_BARS } from "./components/data/barChartLogic";
export { applyColumnFilters } from "./components/data/columnFilterLogic";
export { applyConditions, completeConditions } from "./components/data/conditionLogic";
export { applyFilterTableQuery, filterTableOptions } from "./components/data/filterTableLogic";
export { SEQ_STEPS } from "./components/data/heatmapLogic";
export {
  groupPieSlices,
  pieAngles,
  pieArcPath,
  piePercentages,
  seriesColor
} from "./components/data/pieChartLogic";
export { cleanPivotValue, pivotData } from "./components/data/pivotLogic";
export {
  scatterAxis,
  scatterInside,
  scatterPosition,
  scatterTickLabel
} from "./components/data/scatterLogic";
export {
  buildCsv,
  computePagination,
  csvCell,
  filterRows,
  filterSearchColumns,
  normalizeFilterText,
  paginateRows,
  sortRowsByColumn
} from "./components/data/tableLogic";
export { diffHunks, diffLines, diffRows } from "./components/display/diffLogic";
export { splitByQuery } from "./components/display/highlightLogic";
export {
  DEFAULT_COUNTDOWN_LABELS,
  DEFAULT_COUNTDOWN_LOCALE,
  formatDuration
} from "./components/feedback/countdownLogic";
export { DEFAULT_RESTORED_DURATION } from "./components/feedback/offlineBannerLogic";
export { formatPercent } from "./components/feedback/progressLogic";
export {
  TOAST_ACTION_DURATION,
  TOAST_DEFAULT_DURATION,
  kapiToast,
  toastStore
} from "./components/feedback/toastStore";
export { TOUR_STORAGE_KEY, tourStorageKey } from "./components/feedback/tourLogic";
export { KAPI_CHOICE_OTHER, validateChoice } from "./components/inputs/choiceListLogic";
export { sumOf as constantSumOf, validateConstantSum } from "./components/inputs/constantSumLogic";
export { DEFAULT_CALENDAR_LABELS, DEFAULT_DATE_PATTERN } from "./components/inputs/datePickerLogic";
export { parseDateRangeValue } from "./components/inputs/facetedSearchLogic";
export { formatIsoDate, parseIsoDate } from "./components/inputs/isoDateLogic";
export {
  cuitCheckDigit,
  formatCuit,
  formatCurrency,
  formatDni,
  isValidCuit,
  parseCurrency
} from "./components/inputs/maskLogic";
export { unansweredRows as matrixUnansweredRows } from "./components/inputs/matrixLogic";
export {
  DEFAULT_PASSWORD_REQUIREMENTS_LABELS,
  evaluatePasswordRules,
  passwordDigitRule,
  passwordLowercaseRule,
  passwordMinLengthRule,
  passwordSymbolRule,
  passwordUppercaseRule
} from "./components/inputs/passwordRulesLogic";
export {
  initialPropsFormValues,
  isPropsFormFieldEmpty,
  missingPropsFormFields,
  reconcilePropsFormValues
} from "./components/inputs/propsFormLogic";
export { rankedIds } from "./components/inputs/rankListLogic";
export { fillVariables, missingVariables, unknownVariables } from "./components/inputs/variableTextLogic";
export { withLabels } from "./components/labelsLogic";
export { NOTIFICATION_BELL_PLACEMENT } from "./components/layout/notificationBellLogic";
export { DEFAULT_LINK_LABELS } from "./components/locale/linkLabels";
export {
  DEFAULT_KAPI_LOCALE,
  DEFAULT_WEEK_START,
  resolveFormatLocale,
  weekStartForLocale
} from "./components/locale/localeLogic";
export { NAV_BADGE_MAX, NAV_BADGE_PANEL_MAX } from "./components/navigation/navBadgeLogic";
export { deriveNav, findNavPath, firstLeaf, matchNavId } from "./components/navigation/navModelLogic";
export { PANEL_GROUP_COUNT_MAX } from "./components/navigation/panelGroupLogic";
export { tabId } from "./components/navigation/tabsLogic";
export { activeTocId, isAtBottom, visibleTocItems } from "./components/navigation/tocLogic";
export { treeBranchOf } from "./components/navigation/treeLogic";
export { placePopover } from "./components/overlays/popoverLogic";
export {
  VIEWPORT_IDENTITY,
  clampViewport,
  doubleTapScale,
  fitScale,
  fitViewport,
  panBounds,
  pinchCenter,
  pinchDistance,
  zoomAt
} from "./components/overlays/viewportLogic";
export { KAPI_SLOTS } from "./components/slotCatalog";
export { KAPI_ACCENTS, resolveAccent } from "./hooks/accentLogic";
export { depsChanged } from "./hooks/asyncResourceLogic";
export {
  contrastRatio,
  formatHex,
  mixColors,
  parseColor,
  readableForeground,
  relativeLuminance
} from "./hooks/colorLogic";
export { formatDate, formatDayLabel, formatRelativeTime, isoDateTime } from "./hooks/dateFormat";
export { directionOf, logicalArrowKey } from "./hooks/directionLogic";
export {
  downloadBlob,
  fileKind,
  fileNameFromContentDisposition,
  formatFileSize
} from "./hooks/downloadLogic";
export { EMPTY_ELEMENT_SIZE, sameSize } from "./hooks/elementSizeLogic";
export { groupHotkeys, hotkeyKeys, hotkeyRegistry } from "./hooks/hotkeyRegistry";
export { composeBrandTheme } from "./hooks/institutionLogic";
export { SERVER_ONLINE_STATUS } from "./hooks/onlineStatusLogic";
export { onViewportChange, rafThrottle } from "./hooks/rafThrottle";
export { extendRange, rangeBetween, toggleWithRange } from "./hooks/rangeSelectLogic";
export { DEFAULT_ROOT_MARGIN } from "./hooks/scrollCollapseLogic";
export { DEFAULT_PAGE_FRACTION, DEFAULT_SCROLL_EDGE_TOLERANCE, pageSize } from "./hooks/scrollEdgesLogic";
export { DEFAULT_STORAGE_NAMESPACE } from "./hooks/storageLogic";
export { checkThemeContrast } from "./hooks/themeContrastLogic";
export { deriveTheme } from "./hooks/themeDeriveLogic";
export { KAPI_THEME_BOOT_SCRIPT, kapiThemeScript } from "./hooks/themeScript";
export { checkToneFamilyContrast, defineToneFamilies } from "./hooks/toneFamilyLogic";
export { VIEWPORT_INSET_BOTTOM_VAR, placementViewport } from "./hooks/viewportInsetLogic";
export { buildXlsx, downloadXlsx } from "./hooks/xlsxLogic";
