// Data · tablas…
export { CapyTable, DEFAULT_TABLE_LABELS } from "./CapyTable";
export type {
  CapyTableColumn,
  CapyTableCellValue,
  CapyTableSortDirection,
  CapyTableSortState,
  CapyTableSortValue,
  CapyTableCsvOptions,
  CapyTableLabels,
  CapyTableProps
} from "./CapyTable";
export { CapyTableFilter, DEFAULT_TABLE_FILTER_LABELS } from "./CapyTableFilter";
export type { CapyTableFilterProps, CapyTableFilterLabels } from "./CapyTableFilter";
export { CapyPagination } from "./CapyPagination";
export type { CapyPaginationLabels, CapyPaginationProps } from "./CapyPagination";
export {
  computePagination,
  paginateRows,
  sortRows,
  sortRowsByColumn,
  compareSortValues,
  nextSortState
} from "./tableLogic";
export type { CapyPaginationInfo, CapyPaginationInput, CapyTableSortColumn } from "./tableLogic";
export {
  visibleColumnsOf,
  toggleColumnVisibility,
  clampColumnWidth,
  effectiveColumnWidth,
  resizeColumn,
  filterRows,
  filterSearchColumns,
  filterColumnOptions,
  isFilterActive,
  rowMatchesFilter,
  filterTerms,
  normalizeFilterText,
  buildCsv,
  csvCell
} from "./tableLogic";
export type { CapyTableColumnVisibility, CapyTableColumnWidths, CapyTableFilterState } from "./tableLogic";
