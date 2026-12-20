import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { Search } from "lucide-react";
import { KapiField } from "../inputs/KapiField";
import { KapiInput, type KapiInputSize } from "../inputs/KapiInput";
import { KapiInputGroup } from "../inputs/KapiInputGroup";
import { KapiSelect } from "../inputs/KapiSelect";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import { filterColumnOptions, isFilterActive, type KapiTableFilterState } from "./tableLogic";
import { TABLE_FILTER_REGION } from "./tableLabels";
import "./KapiTableFilter.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { TABLE_FILTER_SLOTS } from "./tableFilterSlots";
import type { KapiClassNames } from "../slotCatalog";

/** Textos de la barra de filtro (los mismos nombres que en `KapiTableLabels`). */
export type KapiTableFilterLabels = {
  filter: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Separador del contador "N de M". */
  of: string;
  /** Nombre accesible de la región `role="search"`. Dos filtros en la misma página son
   *  indistinguibles sin él; `aria-label` del consumidor lo pisa. */
  region: string;
};

export const DEFAULT_TABLE_FILTER_LABELS: KapiTableFilterLabels = {
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de",
  region: TABLE_FILTER_REGION
};

/** Partes de `KapiTableFilter` que acepta `classNames`. */
export type KapiTableFilterClassNames = KapiClassNames<"tableFilter">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región `role="search"` (el rol es propio). */
export type KapiTableFilterProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "role"> & {
  /** Clases por parte: `classNames={{ field: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiTableFilterClassNames | undefined;
  /** Ref al `<div>` raíz del filtro. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Filtro actual (`column: null` = todas las columnas). Controlado. */
  value: KapiTableFilterState;
  /** Se llama al tipear (con `loadDelay`, si hay) y al elegir columna (al instante). */
  onChange: (filter: KapiTableFilterState) => void;
  /** Columnas para el selector: entran las que no tienen `filterable: false`. Sin selector no hacen falta. */
  columns?: ReadonlyArray<{ key: string; label: ReactNode; filterable?: boolean | undefined }> | undefined;
  /**
   * Muestra el selector de columna. Con `false` queda sólo el campo de texto y `column` sigue en `null`:
   * para una API que busca con un único parámetro de texto (`q`).
   * @default true
   */
  columnSelect?: boolean | undefined;
  /** Con filtro activo muestra "N de M" (filas mostradas / total). Sin esto no hay contador. */
  count?: { shown: number; total: number } | undefined;
  /** Espera (ms) tras la última tecla antes de emitir el texto; `0` emite en cada tecla. @default 0 */
  loadDelay?: number | undefined;
  /** Hay una búsqueda en curso (la del servidor): el campo muestra un spinner en lugar de la lupa. */
  loading?: boolean | undefined;
  /** Etiqueta visible del campo de texto (lo envuelve en un `KapiField`). Sin ella usa `aria-label`. */
  label?: ReactNode | undefined;
  /** Tamaño de los controles (`sm` · `md` · `lg`). */
  size?: KapiInputSize | undefined;
  /** Textos fijos (clave `tableFilter`). */
  labels?: KapiLabelsOverride<KapiTableFilterLabels> | undefined;
};

/** Valor del selector para "Todas" (las keys de columna nunca lo usan). */
const ALL_COLUMNS = "\u0000all";
const NO_COLUMNS: NonNullable<KapiTableFilterProps["columns"]> = [];
const sameFilter = (a: KapiTableFilterState, b: KapiTableFilterState) =>
  a.text === b.text && a.column === b.column;

/**
 * Barra de filtro de tabla: un `KapiInputGroup` con el selector de columna compacto adelante ("Todas"
 * por defecto) y el texto con lupa y botón de limpiar. Es opcional: `KapiTable` la muestra con `filterable`, pero se puede poner en cualquier
 * lugar de la pantalla y conectarla al `filter`/`onFilterChange` de la tabla, o reemplazarla por una
 * UI propia. Con `loadDelay` el campo va adelante del valor emitido.
 */
export function KapiTableFilter({
  value,
  onChange,
  columns = NO_COLUMNS,
  columnSelect = true,
  count,
  loadDelay,
  loading,
  label,
  size = "sm",
  labels,
  className,
  classNames,
  "aria-label": ariaLabel,
  ...rest
}: KapiTableFilterProps) {
  const text = useLabels("tableFilter", DEFAULT_TABLE_FILTER_LABELS, labels);
  const debounce = loadDelay ?? 0;
  const options = useMemo(() => filterColumnOptions(columns), [columns]);

  /* Lo que muestra el campo: con debounce va adelante del valor emitido. */
  const [draft, setDraft] = useState<KapiTableFilterState>(value);
  const lastEmitted = useRef<KapiTableFilterState>(value);
  const [syncedFrom, setSyncedFrom] = useState<KapiTableFilterState>(value);
  if (!sameFilter(syncedFrom, value)) {
    setSyncedFrom(value);
    /* Un cambio externo pisa el campo; el eco de lo que emitimos no (se seguiría tipeando). */
    if (!sameFilter(lastEmitted.current, value)) setDraft(value);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const emit = (next: KapiTableFilterState) => {
    clearTimeout(timer.current);
    lastEmitted.current = next;
    onChange(next);
  };
  const change = (next: KapiTableFilterState, immediate: boolean) => {
    setDraft(next);
    clearTimeout(timer.current);
    if (!immediate && debounce > 0) timer.current = setTimeout(() => emit(next), debounce);
    else emit(next);
  };

  const inputId = useId();
  const group = (
    <KapiInputGroup size={size} className="kapi-tablefilter__group">
      {columnSelect && (
        <KapiSelect
          id={`${inputId}-col`}
          searchable={false}
          aria-label={text.filterColumn}
          className="kapi-tablefilter__col"
          options={[{ value: ALL_COLUMNS, label: text.filterAll }, ...options]}
          value={draft.column ?? ALL_COLUMNS}
          onChange={(v) => {
            if (v !== null) change({ ...draft, column: v === ALL_COLUMNS ? null : v }, true);
          }}
        />
      )}
      <KapiInput
        id={inputId}
        type="search"
        aria-label={label == null ? text.filter : undefined}
        placeholder={text.filterPlaceholder}
        spellCheck={false}
        startIcon={<Search />}
        loading={loading}
        clearable
        value={draft.text}
        // Sin selector no hay forma de volver a "Todas": una columna que venía en `value` no se arrastra.
        onChange={(e) => change({ text: e.target.value, column: columnSelect ? draft.column : null }, false)}
      />
    </KapiInputGroup>
  );

  return (
    <div
      {...rest}
      className={joinClasses("kapi-tablefilter", className)}
      role="search"
      aria-label={ariaLabel ?? text.region}
    >
      {/* Con etiqueta visible, el grupo entero va en un `KapiField` (el label apunta al texto). */}
      {label == null ? (
        group
      ) : (
        <KapiField label={label} htmlFor={inputId} {...slot(TABLE_FILTER_SLOTS, "field", classNames)}>
          {group}
        </KapiField>
      )}
      <span {...slot(TABLE_FILTER_SLOTS, "count", classNames)} aria-live="polite">
        {count && isFilterActive(value) ? `${count.shown} ${text.of} ${count.total}` : ""}
      </span>
    </div>
  );
}
