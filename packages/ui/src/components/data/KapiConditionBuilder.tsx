import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import { KapiDatePicker } from "../inputs/KapiDatePicker";
import { KapiInput } from "../inputs/KapiInput";
import { KapiNumberInput } from "../inputs/KapiNumberInput";
import { KapiRepeater } from "../inputs/KapiRepeater";
import { KapiSelect } from "../inputs/KapiSelect";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { joinClasses } from "../rootProps";
import { slot } from "../slotsLogic";
import { fromIsoDay, toIsoDay } from "./columnFilterLogic";
import { CONDITION_BUILDER_SLOTS } from "./conditionBuilderSlots";
import {
  completeConditions,
  groupConditions,
  keepGroups,
  newCondition,
  OPERATORS,
  valueKindOf,
  type KapiCondition,
  type KapiConditionColumn,
  type KapiConditionColumnType,
  type KapiConditionOperator
} from "./conditionLogic";
import "./KapiConditionBuilder.css";

/** Partes de `KapiConditionBuilder` que acepta `classNames`. */
export type KapiConditionBuilderClassNames = KapiClassNames<"conditionBuilder">;

/** Textos de `KapiConditionBuilder`. */
export type KapiConditionBuilderLabels = {
  /** Nombre accesible del conjunto. */
  title: string;
  add: string;
  /** Nombre accesible de cada condición. */
  row: (n: number) => string;
  remove: (n: number) => string;
  added: (n: number) => string;
  removed: (n: number) => string;
  /** Lo que encabeza la primera condición, que no se une con nada. */
  first: string;
  /** Nombre del selector que une una condición con la anterior. */
  join: string;
  and: string;
  or: string;
  /** Nombre del selector de columna. */
  column: string;
  /** Nombre del selector de comparación. */
  operator: string;
  /** Nombre de cada comparación, que puede cambiar con el tipo de la columna. */
  operatorName: (operator: KapiConditionOperator, type: KapiConditionColumnType) => string;
  /** Nombre del campo del valor. */
  value: string;
  textPlaceholder: string;
  numberPlaceholder: string;
  optionsPlaceholder: string;
  from: string;
  to: string;
  /** Las condiciones que filtran, en palabras. */
  summary: (reading: string) => string;
  /** Cómo se unen, mientras ninguna filtra. */
  hint: string;
  /** Cómo se cita un texto en la lectura. */
  quote: (text: string) => string;
  /** Cuántas opciones hay elegidas, cuando son muchas para nombrarlas. */
  selectedCount: (count: number) => string;
};

const OPERATOR_NAMES: Record<KapiConditionOperator, string> = {
  contains: "contiene",
  notContains: "no contiene",
  equals: "es igual a",
  notEquals: "es distinto de",
  startsWith: "empieza con",
  endsWith: "termina con",
  greater: "es mayor que",
  atLeast: "es mayor o igual que",
  less: "es menor que",
  atMost: "es menor o igual que",
  between: "está entre",
  in: "es alguna de",
  notIn: "no es ninguna de",
  isTrue: "es sí",
  isFalse: "es no",
  empty: "está vacío",
  notEmpty: "no está vacío"
};
const DATE_NAMES: Partial<Record<KapiConditionOperator, string>> = {
  equals: "es el",
  notEquals: "no es el",
  greater: "es después del",
  atLeast: "es desde el",
  less: "es antes del",
  atMost: "es hasta el"
};

export const DEFAULT_CONDITION_BUILDER_LABELS: KapiConditionBuilderLabels = {
  title: "Condiciones",
  add: "Agregar condición",
  row: (n) => `Condición ${n}`,
  remove: (n) => `Quitar condición ${n}`,
  added: (n) => `Condición ${n} agregada`,
  removed: (n) => `Condición ${n} quitada`,
  first: "Donde",
  join: "Unión con la anterior",
  and: "y",
  or: "o",
  column: "Columna",
  operator: "Comparación",
  operatorName: (operator, type) =>
    (type === "date" ? DATE_NAMES[operator] : undefined) ?? OPERATOR_NAMES[operator],
  value: "Valor",
  textPlaceholder: "Escribe el valor",
  numberPlaceholder: "Escribe el número",
  optionsPlaceholder: "Elige de la lista",
  from: "Desde",
  to: "Hasta",
  summary: (reading) => `Se ven las filas donde ${reading}.`,
  hint: 'Las unidas con "o" forman un grupo: alcanza con que se cumpla una. Lo demás se cumple todo.',
  quote: (text) => `"${text}"`,
  selectedCount: (count) => `${count} elegidas`
};

