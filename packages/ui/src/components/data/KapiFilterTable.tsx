import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SearchX } from "lucide-react";
import { useControllableState } from "../../hooks/useControllableState";
import { useShallowStable } from "../../hooks/shallowStable";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiFilterBar, type KapiFilterBarLayout } from "../inputs/KapiFilterBar";
import { KapiSearchChip } from "../inputs/KapiSearchChip";
import { KapiSelect } from "../inputs/KapiSelect";
import type { KapiLabelsOverride } from "../labelsLogic";
import { KapiStack } from "../layout/KapiStack";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import {
  EMPTY_FILTER_TABLE_QUERY,
  applyFilterTableQuery,
  countChosenFilters,
  filterTableOptions,
  isQueryActive,
  setQueryFilter,
  type FilterTableChoice,
  type KapiFilterTableQuery
} from "./filterTableLogic";
import { KapiTable } from "./KapiTable";
import type { KapiTableKeyField, KapiTableProps } from "./tableTypes";

/** Textos de `KapiFilterTable` (clave `filterTable`). */
export type KapiFilterTableLabels = {
  /** Texto del campo de búsqueda. */
  search: string;
  /** Opción de un filtro sin elección. */
  all: string;
  /** Lo que se lee cuando la búsqueda o los filtros dejan la tabla vacía. */
  noMatches: string;
  /** Aviso para lectores de cuántas filas quedaron. */
  results: (count: number) => string;
};

export const DEFAULT_FILTER_TABLE_LABELS: KapiFilterTableLabels = {
  search: "Buscar…",
  all: "Todas",
  noMatches: "Nada coincide con la búsqueda o los filtros",
  results: (count) => (count === 1 ? "1 resultado" : `${count} resultados`)
};

/** Un filtro de una sola elección. */
export type KapiFilterTableFilter<T> = FilterTableChoice<T> & {
  /** Ícono delante del rótulo (lucide-react). */
  icon?: ReactNode;
};

/** Filtros propios de la app en la misma barra (un rango de fechas, un catálogo que busca en la API). */
export type KapiFilterTableExtraFilters = {
  /** Los controles, delante de los de `filters`. */
  children: ReactNode;
  /** Cuántos hay puestos: suman al contador de la barra. */
  activeCount?: number | undefined;
  /** «Limpiar filtros» también los vacía. */
  onClear?: (() => void) | undefined;
};

/** Las props de `KapiTable`, sin su filtro propio, más la búsqueda y los filtros. `ref`, `className` y el resto van a la tabla. */
export type KapiFilterTableProps<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = Omit<
  KapiTableProps<T, K>,
  | "filterable"
  | "filter"
  | "defaultFilter"
  | "onFilterChange"
  | "manualFilter"
  | "filterDebounce"
  | "filterColumnSelect"
> & {
  /** Los filtros, en orden de importancia. */
  filters?: readonly KapiFilterTableFilter<NoInfer<T>>[] | undefined;
  /** Búsqueda y filtros controlados: para guardarlos en la dirección o pedirlos a la API. */
  query?: KapiFilterTableQuery | undefined;
  /** Búsqueda y filtros iniciales, sin control. */
  defaultQuery?: KapiFilterTableQuery | undefined;
  /** Se llama al buscar o filtrar. Con `manual`, el texto espera `searchDelay`; un filtro va al instante. */
  onQueryChange?: ((query: KapiFilterTableQuery) => void) | undefined;
  /**
   * Modo servidor: `rows` ya viene filtrada y la tabla sólo avisa con `onQueryChange`. Cada filtro
   * lleva sus `options`. Vuelve a la página 1 en ese aviso, y pasa `stale` mientras llega la respuesta.
   * @default false
   */
  manual?: boolean | undefined;
  /** Con `manual`, espera (ms) tras la última tecla. @default 300 */
  searchDelay?: number | undefined;
  /** Qué se busca, dicho en el campo: «Buscar materia o docente». @default labels.search */
  searchPlaceholder?: string | undefined;
  /** Texto que también se busca y no está en el valor de una columna (un segundo renglón de `render`). */
  searchText?: ((row: NoInfer<T>) => string | null | undefined) | undefined;
  /** Filas que no se esconden aunque no coincidan, como una con un error sin guardar. */
  keepRow?: ((row: NoInfer<T>) => boolean) | undefined;
  /**
   * Desde cuántas filas aparecen el buscador y los filtros: con pocas la tabla se lee entera. Con algo
   * puesto, o con `manual`, están siempre.
   * @default 1
   */
  minRows?: number | undefined;
  /**
   * Filtros propios de la app en la misma barra. Los aplica la app a `rows`; con paginación de cliente, su
   * valor en `resetPageKey` hace que la tabla vuelva a la página 1.
   */
  extraFilters?: KapiFilterTableExtraFilters | undefined;
  /** Acciones de la pantalla al final de la barra (agregar, importar). */
  barActions?: ReactNode;
  /** Cómo se reparte la barra (`layout` de `KapiFilterBar`). @default "row" */
  barLayout?: KapiFilterBarLayout | undefined;
  /** Contenido cuando nada coincide, distinto de `emptyMessage` (no hay datos). */
  noMatches?: ReactNode;
  /** Textos de la búsqueda (clave `filterTable`). Los de la tabla siguen en `labels`. */
  filterLabels?: KapiLabelsOverride<KapiFilterTableLabels> | undefined;
};

