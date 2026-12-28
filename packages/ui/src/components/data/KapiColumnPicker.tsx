import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { Plus } from "lucide-react";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import { KapiButton } from "../inputs/KapiButton";
import { KapiChecklist } from "../inputs/KapiChecklist";
import { KapiDatePicker } from "../inputs/KapiDatePicker";
import { KapiField } from "../inputs/KapiField";
import { KapiInput } from "../inputs/KapiInput";
import { KapiSelect } from "../inputs/KapiSelect";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { joinClasses } from "../rootProps";
import { slot } from "../slotsLogic";
import {
  cleanColumnItems,
  columnFilterTest,
  fromIsoDay,
  moveColumnItem,
  toIsoDay,
  type KapiColumnFilter,
  type KapiColumnPickerColumn,
  type KapiColumnPickerItem,
  type KapiColumnTextFilter
} from "./columnFilterLogic";
import { COLUMN_PICKER_SLOTS } from "./columnPickerSlots";
import { FieldChip, withDropMark } from "./FieldChip";
import { useFieldDrag } from "./useFieldDrag";
import "./KapiColumnPicker.css";

/** Partes de `KapiColumnPicker` que acepta `classNames`. */
export type KapiColumnPickerClassNames = KapiClassNames<"columnPicker">;

/** Textos de `KapiColumnPicker`. */
export type KapiColumnPickerLabels = {
  /** Nombre accesible de la lista de columnas elegidas. */
  list: string;
  /** El buscador que agrega una columna. */
  add: string;
  /** Sin columnas elegidas. */
  empty: string;
  remove: (column: string) => string;
  moveBefore: string;
  moveAfter: string;
  clearFilter: string;
  /** Nombre del selector de comparación de un filtro de texto. */
  operator: string;
  contains: string;
  equals: string;
  notEquals: string;
  startsWith: string;
  endsWith: string;
  /** Comparación por rango, en números y fechas. */
  between: string;
  /** Comparación que deja las filas sin dato. */
  isEmpty: string;
  /** Nombre del campo con el texto buscado. */
  text: string;
  /** Nombre del campo con el número de «es distinto de». */
  number: string;
  from: string;
  to: string;
  /** Cómo se cita en el chip el texto buscado. */
  quote: (text: string) => string;
  /** Cuántas opciones hay elegidas, cuando no entran en el chip. */
  selectedCount: (count: number) => string;
  /** Aviso para lectores de pantalla al agregar o mover. */
  moved: (column: string, position: number, total: number) => string;
};

export const DEFAULT_COLUMN_PICKER_LABELS: KapiColumnPickerLabels = {
  list: "Columnas elegidas",
  add: "Agregar columna",
  empty: "Todavía no hay columnas elegidas",
  remove: (column) => `Quitar ${column}`,
  moveBefore: "Mover antes",
  moveAfter: "Mover después",
  clearFilter: "Quitar filtro",
  operator: "Cómo comparar",
  contains: "contiene",
  equals: "es igual a",
  notEquals: "es distinto de",
  startsWith: "empieza con",
  endsWith: "termina con",
  between: "está entre",
  isEmpty: "está vacío",
  text: "Texto",
  number: "Número",
  from: "Desde",
  to: "Hasta",
  quote: (text) => `"${text}"`,
  selectedCount: (count) => `${count} elegidas`,
  moved: (column, position, total) => `${column}, lugar ${position} de ${total}`
};

const NO_ITEMS: readonly KapiColumnPickerItem[] = [];
/** Opciones elegidas que se escriben en el chip; con más, se cuentan. */
const SUMMARY_MAX = 3;
const OPTIONS_COLLAPSE = 50;
const ZONE = "columns";

/** Dónde va «Agregar columna» en `KapiColumnPicker`. */
export type KapiColumnPickerAddPlacement = "start" | "end" | "none";

