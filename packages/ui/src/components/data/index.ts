// Data · tablas…
export { CapyTable } from "./CapyTable";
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
  rowMatchesFilter,
  filterTerms,
  normalizeFilterText,
  buildCsv,
  csvCell
} from "./tableLogic";
export type { ColumnVisibility, ColumnWidths } from "./tableLogic";
