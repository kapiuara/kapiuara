// Data · tablas…
export { CapyTable, DEFAULT_TABLE_LABELS } from "./CapyTable";
export type {
  Column,
  MenuItem,
  SortDirection,
  SortState,
  SortValue,
  CapyTableCsvOptions,
  CapyTableLabels,
  CapyTableProps
} from "./CapyTable";
export { CapyTableFilter, DEFAULT_TABLE_FILTER_LABELS } from "./CapyTableFilter";
export type { CapyTableFilterProps, CapyTableFilterLabels } from "./CapyTableFilter";
export { CapyPagination } from "./CapyPagination";
export type { CapyPaginationLabels, CapyPaginationProps } from "./CapyPagination";
export { computePagination } from "./tableLogic";
export type { PaginationInfo, PaginationInput } from "./tableLogic";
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
export type { ColumnVisibility, ColumnWidths, TableFilter } from "./tableLogic";
