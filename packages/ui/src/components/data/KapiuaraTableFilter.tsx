import { useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { Search } from "lucide-react";
import { KapiuaraField } from "../inputs/KapiuaraField";
import { KapiuaraInput, type KapiuaraInputSize } from "../inputs/KapiuaraInput";
import { KapiuaraInputGroup } from "../inputs/KapiuaraInputGroup";
import { KapiuaraSelect } from "../inputs/KapiuaraSelect";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { joinClasses } from "../rootProps";
import { filterColumnOptions, isFilterActive, type KapiuaraTableFilterState } from "./tableLogic";
import "./KapiuaraTableFilter.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Textos de la barra de filtro (los mismos nombres que en `KapiuaraTableLabels`). */
export type KapiuaraTableFilterLabels = {
  filter: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Separador del contador "N de M". */
  of: string;
};

export const DEFAULT_TABLE_FILTER_LABELS: KapiuaraTableFilterLabels = {
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región `role="search"` (el rol es propio). */
export type KapiuaraTableFilterProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role"
> & {
  /** Filtro actual (`column: null` = todas las columnas). Controlado. */
  value: KapiuaraTableFilterState;
  /** Se llama al tipear (con `debounce`, si hay) y al elegir columna (al instante). */
  onChange: (filter: KapiuaraTableFilterState) => void;
  /** Columnas para el selector: entran las que no tienen `filterable: false`. */
  columns: ReadonlyArray<{ key: string; label: ReactNode; filterable?: boolean }>;
  /** Con filtro activo muestra "N de M" (filas mostradas / total). Sin esto no hay contador. */
  count?: { shown: number; total: number } | undefined;
  /** Debounce (ms) del texto; `0` emite en cada tecla. Default `0`. */
  debounce?: number | undefined;
  /** Etiqueta visible del campo de texto (lo envuelve en un `KapiuaraField`). Sin ella usa `aria-label`. */
  label?: ReactNode | undefined;
  /** Tamaño de los controles (`sm` · `md` · `lg`). */
  size?: KapiuaraInputSize | undefined;
  /** Textos fijos (clave `tableFilter`). */
  labels?: KapiuaraLabelsOverride<KapiuaraTableFilterLabels> | undefined;
};

/** Valor del selector para "Todas" (las keys de columna nunca lo usan). */
const ALL_COLUMNS = "\u0000all";
const sameFilter = (a: KapiuaraTableFilterState, b: KapiuaraTableFilterState) =>
  a.text === b.text && a.column === b.column;

/**
 * Barra de filtro de tabla: un `KapiuaraInputGroup` con el selector de columna compacto adelante ("Todas"
 * por defecto) y el texto con lupa y botón de limpiar. Es opcional: `KapiuaraTable` la muestra con `filterable`, pero se puede poner en cualquier
 * lugar de la pantalla y conectarla al `filter`/`onFilterChange` de la tabla, o reemplazarla por una
 * UI propia. Con `debounce` el campo va adelante del valor emitido.
 */
export function KapiuaraTableFilter({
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
}: KapiuaraTableFilterProps) {
  const text = useLabels("tableFilter", DEFAULT_TABLE_FILTER_LABELS, labels);
  const options = useMemo(() => filterColumnOptions(columns), [columns]);

  /* Lo que muestra el campo: con debounce va adelante del valor emitido. */
  const [draft, setDraft] = useState<KapiuaraTableFilterState>(value);
  const lastEmitted = useRef<KapiuaraTableFilterState>(value);
  const [syncedFrom, setSyncedFrom] = useState<KapiuaraTableFilterState>(value);
  if (!sameFilter(syncedFrom, value)) {
    setSyncedFrom(value);
    /* Un cambio externo pisa el campo; el eco de lo que emitimos no (se seguiría tipeando). */
    if (!sameFilter(lastEmitted.current, value)) setDraft(value);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const emit = (next: KapiuaraTableFilterState) => {
    clearTimeout(timer.current);
    lastEmitted.current = next;
    onChange(next);
  };
  const change = (next: KapiuaraTableFilterState, immediate: boolean) => {
    setDraft(next);
    clearTimeout(timer.current);
    if (!immediate && debounce > 0) timer.current = setTimeout(() => emit(next), debounce);
    else emit(next);
  };

  const inputId = useId();
  const group = (
    <KapiuaraInputGroup size={size} className="kapiuara-tablefilter__group">
      <KapiuaraSelect
        id={`${inputId}-col`}
        searchable={false}
        aria-label={text.filterColumn}
        className="kapiuara-tablefilter__col"
        options={[{ value: ALL_COLUMNS, label: text.filterAll }, ...options]}
        value={draft.column ?? ALL_COLUMNS}
        onChange={(v) => {
          if (v !== null) change({ ...draft, column: v === ALL_COLUMNS ? null : v }, true);
        }}
      />
      <KapiuaraInput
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
    </KapiuaraInputGroup>
  );

  return (
    <div {...rest} className={joinClasses("kapiuara-tablefilter", className)} role="search">
      {/* Con etiqueta visible, el grupo entero va en un `KapiuaraField` (el label apunta al texto). */}
      {label == null ? (
        group
      ) : (
        <KapiuaraField label={label} htmlFor={inputId} className="kapiuara-tablefilter__field">
          {group}
        </KapiuaraField>
      )}
      <span className="kapiuara-tablefilter__count" aria-live="polite">
        {count && isFilterActive(value) ? `${count.shown} ${text.of} ${count.total}` : ""}
      </span>
    </div>
  );
}
