/* La búsqueda y los filtros de `KapiFilterTable`, sin DOM. */
import type { ReactNode } from "react";
import type { KapiSelectOption } from "../inputs/selectLogic";
import { filterTerms, readCell, rowMatchesFilter } from "./tableLogic";

/** Lo buscado y los filtros puestos, por `id`. Un filtro sin elegir no está. */
export type KapiFilterTableQuery = {
  search: string;
  filters: Readonly<Record<string, string>>;
};

export const EMPTY_FILTER_TABLE_QUERY: KapiFilterTableQuery = { search: "", filters: {} };

/** Un filtro de una sola elección. */
export type KapiFilterTableFilter<T> = {
  /** Clave en `query.filters`. Sin `value`, también el campo de la fila que se compara. */
  id: string;
  /** Rótulo del filtro («Sede»). */
  label: string;
  /** Ícono delante del rótulo (lucide-react). */
  icon?: ReactNode;
  /** Valor de la fila; con una lista, la fila pasa si tiene el elegido. Vacío no suma opción. */
  value?: ((row: T) => string | number | readonly string[] | null | undefined) | undefined;
  /**
   * Opciones fijas. Sin ellas salen de las filas, ordenadas, y el filtro no se dibuja si hay menos de
   * dos. Con `manual` hacen falta: la tabla sólo conoce la página que recibió.
   */
  options?: readonly KapiSelectOption[] | undefined;
  /** Texto sin elección. @default labels.all ("Todas") */
  allLabel?: string | undefined;
  /** Va detrás de «Más filtros». */
  secondary?: boolean | undefined;
};

type RowFilter<T> = Pick<KapiFilterTableFilter<T>, "id" | "value">;

const filterValues = <T>(row: T, filter: RowFilter<T>): string[] => {
  const raw = filter.value ? filter.value(row) : readCell(row, filter.id);
  return (Array.isArray(raw) ? raw : [raw])
    .filter((v) => typeof v === "string" || typeof v === "number")
    .map((v) => String(v).trim())
    .filter(Boolean);
};

/** Los filtros elegidos de una consulta que esta tabla tiene. */
const chosenFilters = <F extends { id: string }>(filters: readonly F[], query: KapiFilterTableQuery) =>
  filters.flatMap((filter) => {
    const chosen = Object.hasOwn(query.filters, filter.id) ? query.filters[filter.id] : undefined;
    return chosen ? [{ filter, chosen }] : [];
  });

/** Cuántos filtros hay puestos. */
export const countChosenFilters = (filters: readonly { id: string }[], query: KapiFilterTableQuery): number =>
  chosenFilters(filters, query).length;

/** Hay algo buscado o algún filtro puesto. */
export const isQueryActive = (filters: readonly { id: string }[], query: KapiFilterTableQuery): boolean =>
  filterTerms(query.search).length > 0 || countChosenFilters(filters, query) > 0;

/** Pone un filtro, o lo saca con `""`. */
export const setQueryFilter = (
  query: KapiFilterTableQuery,
  id: string,
  value: string
): KapiFilterTableQuery => {
  const filters = Object.fromEntries(Object.entries(query.filters).filter(([key]) => key !== id));
  return { ...query, filters: value === "" ? filters : { ...filters, [id]: value } };
};

/**
 * Opciones de un filtro: las propias, o los valores distintos de las filas como se leen (2 antes que 10).
 * El elegido va siempre: sin él no habría cómo sacarlo cuando ya no quedan filas con ese valor.
 */
export const filterTableOptions = <T>(
  rows: readonly T[],
  filter: KapiFilterTableFilter<T>,
  chosen?: string,
  locale?: string
): KapiSelectOption[] => {
  const options = filter.options
    ? [...filter.options]
    : [...new Set(rows.flatMap((row) => filterValues(row, filter)))]
        .sort((a, b) => a.localeCompare(b, locale, { numeric: true }))
        .map((value) => ({ value, label: value }));
  return !chosen || options.some((o) => o.value === chosen)
    ? options
    : [...options, { value: chosen, label: chosen }];
};

type SearchColumn<T> = {
  key: string;
  filterable?: boolean | undefined;
  filterValue?: ((row: T) => unknown) | undefined;
};

/**
 * Las filas que pasan la búsqueda (cada palabra, en cualquier orden y columna, sin mayúsculas ni acentos)
 * y todos los filtros puestos, en su orden. Sin nada que filtrar devuelve `rows`, la misma referencia.
 */
export const applyFilterTableQuery = <T>(
  rows: readonly T[],
  query: KapiFilterTableQuery,
  {
    columns = [],
    filters = [],
    searchText,
    keepRow
  }: {
    columns?: readonly SearchColumn<T>[] | undefined;
    filters?: readonly RowFilter<T>[] | undefined;
    searchText?: ((row: T) => string | null | undefined) | undefined;
    keepRow?: ((row: T) => boolean) | undefined;
  }
): readonly T[] => {
  if (!isQueryActive(filters, query)) return rows;
  const terms = filterTerms(query.search);
  const chosen = chosenFilters(filters, query);
  const searchIn = columns.filter((c) => c.filterable !== false);
  return rows.filter(
    (row) =>
      keepRow?.(row) === true ||
      (chosen.every((c) => filterValues(row, c.filter).includes(c.chosen)) &&
        rowMatchesFilter(
          [
            ...searchIn
              .map((c) => (c.filterValue ? c.filterValue(row) : readCell(row, c.key)))
              // `true` o un objeto no son texto que se lea en la celda.
              .filter((v) => typeof v !== "boolean" && (typeof v !== "object" || v instanceof Date)),
            searchText?.(row)
          ],
          terms
        ))
  );
};
