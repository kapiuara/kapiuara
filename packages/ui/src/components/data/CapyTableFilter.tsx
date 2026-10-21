import { useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { Search } from "lucide-react";
import { CapyField } from "../inputs/CapyField";
import { CapyInput, type CapyInputSize } from "../inputs/CapyInput";
import { CapyInputGroup } from "../inputs/CapyInputGroup";
import { CapySelect } from "../inputs/CapySelect";
import { useLabels } from "../locale/CapyLocaleProvider";
import { joinClasses } from "../rootProps";
import { filterColumnOptions, isFilterActive, type CapyTableFilterState } from "./tableLogic";
import "./CapyTableFilter.css";
import type { CapyLabelsOverride } from "../labelsLogic";

/** Textos de la barra de filtro (los mismos nombres que en `CapyTableLabels`). */
export type CapyTableFilterLabels = {
  filter: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Separador del contador "N de M". */
  of: string;
};

export const DEFAULT_TABLE_FILTER_LABELS: CapyTableFilterLabels = {
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región `role="search"` (el rol es propio). */
export type CapyTableFilterProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "role"> & {
  /** Filtro actual (`column: null` = todas las columnas). Controlado. */
  value: CapyTableFilterState;
  /** Se llama al tipear (con `debounce`, si hay) y al elegir columna (al instante). */
  onChange: (filter: CapyTableFilterState) => void;
  /** Columnas para el selector: entran las que no tienen `filterable: false`. */
  columns: ReadonlyArray<{ key: string; label: ReactNode; filterable?: boolean }>;
  /** Con filtro activo muestra "N de M" (filas mostradas / total). Sin esto no hay contador. */
  count?: { shown: number; total: number } | undefined;
  /** Debounce (ms) del texto; `0` emite en cada tecla. Default `0`. */
  debounce?: number | undefined;
  /** Etiqueta visible del campo de texto (lo envuelve en un `CapyField`). Sin ella usa `aria-label`. */
  label?: ReactNode | undefined;
  /** Tamaño de los controles (`sm` · `md` · `lg`). */
  size?: CapyInputSize | undefined;
  /** Textos fijos (clave `tableFilter`). */
  labels?: CapyLabelsOverride<CapyTableFilterLabels> | undefined;
};

/** Valor del selector para "Todas" (las keys de columna nunca lo usan). */
const ALL_COLUMNS = "\u0000all";
const sameFilter = (a: CapyTableFilterState, b: CapyTableFilterState) =>
  a.text === b.text && a.column === b.column;

/**
 * Barra de filtro de tabla: un `CapyInputGroup` con el selector de columna compacto adelante ("Todas"
 * por defecto) y el texto con lupa y botón de limpiar. Es opcional: `CapyTable` la muestra con `filterable`, pero se puede poner en cualquier
 * lugar de la pantalla y conectarla al `filter`/`onFilterChange` de la tabla, o reemplazarla por una
 * UI propia. Con `debounce` el campo va adelante del valor emitido.
 */
export function CapyTableFilter({
  value,
  onChange,
  columns,
  count,
  debounce = 0,
  label,
  size = "sm",
  labels,
  className,
  ...rest
}: CapyTableFilterProps) {
  const text = useLabels("tableFilter", DEFAULT_TABLE_FILTER_LABELS, labels);
  const options = useMemo(() => filterColumnOptions(columns), [columns]);

  /* Lo que muestra el campo: con debounce va adelante del valor emitido. */
  const [draft, setDraft] = useState<CapyTableFilterState>(value);
  const lastEmitted = useRef<CapyTableFilterState>(value);
  const [syncedFrom, setSyncedFrom] = useState<CapyTableFilterState>(value);
  if (!sameFilter(syncedFrom, value)) {
    setSyncedFrom(value);
    /* Un cambio externo pisa el campo; el eco de lo que emitimos no (se seguiría tipeando). */
    if (!sameFilter(lastEmitted.current, value)) setDraft(value);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const emit = (next: CapyTableFilterState) => {
    clearTimeout(timer.current);
    lastEmitted.current = next;
    onChange(next);
  };
  const change = (next: CapyTableFilterState, immediate: boolean) => {
    setDraft(next);
    clearTimeout(timer.current);
    if (!immediate && debounce > 0) timer.current = setTimeout(() => emit(next), debounce);
    else emit(next);
  };

  const inputId = useId();
  const group = (
    <CapyInputGroup size={size} className="capy-tablefilter__group">
      <CapySelect
        id={`${inputId}-col`}
        searchable={false}
        aria-label={text.filterColumn}
        className="capy-tablefilter__col"
        options={[{ value: ALL_COLUMNS, label: text.filterAll }, ...options]}
        value={draft.column ?? ALL_COLUMNS}
        onChange={(v) => {
          if (v !== null) change({ ...draft, column: v === ALL_COLUMNS ? null : v }, true);
        }}
      />
      <CapyInput
        id={inputId}
        type="search"
        aria-label={label == null ? text.filter : undefined}
        placeholder={text.filterPlaceholder}
        spellCheck={false}
        startIcon={<Search />}
        clearable
        value={draft.text}
        onChange={(e) => change({ ...draft, text: e.target.value }, false)}
      />
    </CapyInputGroup>
  );

  return (
    <div {...rest} className={joinClasses("capy-tablefilter", className)} role="search">
      {/* Con etiqueta visible, el grupo entero va en un `CapyField` (el label apunta al texto). */}
      {label == null ? (
        group
      ) : (
        <CapyField label={label} htmlFor={inputId} className="capy-tablefilter__field">
          {group}
        </CapyField>
      )}
      <span className="capy-tablefilter__count" aria-live="polite">
        {count && isFilterActive(value) ? `${count.shown} ${text.of} ${count.total}` : ""}
      </span>
    </div>
  );
}
