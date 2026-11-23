export { KapiEventCalendar, DEFAULT_EVENT_CALENDAR_LABELS } from "./KapiEventCalendar";
export type {
  KapiEventCalendarProps,
  KapiEventCalendarLabels,
  KapiEventCalendarView,
  KapiCalendarEvent
} from "./KapiEventCalendar";
export { KapiHeatmap, DEFAULT_HEATMAP_LABELS } from "./KapiHeatmap";
export type { KapiHeatmapProps, KapiHeatmapLabels } from "./KapiHeatmap";
export {
  /** @deprecated Interno; usa `KapiHeatmap` en su lugar. Se quita en 1.0. */
  heatStep,
  /** @deprecated Interno; usa `KapiHeatmap` en su lugar. Se quita en 1.0. */
  heatMax,
  /** @deprecated Interno; usa `KapiHeatmap` en su lugar. Se quita en 1.0. */
  heatLegendRanges,
  SEQ_STEPS
} from "./heatmapLogic";
export { KapiSparkline, DEFAULT_SPARKLINE_LABELS } from "./KapiSparkline";
export type { KapiSparklineProps, KapiSparklineLabels } from "./KapiSparkline";
export {
  /** @deprecated Interno, se quita en 1.0. */
  sparklineTrend,
  /** @deprecated Interno; usa `KapiSparkline` en su lugar. Se quita en 1.0. */
  sparklineMax,
  /** @deprecated Interno; usa `KapiSparkline` en su lugar. Se quita en 1.0. */
  sparklineLabel
} from "./sparklineLogic";
export type { KapiSparklineTrend, KapiSparklineLabelParts } from "./sparklineLogic";
export { KapiLineChart } from "./KapiLineChart";
export type { KapiLineChartProps, KapiLineChartSeries } from "./KapiLineChart";
export {
  /** @deprecated Interno; usa `KapiLineChart` o `KapiSparkline` en su lugar. Se quita en 1.0. */
  linePoints,
  /** @deprecated Interno; usa `KapiLineChart` o `KapiSparkline` en su lugar. Se quita en 1.0. */
  linePath,
  /** @deprecated Interno; usa `KapiLineChart` o `KapiSparkline` en su lugar. Se quita en 1.0. */
  areaPath,
  /** @deprecated Interno; usa `KapiLineChart` en su lugar. Se quita en 1.0. */
  lineEndpoint,
  /** @deprecated Interno, se quita en 1.0. */
  svgY
} from "./lineChartLogic";
export type { KapiLinePoint } from "./lineChartLogic";
export { KapiBarChart } from "./KapiBarChart";
export type { KapiBarChartProps, KapiBarChartSeries } from "./KapiBarChart";
export { DEFAULT_CHART_LABELS } from "./chartFrame";
export type { KapiChartLabels, KapiChartUnit, KapiChartView } from "./chartFrame";
export {
  /** @deprecated Interno; usa `KapiBarChart` o `KapiLineChart` en su lugar. Se quita en 1.0. */
  barScale,
  /** @deprecated Interno; usa `KapiBarChart` o `KapiLineChart` en su lugar. Se quita en 1.0. */
  barHeight,
  /** @deprecated Interno; usa `KapiBarChart` o `KapiLineChart` en su lugar. Se quita en 1.0. */
  barTickLabel,
  /** @deprecated Interno; usa `KapiBarChart` en su lugar. Se quita en 1.0. */
  barValueLabelPredicate,
  /** @deprecated Interno; usa `KapiBarChart` en su lugar. Se quita en 1.0. */
  barCategoryOrder,
  /** @deprecated Interno; usa `KapiBarChart` en su lugar. Se quita en 1.0. */
  barStackTotals,
  DIRECT_LABEL_MAX_BARS
} from "./barChartLogic";
export type { KapiBarScale, KapiBarSort, KapiBarValueLabels } from "./barChartLogic";
// Data · tablas…
export { KapiTable, DEFAULT_TABLE_LABELS } from "./KapiTable";
export {
  KapiSheet,
  KapiSheetHead,
  KapiSheetBody,
  KapiSheetFoot,
  KapiSheetRow,
  KapiSheetCell,
  KapiSheetHeaderCell
} from "./KapiSheet";
export type {
  KapiSheetProps,
  KapiSheetHeadProps,
  KapiSheetBodyProps,
  KapiSheetFootProps,
  KapiSheetRowProps,
  KapiSheetCellProps,
  KapiSheetHeaderCellProps
} from "./KapiSheet";
export { KapiDataTable } from "./KapiDataTable";
export type { KapiDataTableProps } from "./KapiDataTable";
export type {
  KapiTableCellValue,
  KapiTableColumn,
  KapiTableAction,
  KapiTableActionHandler,
  KapiTableActionItem,
  KapiTableClientPagination,
  KapiTableContext,
  KapiTableCsvOptions,
  KapiTableDataset,
  KapiTableFooterCell,
  KapiTableFooterRow,
  KapiTableKey,
  KapiTableGetRowKey,
  KapiTableKeyField,
  KapiTableLabels,
  KapiTablePagination,
  KapiTableClassNames,
  KapiTableProps,
  KapiTableRowAttributes,
  KapiTableRowHooks,
  KapiTableSelectionPreset,
  KapiTableSortDirection,
  KapiTableSortState,
  KapiTableSortValue
} from "./KapiTable";
export {
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  datasetNoticeState,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  datasetHintLabel,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  datasetActionLabel,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  datasetSelectedLabel
} from "./datasetSelectionLogic";
export { KapiTableFilter, DEFAULT_TABLE_FILTER_LABELS } from "./KapiTableFilter";
export type { KapiTableFilterProps, KapiTableFilterLabels } from "./KapiTableFilter";
export { KapiPagination } from "./KapiPagination";
export type { KapiPaginationLabels, KapiPaginationProps } from "./KapiPagination";
export {
  computePagination,
  paginateRows,
  /** @deprecated Interno, se quita en 1.0. */
  sortRows,
  sortRowsByColumn,
  /** @deprecated Interno, se quita en 1.0. */
  compareSortValues,
  /** @deprecated Interno; usa `KapiDataTable` o `KapiTable` en su lugar. Se quita en 1.0. */
  nextSortState
} from "./tableLogic";
export type { KapiPaginationInfo, KapiPaginationInput, KapiTableSortColumn } from "./tableLogic";
export {
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  visibleColumnsOf,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  toggleColumnVisibility,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  pinColumns,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  stickyKeysOf,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  setColumnPin,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  setSidePins,
  /** @deprecated Interno, se quita en 1.0. */
  headerMenuActions,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  clampColumnWidth,
  /** @deprecated Interno; usa `KapiDataTable` o `KapiTable` en su lugar. Se quita en 1.0. */
  effectiveColumnWidth,
  /** @deprecated Interno; usa `KapiTable` en su lugar. Se quita en 1.0. */
  resizeColumn,
  filterRows,
  filterSearchColumns,
  /** @deprecated Interno; usa `KapiTableFilter` en su lugar. Se quita en 1.0. */
  filterColumnOptions,
  /** @deprecated Interno; usa `KapiTableFilter` en su lugar. Se quita en 1.0. */
  isFilterActive,
  /** @deprecated Interno, se quita en 1.0. */
  rowMatchesFilter,
  /** @deprecated Interno, se quita en 1.0. */
  filterTerms,
  normalizeFilterText,
  buildCsv,
  csvCell
} from "./tableLogic";
export type {
  KapiTableColumnPinning,
  KapiTableHeaderAction,
  KapiTableSticky,
  KapiTableStickySide,
  KapiTableColumnVisibility,
  KapiTableColumnWidths,
  KapiTableFilterState
} from "./tableLogic";

export { KapiScatterChart } from "./KapiScatterChart";
export type { KapiScatterChartProps, KapiScatterSeries, KapiScatterPoint } from "./KapiScatterChart";
export { scatterAxis, scatterInside, scatterPosition, scatterTickLabel } from "./scatterLogic";
export type { KapiScatterAxis } from "./scatterLogic";
