import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  GripVertical,
  Plus,
  Search,
  SlidersHorizontal
} from "lucide-react";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import { useVirtualList } from "../../hooks/useVirtualList";
import { foldSearchText } from "../groupSearchLogic";
import { KapiButton } from "../inputs/KapiButton";
import { KapiChecklist } from "../inputs/KapiChecklist";
import { KapiInput } from "../inputs/KapiInput";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { FieldChip, withDropMark } from "./FieldChip";
import {
  cleanPivotValue,
  clipPivotHeaders,
  isPivotSortColumn,
  nextDimensionSort,
  nextMeasureSort,
  pivotData,
  pivotFieldValues,
  pivotZoneKeys,
  placePivotField,
  removePivotField,
  visiblePivotRows,
  type KapiPivotDimension,
  type KapiPivotMeasure,
  type KapiPivotResult,
  type KapiPivotSort,
  type KapiPivotValue,
  type KapiPivotZone
} from "./pivotLogic";
import { PIVOT_SLOTS } from "./pivotSlots";
import { useFieldDrag } from "./useFieldDrag";
import "./KapiPivot.css";

/** Partes de `KapiPivot` que acepta `classNames`. */
export type KapiPivotClassNames = KapiClassNames<"pivot">;

/** Textos de `KapiPivot`. */
export type KapiPivotLabels = {
  /** Nombre de la región con los campos disponibles. */
  fields: string;
  /** Nombre accesible y texto de ayuda del buscador de campos. */
  searchFields: string;
  /** Cuando ningún campo coincide con la búsqueda. */
  noFields: string;
  dimensions: string;
  /** Nombre de la zona y del grupo de medidas. */
  measures: string;
  rows: string;
  columns: string;
  filters: string;
  /** Una zona sin campos. */
  emptyZone: string;
  /** Nombre del botón que agrega un campo sin arrastrarlo. */
  addTo: (field: string) => string;
  /** Pasa un campo elegido a otra zona. */
  moveTo: (zone: string) => string;
  moveBefore: string;
  moveAfter: string;
  remove: (field: string, zone: string) => string;
  /** Ayuda del filtro: sin nada marcado se muestran todos. */
  filterHint: string;
  /** Cuántos valores hay elegidos en un filtro, de cuántos. */
  selectedCount: (count: number, total: number) => string;
  /** Un campo en Filtros que todavía no filtra. */
  all: string;
  /** Aviso para lectores de pantalla al mover un campo. */
  moved: (field: string, zone: string, position: number, total: number) => string;
  /** Botones que esconden y muestran los campos y las zonas. */
  hideFields: string;
  showFields: string;
  /** Ayuda del encabezado que ordena. */
  sortBy: (field: string) => string;
  expandAll: string;
  collapseAll: string;
  expandRow: (row: string) => string;
  collapseRow: (row: string) => string;
  total: string;
  /** Nombre de la tabla. */
  table: string;
  /** El valor vacío de una dimensión. */
  emptyValue: string;
  /** Sin medidas elegidas. */
  noMeasures: string;
  /** Sin datos, o ninguno pasa los filtros. */
  empty: string;
  /** Cuando hay más columnas que `maxColumns`. */
  columnLimit: (shown: number, total: number) => string;
};

export const DEFAULT_PIVOT_LABELS: KapiPivotLabels = {
  fields: "Campos",
  searchFields: "Buscar campo…",
  noFields: "Ningún campo coincide",
  dimensions: "Dimensiones",
  measures: "Medidas",
  rows: "Filas",
  columns: "Columnas",
  filters: "Filtros",
  emptyZone: "Arrastra un campo o usa el botón +",
  addTo: (field) => `Agregar ${field} a…`,
  moveTo: (zone) => `Pasar a ${zone}`,
  moveBefore: "Mover antes",
  moveAfter: "Mover después",
  remove: (field, zone) => `Quitar ${field} de ${zone}`,
  filterHint: "Sin nada marcado se muestran todos.",
  selectedCount: (count, total) => `${count} de ${total}`,
  all: "todos",
  moved: (field, zone, position, total) => `${field} en ${zone}, lugar ${position} de ${total}`,
  hideFields: "Esconder campos",
  showFields: "Mostrar campos",
  sortBy: (field) => `Ordenar por ${field}`,
  expandAll: "Abrir todo",
  collapseAll: "Cerrar todo",
  expandRow: (row) => `Abrir ${row}`,
  collapseRow: (row) => `Cerrar ${row}`,
  total: "Total",
  table: "Resultado",
  emptyValue: "Sin dato",
  noMeasures: "Agrega una medida para ver los números.",
  empty: "Sin datos para mostrar",
  columnLimit: (shown, total) => `Se muestran ${shown} de ${total} columnas. Filtra para ver las demás.`
};