const NO_FILTERS: readonly never[] = [];

/**
 * Una `KapiTable` con buscador y filtros arriba. Por defecto filtra las filas que recibe y saca las
 * opciones de cada filtro de ellas; con `manual`, filtra el servidor. Una tabla vacía por los filtros lo
 * dice, en vez de parecer que no hay datos.
 */
export function KapiFilterTable<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>>({
  filters = NO_FILTERS,
  query: queryProp,
  defaultQuery = EMPTY_FILTER_TABLE_QUERY,
  onQueryChange,
  manual = false,
  searchDelay = 300,
  searchPlaceholder,
  searchText,
  keepRow,
  minRows = 1,
  extraFilters,
  barActions,
  barLayout,
  noMatches,
  filterLabels,
  ...table
}: KapiFilterTableProps<T, K>) {
  const text = useLabels("filterTable", DEFAULT_FILTER_TABLE_LABELS, filterLabels);
  const locale = useKapiLocale();
  const { rows, columns, loading = false, stale = false, fill } = table;
  const [query, setQuery] = useControllableState<KapiFilterTableQuery>(
    queryProp,
    defaultQuery,
    onQueryChange
  );

  /* Con espera, el campo va adelante de la consulta. Un cambio de afuera lo pisa; el eco propio, no. */
  const [draft, setDraft] = useState(query.search);
  const [synced, setSynced] = useState(query.search);
  const [emitted, setEmitted] = useState(query.search);
  if (synced !== query.search) {
    setSynced(query.search);
    if (emitted !== query.search) {
      setDraft(query.search);
      setEmitted(query.search);
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Un cambio de afuera también descarta lo que esperaba para salir: si no, lo pisaría.
  const sent = useRef(query.search);
  useEffect(() => {
    if (sent.current !== query.search) clearTimeout(timer.current);
    sent.current = query.search;
  }, [query.search]);
  const latest = useRef({ query, setQuery });
  latest.current = { query, setQuery };

  const commit = (next: KapiFilterTableQuery) => {
    clearTimeout(timer.current);
    setEmitted(next.search);
    sent.current = next.search;
    latest.current.setQuery(next);
  };
  const search = (value: string) => {
    setDraft(value);
    clearTimeout(timer.current);
    const send = () => commit({ ...latest.current.query, search: value });
    if (manual && searchDelay > 0) timer.current = setTimeout(send, searchDelay);
    else send();
  };
  const clear = () => {
    extraFilters?.onClear?.();
    setDraft("");
    commit(EMPTY_FILTER_TABLE_QUERY);
  };

  const active = isQueryActive(filters, query);
  const visible = useShallowStable(
    useMemo(
      () => (manual ? rows : applyFilterTableQuery(rows, query, { columns, filters, searchText, keepRow })),
      [manual, rows, query, columns, filters, searchText, keepRow]
    )
  );

  const extraCount = extraFilters?.activeCount ?? 0;
  const activeCount = countChosenFilters(filters, query) + extraCount;
  const searching = manual || active || draft !== "" || rows.length >= minRows || (loading && minRows <= 1);
  const noneMatch = visible.length === 0 && (rows.length > 0 || extraCount > 0 || (manual && active));
  const pagination = table.pagination;
  const count =
    manual && pagination && "total" in pagination && pagination.total !== undefined
      ? pagination.total
      : visible.length;

  const control = (filter: KapiFilterTableFilter<T>) => {
    const chosen = query.filters[filter.id] ?? "";
    const options = filterTableOptions(rows, filter, chosen, locale);
    if (!filter.options && options.length < 2 && chosen === "") return null;
    return (
      <KapiSelect
        key={filter.id}
        variant="chip"
        chipLabel={filter.label}
        icon={filter.icon}
        value={chosen}
        options={[{ value: "", label: filter.allLabel ?? text.all }, ...options]}
        // Lo que se estaba tipeando va en el mismo aviso que el filtro.
        onChange={(value) => commit(setQueryFilter({ ...query, search: draft }, filter.id, value ?? ""))}
      />
    );
  };
  const controls = (secondary: boolean) =>
    searching ? filters.filter((f) => (f.secondary === true) === secondary).map(control) : [];
  const more = controls(true).filter(Boolean);

  return (
    <KapiStack fill={fill === true}>
      {(searching || extraFilters || barActions) && (
        <KapiFilterBar
          layout={barLayout}
          search={
            searching ? (
              <KapiSearchChip
                value={draft}
                placeholder={searchPlaceholder ?? text.search}
                loading={manual ? stale || loading : undefined}
                onChange={(e) => search(e.target.value)}
              />
            ) : undefined
          }
          more={more.length > 0 ? more : undefined}
          actions={barActions}
          activeCount={activeCount}
          onClear={clear}
        >
          {extraFilters?.children}
          {controls(false)}
        </KapiFilterBar>
      )}
      <KapiTable<T, K>
        {...(table as KapiTableProps<T, K>)}
        rows={visible}
        resetPageKey={JSON.stringify([query.search, query.filters, table.resetPageKey])}
        emptyMessage={
          noneMatch
            ? (noMatches ?? <KapiEmpty icon={<SearchX size={22} />} title={text.noMatches} />)
            : table.emptyMessage
        }
      />
      <span className="kapi-sr-only" role="status">
        {active && !loading && !stale ? text.results(count) : ""}
      </span>
    </KapiStack>
  );
}