const NO_CONDITIONS: readonly KapiCondition[] = [];
/** Opciones elegidas que se nombran en la lectura; con más, se cuentan. */
const NAMED_MAX = 3;

/** Atributos nativos (`id`, `data-*`…) van al contenedor. */
export type KapiConditionBuilderProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "defaultValue" | "onChange"
> & {
  /** Las columnas por las que se puede filtrar, cada una con su tipo. */
  columns: readonly KapiConditionColumn[];
  /** Las condiciones, en orden (controlado). */
  value?: readonly KapiCondition[] | undefined;
  /** Las condiciones al empezar, sin controlar. */
  defaultValue?: readonly KapiCondition[] | undefined;
  /** Al agregar, quitar o cambiar una condición. Las que no tienen su valor también vienen: no filtran. */
  onChange?: ((value: KapiCondition[]) => void) | undefined;
  /** Cuántas condiciones se pueden agregar. Sin ella, no hay tope. */
  max?: number | undefined;
  /** Escribe abajo, en palabras, lo que se está filtrando. @default true */
  summary?: boolean | undefined;
  /** Deshabilita todo. */
  disabled?: boolean | undefined;
  /** Textos propios (clave `conditionBuilder`). */
  labels?: KapiLabelsOverride<KapiConditionBuilderLabels> | undefined;
  /** Clases por parte; se suman a las propias. */
  classNames?: KapiConditionBuilderClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Filtro avanzado por filas: cada condición es columna, comparación y valor, unida a la anterior con «y» u «o». Las
 * comparaciones y el control del valor salen del tipo de la columna. `applyConditions` aplica el resultado a las filas
 * y `completeConditions` da las que filtran, para contarlas en el botón que lo abre.
 */
export function KapiConditionBuilder({
  columns,
  value: valueProp,
  defaultValue = NO_CONDITIONS,
  onChange,
  max,
  summary = true,
  disabled = false,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiConditionBuilderProps) {
  const tx = useLabels("conditionBuilder", DEFAULT_CONDITION_BUILDER_LABELS, labels);
  const locale = useKapiFormatLocale();
  const [conditions, setConditions] = useControllableState<readonly KapiCondition[], KapiCondition[]>(
    valueProp,
    defaultValue,
    onChange
  );

  const write = (value: string | number | undefined, column: KapiConditionColumn) => {
    if (typeof value === "number") return formatDataValue(value, locale);
    const date = column.type === "date" ? fromIsoDay(value) : null;
    return date
      ? new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(date)
      : tx.quote(String(value ?? "").trim());
  };
  const read = (c: KapiCondition): string => {
    const column = columns.find((x) => x.key === c.column)!;
    const name = `${column.label} ${tx.operatorName(c.op, column.type)}`;
    const kind = valueKindOf(column.type, c.op);
    if (kind === "none") return name;
    if (kind === "options") {
      const chosen = c.values ?? [];
      const names = chosen.map((v) => column.options?.find((o) => o.value === v)?.label ?? v);
      return `${name} ${chosen.length > NAMED_MAX ? tx.selectedCount(chosen.length) : names.join(", ")}`;
    }
    if (c.op !== "between") return `${name} ${write(c.value, column)}`;
    const ends = [
      c.value !== undefined && `${tx.from.toLowerCase()} ${write(c.value, column)}`,
      c.to !== undefined && `${tx.to.toLowerCase()} ${write(c.to, column)}`
    ].filter(Boolean);
    return `${column.label} ${ends.join(" ")}`;
  };
  const groups = groupConditions(completeConditions(conditions, columns));
  const reading = groups
    .map((g) => {
      const text = g.map(read).join(` ${tx.or} `);
      return g.length > 1 && groups.length > 1 ? `(${text})` : text;
    })
    .join(` ${tx.and} `);

  return (
    <div {...rest} ref={ref} {...slot(CONDITION_BUILDER_SLOTS, "root", classNames, className)}>
      <KapiRepeater<KapiCondition>
        aria-label={tx.title}
        value={conditions}
        onChange={(next) => setConditions(keepGroups(conditions, next))}
        getRowId={(c) => c.id}
        createRow={() => newCondition(columns[0]!, conditions)}
        max={columns.length === 0 ? conditions.length : max}
        disabled={disabled}
        addLabel={tx.add}
        labels={{ row: tx.row, removeRow: tx.remove, added: tx.added, removed: tx.removed }}
        renderRow={(c, { index, update }) => {
          const column = columns.find((x) => x.key === c.column);
          return (
            <div {...slot(CONDITION_BUILDER_SLOTS, "row", classNames)}>
              <div {...slot(CONDITION_BUILDER_SLOTS, "join", classNames)}>
                {index === 0 ? (
                  <span className="kapi-conditions__first">{tx.first}</span>
                ) : (
                  <KapiSelect
                    aria-label={tx.join}
                    searchable={false}
                    disabled={disabled}
                    options={[
                      { value: "and", label: tx.and },
                      { value: "or", label: tx.or }
                    ]}
                    value={c.join}
                    onChange={(join) => join && update({ join })}
                  />
                )}
              </div>
              <div {...slot(CONDITION_BUILDER_SLOTS, "column", classNames)}>
                <KapiSelect
                  aria-label={tx.column}
                  disabled={disabled}
                  options={columns.map((x) => ({ value: x.key, label: x.label }))}
                  // La columna ya no existe: queda sin elegir, y la condición no filtra.
                  value={column ? c.column : null}
                  onChange={(key) => {
                    const next = columns.find((x) => x.key === key);
                    if (!next || next.key === c.column) return;
                    const { op } = newCondition(next, []);
                    update({ column: next.key, op, value: undefined, to: undefined, values: undefined });
                  }}
                />
              </div>
              {column && (
                <div {...slot(CONDITION_BUILDER_SLOTS, "operator", classNames)}>
                  <KapiSelect
                    aria-label={tx.operator}
                    searchable={false}
                    disabled={disabled}
                    options={OPERATORS[column.type].map((op) => ({
                      value: op,
                      label: tx.operatorName(op, column.type)
                    }))}
                    value={OPERATORS[column.type].includes(c.op) ? c.op : null}
                    // El valor escrito se conserva: ir a «está vacío» y volver no lo pierde.
                    onChange={(op) => op && update(op === "between" ? { op } : { op, to: undefined })}
                  />
                </div>
              )}
              {column && valueKindOf(column.type, c.op) !== "none" && (
                <div {...slot(CONDITION_BUILDER_SLOTS, "value", classNames)}>
                  <ConditionValue
                    condition={c}
                    column={column}
                    disabled={disabled}
                    onChange={update}
                    tx={tx}
                  />
                </div>
              )}
            </div>
          );
        }}
      />
      {summary && conditions.length > 0 && (reading !== "" || conditions.length > 1) && (
        <p {...slot(CONDITION_BUILDER_SLOTS, "summary", classNames)}>
          {reading === "" ? tx.hint : tx.summary(reading)}
        </p>
      )}
    </div>
  );
}

const ConditionValue = ({
  condition: c,
  column,
  disabled,
  onChange,
  tx
}: {
  condition: KapiCondition;
  column: KapiConditionColumn;
  disabled: boolean;
  onChange: (change: Partial<KapiCondition>) => void;
  tx: KapiConditionBuilderLabels;
}): ReactNode => {
  if (column.type === "options")
    return (
      <KapiSelect
        multiple
        searchable
        aria-label={tx.value}
        placeholder={tx.optionsPlaceholder}
        disabled={disabled}
        options={(column.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
        value={[...(c.values ?? [])]}
        onChange={(values) => onChange({ values })}
      />
    );
  if (column.type === "text")
    return (
      <KapiInput
        aria-label={tx.value}
        placeholder={tx.textPlaceholder}
        disabled={disabled}
        value={c.value === undefined ? "" : String(c.value)}
        onChange={(e) => onChange({ value: e.target.value === "" ? undefined : e.target.value })}
      />
    );
  const end = (key: "value" | "to", name: string) => {
    const current = c[key];
    return column.type === "date" ? (
      <KapiDatePicker
        aria-label={name}
        disabled={disabled}
        value={fromIsoDay(current)}
        onChange={(date) => onChange({ [key]: toIsoDay(date) ?? undefined })}
      />
    ) : (
      <KapiNumberInput
        aria-label={name}
        placeholder={name === tx.value ? tx.numberPlaceholder : name}
        decimals="auto"
        allowNegative
        disabled={disabled}
        value={typeof current === "number" ? current : null}
        onChange={(n) => onChange({ [key]: n ?? undefined })}
      />
    );
  };
  if (c.op !== "between") return end("value", tx.value);
  return (
    <div
      className={joinClasses(
        "kapi-conditions__range",
        column.type === "number" && "kapi-conditions__range--number"
      )}
    >
      {end("value", tx.from)}
      {end("to", tx.to)}
    </div>
  );
};