/** Atributos nativos (`id`, `data-*`…) van al contenedor. */
export type KapiColumnPickerProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "defaultValue" | "onChange"
> & {
  /** Las columnas que se pueden elegir. */
  columns: readonly KapiColumnPickerColumn[];
  /** Las elegidas, en orden, cada una con su filtro (controlado). Una que ya no existe se ignora. */
  value?: readonly KapiColumnPickerItem[] | undefined;
  /** Las elegidas al empezar, sin controlar. */
  defaultValue?: readonly KapiColumnPickerItem[] | undefined;
  /** Al agregar, quitar, reordenar o filtrar. */
  onChange?: ((value: KapiColumnPickerItem[]) => void) | undefined;
  /**
   * Dónde va «Agregar columna»: `end` después de la última elegida; `start` en su propia línea arriba, así no se corre
   * al agregar; `none` no lo dibuja, para una app que agrega desde otro lado. @default "end"
   */
  addPlacement?: KapiColumnPickerAddPlacement | undefined;
  /** Textos propios (clave `columnPicker`). */
  labels?: KapiLabelsOverride<KapiColumnPickerLabels> | undefined;
  /** Clases por parte; se suman a las propias. */
  classNames?: KapiColumnPickerClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Elegir las columnas de un listado y filtrarlas en el mismo lugar: un chip por columna, en su orden.
 * El chip se arrastra para reordenar; al tocarlo abre el filtro de su tipo y las mismas acciones para
 * el teclado y el teléfono. `applyColumnFilters` aplica el resultado a las filas.
 */
export function KapiColumnPicker({
  columns,
  value: valueProp,
  defaultValue = NO_ITEMS,
  onChange,
  addPlacement = "end",
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiColumnPickerProps) {
  const tx = useLabels("columnPicker", DEFAULT_COLUMN_PICKER_LABELS, labels);
  const locale = useKapiFormatLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const [raw, setItems] = useControllableState<readonly KapiColumnPickerItem[], KapiColumnPickerItem[]>(
    valueProp,
    defaultValue,
    onChange
  );
  const items = cleanColumnItems(raw, columns);
  const [status, setStatus] = useState("");
  const columnOf = (key: string) => columns.find((c) => c.key === key)!;

  /* Al mover o quitar un chip, el foco sigue en él o pasa al vecino. */
  const focusNext = useRef<{ key: string | undefined } | null>(null);
  useEffect(() => {
    const next = focusNext.current;
    if (!next) return;
    focusNext.current = null;
    const chip = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-field-key]") ?? [])].find(
      (el) => el.dataset.fieldKey === next.key
    );
    const list = rootRef.current?.querySelector<HTMLElement>("[data-field-zone]");
    (chip?.querySelector<HTMLElement>(".kapi-fieldchip__label") ?? list)?.focus();
  });

  const move = (key: string, index: number) => {
    setStatus(tx.moved(columnOf(key).label, index + 1, items.length));
    setItems(moveColumnItem(items, key, index));
  };
  const drag = useFieldDrag({
    rootRef,
    canDrop: () => true,
    onDrop: (field, _zone, index) => move(field.key, index)
  });

  const day = (value: string | undefined) => {
    const date = fromIsoDay(value);
    return date ? new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(date) : undefined;
  };
  const summaryOf = ({ type, options = [] }: KapiColumnPickerColumn, filter?: KapiColumnFilter) => {
    if (!filter || !columnFilterTest(type, filter)) return undefined;
    if ("values" in filter) {
      if (filter.values.length > SUMMARY_MAX) return tx.selectedCount(filter.values.length);
      return filter.values.map((v) => options.find((o) => o.value === v)?.label ?? v).join(", ");
    }
    if ("op" in filter) {
      if (filter.op === "empty") return tx.isEmpty;
      return `${tx[filter.op]} ${tx.quote(filter.value?.trim() ?? "")}`;
    }
    if ("not" in filter && typeof filter.not === "number")
      return `${tx.notEquals} ${formatDataValue(filter.not, locale)}`;
    const write = (v: string | number | undefined) =>
      typeof v === "number" ? formatDataValue(v, locale) : day(v);
    const from = write(filter.from);
    const to = write(filter.to);
    if (from !== undefined && to !== undefined) return `${from} – ${to}`;
    return from !== undefined ? `${tx.from.toLowerCase()} ${from}` : `${tx.to.toLowerCase()} ${to}`;
  };

  const chips = items.map(({ key, filter }, at) => {
    const column = columnOf(key);
    const { label } = column;
    const summary = summaryOf(column, filter);
    const setFilter = (next: KapiColumnFilter | undefined) =>
      setItems(items.map((i) => (i.key === key ? (next ? { key, filter: next } : { key }) : i)));
    return {
      key,
      node: (
        <FieldChip
          key={key}
          slots={{
            chip: slot(COLUMN_PICKER_SLOTS, "chip", classNames),
            panel: slot(COLUMN_PICKER_SLOTS, "panel", classNames)
          }}
          fieldKey={key}
          label={label}
          summary={summary}
          active={summary !== undefined}
          dragged={drag.dragged?.key === key}
          onPointerDown={(event) => drag.onPointerDown(event, { key, label, zone: ZONE })}
          removeLabel={tx.remove(label)}
          onRemove={() => {
            focusNext.current = { key: (items[at + 1] ?? items[at - 1])?.key };
            setItems(items.filter((i) => i.key !== key));
          }}
        >
          {(close) => {
            const shift = (index: number) => {
              close();
              focusNext.current = { key };
              move(key, index);
            };
            return (
              <>
                <FilterEditor column={column} filter={filter} onChange={setFilter} tx={tx} />
                <div className="kapi-fieldpop__actions">
                  {summary !== undefined && (
                    <KapiButton size="sm" onClick={() => setFilter(undefined)}>
                      {tx.clearFilter}
                    </KapiButton>
                  )}
                  <KapiButton size="sm" disabled={at === 0} onClick={() => shift(at - 1)}>
                    {tx.moveBefore}
                  </KapiButton>
                  <KapiButton size="sm" disabled={at === items.length - 1} onClick={() => shift(at + 1)}>
                    {tx.moveAfter}
                  </KapiButton>
                </div>
              </>
            );
          }}
        </FieldChip>
      )
    };
  });

  const left = columns.filter((c) => !items.some((i) => i.key === c.key));
  const add = (
    <KapiSelect
      variant="chip"
      size="sm"
      icon={<Plus size={14} />}
      searchable
      disabled={left.length === 0}
      aria-label={tx.add}
      placeholder={tx.add}
      options={left.map((c) => ({ value: c.key, label: c.label }))}
      value={null}
      onChange={(key) => {
        if (key === null) return;
        setStatus(tx.moved(columnOf(key).label, items.length + 1, items.length + 1));
        setItems([...items, { key }]);
      }}
    />
  );
  return (
    <div
      {...rest}
      ref={rootRefs}
      {...slot(
        COLUMN_PICKER_SLOTS,
        "root",
        classNames,
        joinClasses(addPlacement === "start" && "kapi-colpicker--add-start", className)
      )}
    >
      {addPlacement === "start" && add}
      <div
        {...slot(COLUMN_PICKER_SLOTS, "list", classNames)}
        role="group"
        aria-label={tx.list}
        data-field-zone={ZONE}
        tabIndex={-1}
      >
        {withDropMark(chips, drag.dropAt(ZONE), drag.dragged?.key)}
        {items.length === 0 && (
          <span {...slot(COLUMN_PICKER_SLOTS, "empty", classNames, "kapi-muted")}>{tx.empty}</span>
        )}
      </div>
      {addPlacement === "end" && add}
      <span className="kapi-sr-only" role="status">
        {status}
      </span>
      {drag.ghost}
    </div>
  );
}