const EMPTY_VALUE: KapiPivotValue = { rows: [], columns: [], measures: [], filters: {} };
const ZONES: readonly KapiPivotZone[] = ["rows", "columns", "measures", "filters"];
const DIMENSION_ZONES: readonly KapiPivotZone[] = ["rows", "columns", "filters"];
/** Desde cuántas filas a la vista se dibuja sólo la ventana. */
const VIRTUAL_FROM = 100;
const ROW_ESTIMATE = 34;
/** Valores del filtro que se listan antes de «Ver más»; el buscador llega a todos. */
const FILTER_COLLAPSE = 50;
/** Valores elegidos que se nombran en el chip; con más, va sólo la cuenta. */
const SUMMARY_MAX = 3;

/** Atributos nativos (`id`, `data-*`, `aria-label`…) van al contenedor. */
export type KapiPivotProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "defaultValue" | "onChange"
> & {
  /** Los datos, uno por registro. */
  data: readonly object[];
  /** Campos por los que se puede agrupar y filtrar. */
  dimensions: readonly KapiPivotDimension[];
  /** Campos numéricos que se suman. */
  measures: readonly KapiPivotMeasure[];
  /** Qué campo va en cada zona (controlado). Una clave que ya no existe se ignora. */
  value?: KapiPivotValue | undefined;
  /** Configuración inicial, sin controlar. */
  defaultValue?: KapiPivotValue | undefined;
  /** Al mover, agregar, quitar o filtrar un campo, y al ordenar por un encabezado. */
  onChange?: ((value: KapiPivotValue) => void) | undefined;
  /** Acciones sobre la tabla (exportar). Como función recibe lo calculado, con los mismos números que se ven. */
  toolbarActions?: ReactNode | ((result: KapiPivotResult) => ReactNode);
  /** Qué se dice sin datos o cuando ninguno pasa los filtros. */
  emptyMessage?: ReactNode;
  /** Si se ven los campos y las zonas, o sólo la tabla (controlado). */
  fieldsOpen?: boolean | undefined;
  /** Si se ven al empezar, sin controlar. @default true */
  defaultFieldsOpen?: boolean | undefined;
  /** Al esconderlos o mostrarlos. */
  onFieldsOpenChange?: ((open: boolean) => void) | undefined;
  /** Filas hijas abiertas al empezar. @default false */
  defaultExpanded?: boolean | undefined;
  /** Alto máximo de la tabla, donde scrollea. @default "min(70vh, 640px)" */
  maxHeight?: CSSProperties["maxHeight"];
  /** Cuántas columnas de números se dibujan como máximo; si hay más, se avisa. @default 200 */
  maxColumns?: number | undefined;
  /** Textos propios (clave `pivot`). */
  labels?: KapiLabelsOverride<KapiPivotLabels> | undefined;
  /** Clases por parte; se suman a las propias. */
  classNames?: KapiPivotClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Tabla dinámica: los campos se reparten en Filas, Columnas, Medidas y Filtros, arrastrando o con el
 * botón «+» de cada campo, y la tabla se recalcula. Las filas con hijas llevan el subtotal y se abren.
 * Tocar el encabezado de una dimensión o de una medida ordena las filas.
 *
 * El cálculo es `pivotData`, exportada aparte para usarla sin la tabla.
 */
export function KapiPivot({
  data,
  dimensions,
  measures,
  value: valueProp,
  defaultValue = EMPTY_VALUE,
  onChange,
  toolbarActions,
  emptyMessage,
  fieldsOpen: fieldsOpenProp,
  defaultFieldsOpen = true,
  onFieldsOpenChange,
  defaultExpanded = false,
  maxHeight = "min(70vh, 640px)",
  maxColumns = 200,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiPivotProps) {
  const tx = useLabels("pivot", DEFAULT_PIVOT_LABELS, labels);
  const locale = useKapiFormatLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const [raw, setValue] = useControllableState(valueProp, defaultValue, onChange);
  const value = useMemo(() => cleanPivotValue(raw, dimensions, measures), [raw, dimensions, measures]);
  const [fieldsOpen, setFieldsOpen] = useControllableState(
    fieldsOpenProp,
    defaultFieldsOpen,
    onFieldsOpenChange
  );
  const bodyId = useId();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const measureOf = useMemo(() => new Map(measures.map((m) => [m.key, m])), [measures]);
  const labelOf = useMemo(
    () => new Map([...dimensions, ...measures].map((f) => [f.key, f.label] as const)),
    [dimensions, measures]
  );
  const zoneLabel: Record<KapiPivotZone, string> = {
    rows: tx.rows,
    columns: tx.columns,
    measures: tx.measures,
    filters: tx.filters
  };
  /* Una clave puede ser dimensión y medida a la vez (contar por el mismo campo): decide la zona. */
  const zonesFor = (kind: "dimension" | "measure") =>
    kind === "measure" ? (["measures"] as const) : DIMENSION_ZONES;

  /* El chip movido se vuelve a montar en otro lugar y pierde el foco: se lo devuelve tras dibujar. */
  const focusNext = useRef<{ zone: KapiPivotZone; key: string | undefined } | null>(null);
  useEffect(() => {
    const next = focusNext.current;
    if (!next) return;
    focusNext.current = null;
    const zone = rootRef.current?.querySelector<HTMLElement>(`[data-field-zone="${next.zone}"]`);
    const chip = [...(zone?.querySelectorAll<HTMLElement>("[data-field-key]") ?? [])].find(
      (el) => el.dataset.fieldKey === next.key
    );
    (chip?.querySelector<HTMLElement>(".kapi-fieldchip__label") ?? zone)?.focus();
  }, [value]);

  const place = (key: string, to: KapiPivotZone, index?: number, from?: KapiPivotZone) => {
    const next = placePivotField(value, key, to, index, from);
    const keys = pivotZoneKeys(next, to);
    setStatus(tx.moved(labelOf.get(key) ?? key, zoneLabel[to], keys.indexOf(key) + 1, keys.length));
    setValue(next);
  };
  const remove = (key: string, zone: KapiPivotZone) => {
    const keys = pivotZoneKeys(value, zone);
    const at = keys.indexOf(key);
    focusNext.current = { zone, key: keys[at + 1] ?? keys[at - 1] };
    setValue(removePivotField(value, key, zone));
  };
  const drag = useFieldDrag({
    rootRef,
    canDrop: (field, zone) => (field.kind === "measure") === (zone === "measures"),
    onDrop: (field, zone, index) =>
      place(field.key, zone as KapiPivotZone, index, (field.zone ?? undefined) as KapiPivotZone | undefined)
  });

  const result = useMemo(
    () => pivotData(data, { dimensions, measures, value, emptyLabel: tx.emptyValue, locale }),
    [data, dimensions, measures, value, tx.emptyValue, locale]
  );

  /* Los valores de cada campo en Filtros. Las claves van como texto: elegir un valor no los recalcula. */
  const filterKeys = JSON.stringify(Object.keys(value.filters));
  const filterValues = useMemo(
    () =>
      new Map(
        (JSON.parse(filterKeys) as string[]).map(
          (key) => [key, pivotFieldValues(data, key, tx.emptyValue, locale)] as const
        )
      ),
    [data, filterKeys, tx.emptyValue, locale]
  );
  const summaryOf = (key: string): string => {
    const chosen = value.filters[key] ?? [];
    if (chosen.length === 0) return tx.all;
    // Un valor guardado puede no estar en los datos (todavía cargan, o ya no existe): también cuenta.
    const all = new Set([...(filterValues.get(key) ?? []).map((v) => v.id), ...chosen]);
    const count = tx.selectedCount(chosen.length, all.size);
    if (chosen.length > SUMMARY_MAX) return count;
    return `${chosen.map((v) => (v === "" ? tx.emptyValue : v)).join(", ")} (${count})`;
  };

  const renderChip = (key: string, zone: KapiPivotZone) => {
    const label = labelOf.get(key) ?? key;
    const kind = zone === "measures" ? "measure" : "dimension";
    const keys = pivotZoneKeys(value, zone);
    const at = keys.indexOf(key);
    return (
      <FieldChip
        key={key}
        slots={{
          chip: slot(PIVOT_SLOTS, "chip", classNames),
          panel: slot(PIVOT_SLOTS, "panel", classNames)
        }}
        fieldKey={key}
        label={label}
        summary={zone === "filters" ? summaryOf(key) : undefined}
        active={zone === "filters" && (value.filters[key] ?? []).length > 0}
        dragged={drag.dragged?.key === key && drag.dragged.zone === zone}
        onPointerDown={(event) => drag.onPointerDown(event, { key, label, zone, kind })}
        removeLabel={tx.remove(label, zoneLabel[zone])}
        onRemove={() => remove(key, zone)}
      >
        {(close) => {
          const move = (to: KapiPivotZone, index?: number) => {
            close();
            focusNext.current = { zone: to, key };
            place(key, to, index, zone);
          };
          return (
            <>
              {kind === "dimension" && (
                <PivotFilter
                  data={data}
                  field={key}
                  label={label}
                  hint={tx.filterHint}
                  emptyLabel={tx.emptyValue}
                  locale={locale}
                  value={value.filters[key] ?? []}
                  onChange={(chosen) => setValue({ ...value, filters: { ...value.filters, [key]: chosen } })}
                />
              )}
              <div className="kapi-fieldpop__actions">
                <KapiButton size="sm" disabled={at === 0} onClick={() => move(zone, at - 1)}>
                  {tx.moveBefore}
                </KapiButton>
                <KapiButton size="sm" disabled={at === keys.length - 1} onClick={() => move(zone, at + 1)}>
                  {tx.moveAfter}
                </KapiButton>
                {zonesFor(kind)
                  .filter((z) => z !== zone)
                  .map((z) => (
                    <KapiButton key={z} size="sm" onClick={() => move(z)}>
                      {tx.moveTo(zoneLabel[z])}
                    </KapiButton>
                  ))}
              </div>
            </>
          );
        }}
      </FieldChip>
    );
  };

  const wanted = foldSearchText(query);
  const fieldGroups = (
    [
      ["dimension", tx.dimensions, dimensions],
      ["measure", tx.measures, measures]
    ] as const
  )
    .map(([kind, title, list]) => ({
      kind,
      title,
      list: list.filter((f) => foldSearchText(f.label).includes(wanted))
    }))
    .filter((g) => g.list.length > 0);

  return (
    <div {...rest} ref={rootRefs} {...slot(PIVOT_SLOTS, "root", classNames, className)}>
      <div className={`kapi-pivot__body${fieldsOpen ? "" : " is-bare"}`}>
        <div
          {...slot(PIVOT_SLOTS, "fields", classNames)}
          id={`${bodyId}-fields`}
          role="group"
          aria-label={tx.fields}
          hidden={!fieldsOpen}
        >
          <KapiInput
            type="search"
            size="sm"
            aria-label={tx.searchFields}
            placeholder={tx.searchFields}
            startIcon={<Search />}
            clearable
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="kapi-pivot__fieldlist">
            {fieldGroups.map(({ kind, title, list }) => (
              <div key={kind} role="group" aria-label={title}>
                <p className="kapi-pivot__title">{title}</p>
                <ul className="kapi-pivot__fieldgroup">
                  {list.map((field) => {
                    const used = ZONES.filter(
                      (z) =>
                        (z === "measures") === (kind === "measure") &&
                        pivotZoneKeys(value, z).includes(field.key)
                    );
                    return (
                      <li
                        key={field.key}
                        {...slot(PIVOT_SLOTS, "field", classNames, used.length > 0 ? "is-used" : undefined)}
                        onPointerDown={(event) =>
                          drag.onPointerDown(event, { key: field.key, label: field.label, zone: null, kind })
                        }
                      >
                        <span className="kapi-fieldchip__grip" data-field-grip="" aria-hidden="true">
                          <GripVertical size={14} />
                        </span>
                        <span className="kapi-fieldchip__text" title={field.label}>
                          {field.label}
                        </span>
                        <KapiMenuButton
                          icon={<Plus size={16} />}
                          size="xs"
                          variant="ghost"
                          aria-label={tx.addTo(field.label)}
                          items={zonesFor(kind).map((zone) => ({
                            id: zone,
                            label: zoneLabel[zone],
                            disabled: used.includes(zone),
                            onClick: () => place(field.key, zone)
                          }))}
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {fieldGroups.length === 0 && <p className="kapi-pivot__hint kapi-muted">{tx.noFields}</p>}
          </div>
        </div>

        <div className="kapi-pivot__main">
          <div {...slot(PIVOT_SLOTS, "zones", classNames)} id={`${bodyId}-zones`} hidden={!fieldsOpen}>
            {ZONES.map((zone) => {
              const keys = pivotZoneKeys(value, zone);
              const at = drag.dropAt(zone);
              return (
                <div
                  key={zone}
                  {...slot(PIVOT_SLOTS, "zone", classNames, at !== null ? "is-target" : undefined)}
                  role="group"
                  aria-label={zoneLabel[zone]}
                  data-field-zone={zone}
                  tabIndex={-1}
                >
                  <p className="kapi-pivot__title">{zoneLabel[zone]}</p>
                  <div className="kapi-pivot__chips">
                    {withDropMark(
                      keys.map((key) => ({ key, node: renderChip(key, zone) })),
                      at,
                      drag.dragged?.key
                    )}
                    {keys.length === 0 && at === null && (
                      <span className="kapi-pivot__hint kapi-muted">{tx.emptyZone}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <PivotTable
            result={result}
            rowFields={value.rows.map((key) => ({ key, label: labelOf.get(key) ?? key }))}
            sort={value.sort}
            onSort={(sort) => {
              const { sort: _sort, ...next } = value;
              setValue(sort ? { ...next, sort } : next);
            }}
            fieldsButton={
              <KapiButton
                size="sm"
                variant="ghost"
                icon={<SlidersHorizontal size={16} />}
                aria-expanded={fieldsOpen}
                aria-controls={`${bodyId}-fields ${bodyId}-zones`}
                onClick={() => setFieldsOpen(!fieldsOpen)}
              >
                {fieldsOpen ? tx.hideFields : tx.showFields}
              </KapiButton>
            }
            measureOf={measureOf}
            hasMeasures={value.measures.length > 0}
            defaultExpanded={defaultExpanded}
            maxHeight={maxHeight}
            maxColumns={maxColumns}
            emptyMessage={emptyMessage ?? tx.empty}
            toolbarActions={typeof toolbarActions === "function" ? toolbarActions(result) : toolbarActions}
            tx={tx}
            locale={locale}
            classNames={classNames}
          />
        </div>
      </div>
      <span className="kapi-sr-only" role="status">
        {status}
      </span>
      {drag.ghost}
    </div>
  );
}

const PivotFilter = ({
  data,
  field,
  label,
  hint,
  emptyLabel,
  locale,
  value,
  onChange
}: {
  data: readonly object[];
  field: string;
  label: string;
  hint: string;
  emptyLabel: string;
  locale: string;
  value: readonly string[];
  onChange: (value: string[]) => void;
}) => {
  const items = useMemo(
    () => pivotFieldValues(data, field, emptyLabel, locale),
    [data, field, emptyLabel, locale]
  );
  return (
    <>
      <p className="kapi-fieldpop__hint kapi-muted">{hint}</p>
      <KapiChecklist
        aria-label={label}
        items={items}
        value={value}
        onChange={onChange}
        searchable
        collapse={FILTER_COLLAPSE}
      />
    </>
  );
};

/** Encabezado que ordena al tocarlo. */
const SortButton = ({
  label,
  direction,
  title,
  onClick
}: {
  label: string;
  direction: KapiPivotSort["direction"] | undefined;
  title: string;
  onClick: () => void;
}) => {
  const Icon = direction === "asc" ? ChevronUp : direction === "desc" ? ChevronDown : ChevronsUpDown;
  return (
    <button
      type="button"
      className={`kapi-pivot__sort${direction ? " is-active" : ""}`}
      title={title}
      onClick={onClick}
    >
      {label}
      <Icon size={13} aria-hidden="true" />
    </button>
  );
};

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

const PivotTable = ({
  result,
  rowFields,
  sort,
  onSort,
  fieldsButton,
  measureOf,
  hasMeasures,
  defaultExpanded,
  maxHeight,
  maxColumns,
  emptyMessage,
  toolbarActions,
  tx,
  locale,
  classNames
}: {
  result: KapiPivotResult;
  rowFields: readonly { key: string; label: string }[];
  sort: KapiPivotSort | undefined;
  onSort: (sort: KapiPivotSort | undefined) => void;
  fieldsButton: ReactNode;
  measureOf: ReadonlyMap<string, KapiPivotMeasure>;
  hasMeasures: boolean;
  defaultExpanded: boolean;
  maxHeight: CSSProperties["maxHeight"];
  maxColumns: number;
  emptyMessage: ReactNode;
  toolbarActions: ReactNode;
  tx: KapiPivotLabels;
  locale: string;
  classNames: KapiPivotClassNames | undefined;
}) => {
  /* `all` es el estado de las filas que nadie tocó; `flipped`, las que están al revés. */
  const [open, setOpen] = useState({ all: defaultExpanded, flipped: new Set<string>() });
  const isOpen = (id: string) => open.all !== open.flipped.has(id);
  const toggle = (id: string) =>
    setOpen((was) => {
      const flipped = new Set(was.flipped);
      if (!flipped.delete(id)) flipped.add(id);
      return { all: was.all, flipped };
    });
  const visible = useMemo(
    () => visiblePivotRows(result.rows, (id) => open.all !== open.flipped.has(id)),
    [result.rows, open]
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const keys = useMemo(() => visible.map((row) => row.id), [visible]);
  const virtual = visible.length > VIRTUAL_FROM;
  const list = useVirtualList({
    enabled: virtual,
    count: visible.length,
    scrollRef,
    estimate: ROW_ESTIMATE,
    measure: true,
    keys,
    fallbackViewHeight: 480
  });

  const columns = result.columns.slice(0, maxColumns);
  const headers = clipPivotHeaders(result.headers, columns.length);
  const format = (value: number, measure: string) =>
    measureOf.get(measure)?.format?.(value) ?? formatDataValue(value, locale);
  const cells = (values: readonly number[]) =>
    columns.map((column, i) => (
      <td key={column.id} className={values[i] === 0 ? "is-zero" : undefined}>
        {format(values[i] ?? 0, column.measure)}
      </td>
    ));
  const nested = result.rows.some((row) => row.hasChildren);
  const empty = columns.length === 0;
  /* Sin un orden por números, cada dimensión va por nombre: el encabezado lo dice. */
  const dimensionDirection = (key: string) =>
    sort?.by === "measure" ? undefined : sort?.key === key ? sort.direction : "asc";
  const corner = (rowSpan?: number) => (
    <th
      scope="col"
      rowSpan={rowSpan}
      aria-sort={
        rowFields.length === 0
          ? undefined
          : sort?.by === "measure"
            ? "none"
            : ARIA_SORT[sort?.direction ?? "asc"]
      }
    >
      {rowFields.length === 0
        ? tx.total
        : rowFields.map(({ key, label }, i) => (
            <Fragment key={key}>
              {i > 0 && " / "}
              <SortButton
                label={label}
                direction={dimensionDirection(key)}
                title={tx.sortBy(label)}
                onClick={() => onSort(nextDimensionSort(sort, key))}
              />
            </Fragment>
          ))}
    </th>
  );
  const pad = (height: number) =>
    height > 0 && (
      <tr aria-hidden="true" className="kapi-pivot__pad">
        <td colSpan={columns.length + 1} style={{ height }} />
      </tr>
    );

  return (
    <>
      <div {...slot(PIVOT_SLOTS, "toolbar", classNames)}>
        {fieldsButton}
        {nested && !empty && (
          <>
            <KapiButton size="sm" variant="ghost" onClick={() => setOpen({ all: true, flipped: new Set() })}>
              {tx.expandAll}
            </KapiButton>
            <KapiButton size="sm" variant="ghost" onClick={() => setOpen({ all: false, flipped: new Set() })}>
              {tx.collapseAll}
            </KapiButton>
          </>
        )}
        {toolbarActions && <div className="kapi-pivot__actions">{toolbarActions}</div>}
      </div>
      {empty ? (
        <p {...slot(PIVOT_SLOTS, "empty", classNames, "kapi-muted")}>
          {hasMeasures ? emptyMessage : tx.noMeasures}
        </p>
      ) : (
        <>
          {columns.length < result.columns.length && (
            <p className="kapi-pivot__hint kapi-muted" role="status">
              {tx.columnLimit(columns.length, result.columns.length)}
            </p>
          )}
          <div
            ref={scrollRef}
            {...slot(PIVOT_SLOTS, "scroll", classNames)}
            style={{ maxHeight }}
            onScroll={list.onScroll}
            role="region"
            aria-label={tx.table}
            tabIndex={0}
          >
            <table
              {...slot(PIVOT_SLOTS, "table", classNames)}
              aria-label={tx.table}
              aria-rowcount={virtual ? headers.length + visible.length + 2 : undefined}
            >
              <thead>
                {headers.map((level, i) => (
                  <tr key={i}>
                    {i === 0 && corner(headers.length + 1)}
                    {level.map((cell) => (
                      <th key={cell.id} scope="colgroup" colSpan={cell.span} className="kapi-pivot__group">
                        {cell.label}
                      </th>
                    ))}
                  </tr>
                ))}
                <tr>
                  {headers.length === 0 && corner()}
                  {columns.map((column) => {
                    const label = measureOf.get(column.measure)?.label ?? column.measure;
                    const direction = isPivotSortColumn(sort, column) ? sort?.direction : undefined;
                    if (rowFields.length === 0)
                      return (
                        <th key={column.id} scope="col">
                          {label}
                        </th>
                      );
                    return (
                      <th key={column.id} scope="col" aria-sort={direction ? ARIA_SORT[direction] : "none"}>
                        <SortButton
                          label={label}
                          direction={direction}
                          title={tx.sortBy([...column.path, label].join(", "))}
                          onClick={() => onSort(nextMeasureSort(sort, column))}
                        />
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {pad(list.padTop)}
                {visible.slice(list.start, list.end).map((row, i) => (
                  <tr
                    key={row.id}
                    data-vindex={list.start + i}
                    aria-rowindex={virtual ? headers.length + list.start + i + 2 : undefined}
                    className={row.hasChildren ? "is-parent" : undefined}
                  >
                    <th scope="row" style={{ "--kapi-pivot-level": row.level } as CSSProperties}>
                      <span className="kapi-pivot__rowhead">
                        {row.hasChildren ? (
                          <button
                            type="button"
                            className="kapi-pivot__toggle"
                            aria-expanded={isOpen(row.id)}
                            aria-label={isOpen(row.id) ? tx.collapseRow(row.label) : tx.expandRow(row.label)}
                            onClick={() => toggle(row.id)}
                          >
                            <ChevronRight size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          nested && <span className="kapi-pivot__toggle" aria-hidden="true" />
                        )}
                        {row.label}
                      </span>
                    </th>
                    {cells(result.getValues(row))}
                  </tr>
                ))}
                {pad(list.padBottom)}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">{tx.total}</th>
                  {cells(result.totals)}
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </>
  );
};