const FilterEditor = ({
  column,
  filter,
  onChange,
  tx
}: {
  column: KapiColumnPickerColumn;
  filter: KapiColumnFilter | undefined;
  onChange: (filter: KapiColumnFilter | undefined) => void;
  tx: KapiColumnPickerLabels;
}): ReactNode => {
  if (column.type === "options")
    return (
      <KapiChecklist
        aria-label={column.label}
        items={(column.options ?? []).map((o) => ({ id: o.value, label: o.label }))}
        value={filter && "values" in filter ? filter.values : []}
        onChange={(values) => onChange(values.length > 0 ? { values } : undefined)}
        searchable
        collapse={OPTIONS_COLLAPSE}
      />
    );
  if (column.type === "text") {
    const current: KapiColumnTextFilter = filter && "op" in filter ? filter : { op: "contains" };
    return (
      <>
        <KapiSelect
          aria-label={tx.operator}
          size="sm"
          searchable={false}
          options={[
            { value: "contains", label: tx.contains },
            { value: "equals", label: tx.equals },
            { value: "notEquals", label: tx.notEquals },
            { value: "startsWith", label: tx.startsWith },
            { value: "endsWith", label: tx.endsWith },
            { value: "empty", label: tx.isEmpty }
          ]}
          value={current.op}
          onChange={(op) => op && onChange({ ...current, op })}
        />
        {current.op !== "empty" && (
          <KapiInput
            size="sm"
            aria-label={tx.text}
            placeholder={tx.text}
            clearable
            value={current.value ?? ""}
            onChange={(e) => onChange({ op: current.op, value: e.target.value })}
          />
        )}
      </>
    );
  }
  const range: { from?: string | number | undefined; to?: string | number | undefined } =
    filter && !("op" in filter) && !("values" in filter) ? filter : {};
  const setEnd = (end: "from" | "to", next: string | number | undefined) => {
    const { from, to } = range;
    const others =
      end === "from" ? { ...(to !== undefined && { to }) } : { ...(from !== undefined && { from }) };
    const changed = next === undefined ? others : { ...others, [end]: next };
    onChange(Object.keys(changed).length > 0 ? (changed as KapiColumnFilter) : undefined);
  };
  const empty = filter !== undefined && "op" in filter && filter.op === "empty";
  // Un `not` vacío junto a un rango (un filtro guardado) no filtra: manda el rango, como en la lógica.
  const not =
    filter &&
    "not" in filter &&
    (typeof filter.not === "number" || (filter.from === undefined && filter.to === undefined))
      ? filter
      : undefined;
  return (
    <>
      <KapiSelect
        aria-label={tx.operator}
        size="sm"
        searchable={false}
        options={[
          { value: "between", label: tx.between },
          ...(column.type === "number" ? [{ value: "not" as const, label: tx.notEquals }] : []),
          { value: "empty", label: tx.isEmpty }
        ]}
        value={empty ? "empty" : not ? "not" : "between"}
        onChange={(op) => {
          if (op === "empty") onChange({ op });
          else if (op === "not") onChange({ not: undefined });
          else if (empty || not) onChange(undefined);
        }}
      />
      {not && (
        <KapiInput
          size="sm"
          type="number"
          step="any"
          aria-label={tx.number}
          placeholder={tx.number}
          value={not.not ?? ""}
          onChange={(e) => onChange({ not: e.target.value === "" ? undefined : Number(e.target.value) })}
        />
      )}
      {!empty && !not && (
        <div className="kapi-colpicker__range">
          {(["from", "to"] as const).map((end) => {
            const at = range[end];
            return (
              <KapiField key={end} label={tx[end]}>
                {column.type === "number" ? (
                  <KapiInput
                    size="sm"
                    type="number"
                    step="any"
                    value={typeof at === "number" ? at : ""}
                    onChange={(e) => setEnd(end, e.target.value === "" ? undefined : Number(e.target.value))}
                  />
                ) : (
                  <KapiDatePicker
                    size="sm"
                    value={typeof at === "string" ? fromIsoDay(at) : null}
                    onChange={(date) => setEnd(end, toIsoDay(date) ?? undefined)}
                  />
                )}
              </KapiField>
            );
          })}
        </div>
      )}
    </>
  );
};
