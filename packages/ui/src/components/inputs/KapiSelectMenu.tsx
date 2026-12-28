import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
  type Ref
} from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import {
  flattenMenuRows,
  type IndexedOption,
  type IndexedRow,
  type KapiSelectMenuRow,
  type KapiSelectOption,
  type KapiSelectPrimitive,
  selectValueKey
} from "./selectLogic";
import { useVirtualList } from "../../hooks/useVirtualList";
import type { KapiSelectClassNames, KapiSelectRenderContext } from "./KapiSelect";
import { slot } from "../slotsLogic";
import { SELECT_SLOTS } from "./selectSlots";

/** Alto estimado de una fila del menú virtual (opción de una línea), en px; después se mide. */
const VIRTUAL_ROW_ESTIMATE = 38;
/** Alto visible de la lista (`max-height` de `.kapisel__list`) mientras no se pudo medir. */
const VIRTUAL_VIEW_HEIGHT = 264;
/** Filas extra de cada lado en el menú virtual. */
const VIRTUAL_OVERSCAN = 4;

export type KapiSelectMenuProps<T> = {
  /** `classNames` del select: acá cuentan las partes del menú. */
  classNames?: KapiSelectClassNames | undefined;
  /** `.kapi` donde se portalea (escapa tablas y overflow). */
  root: Element;
  ref: Ref<HTMLDivElement>;
  /** Lado donde quedó el menú, para el radio y la sombra. */
  side: "top" | "bottom";
  /** Dentro de un `KapiInputGroup`: el menú abraza al grupo entero. */
  hug: boolean;
  style: CSSProperties;
  listboxId: string;
  optionId: (index: number) => string;
  multiple: boolean;
  "aria-label": string | undefined;
  /** Opciones y grupos ya indexados en el orden de navegación. */
  rows: IndexedRow<T, KapiSelectPrimitive>[];
  /** Fila "Crear …", siempre última (`createIndex`). */
  createRow: KapiSelectOption<T, KapiSelectPrimitive> | null;
  createIndex: number;
  /** Con carga en curso la lista se oculta y solo queda el mensaje. */
  loading: boolean;
  /** Sin filas que mostrar (la lista queda `hidden`). */
  empty: boolean;
  message: ReactNode;
  active: number;
  values: readonly KapiSelectPrimitive[];
  renderOption:
    | ((opt: KapiSelectOption<T, KapiSelectPrimitive>, context: KapiSelectRenderContext) => ReactNode)
    | undefined;
  /** Texto buscado, para el contexto de `renderOption`. */
  query: string;
  /** Sólo dibuja las filas a la vista (ver `KapiSelect` `virtual`). */
  virtual: boolean;
  onHover: (index: number) => void;
  onChoose: (option: KapiSelectOption<T, KapiSelectPrimitive>, shift: boolean) => void;
};

type SelectOptionRowProps<T> = {
  /** Clases del consumidor para la opción y su marca (primitivas, para no romper el `memo`). */
  optionClass: string | undefined;
  checkClass: string | undefined;
  option: KapiSelectOption<T, KapiSelectPrimitive>;
  /** Índice en la lista navegable (el de `aria-activedescendant`). */
  index: number;
  id: string;
  selected: boolean;
  active: boolean;
  /** Fila "Crear …": no pasa por `renderOption`. */
  create: boolean;
  /** Fila del menú virtual (`data-vindex`); sólo con ella van `aria-setsize`/`aria-posinset`. */
  vindex: number | undefined;
  /** Total de opciones navegables, para `aria-setsize` (sólo en el menú virtual). */
  setSize: number | undefined;
  renderOption:
    | ((opt: KapiSelectOption<T, KapiSelectPrimitive>, context: KapiSelectRenderContext) => ReactNode)
    | undefined;
  query: string;
  onHover: (index: number) => void;
  onChoose: (option: KapiSelectOption<T, KapiSelectPrimitive>, shift: boolean) => void;
};

const SelectOptionRowInner = <T,>({
  optionClass,
  checkClass,
  option,
  index,
  id,
  selected,
  active,
  create,
  vindex,
  setSize,
  renderOption,
  query,
  onHover,
  onChoose
}: SelectOptionRowProps<T>) => (
  <li
    id={id}
    role="option"
    aria-selected={selected}
    aria-disabled={option.disabled || undefined}
    data-kapisel-index={index}
    data-vindex={vindex}
    aria-setsize={vindex === undefined ? undefined : setSize}
    aria-posinset={vindex === undefined ? undefined : index + 1}
    {...slot(
      SELECT_SLOTS,
      "option",
      { option: optionClass },
      active && "kapisel__opt--active",
      selected && "kapisel__opt--selected",
      create && "kapisel__opt--create",
      option.disabled && "kapisel__opt--disabled"
    )}
    onMouseMove={() => {
      if (!option.disabled && !active) onHover(index);
    }}
    onClick={(event) => onChoose(option, event.shiftKey)}
  >
    <span className="kapisel__opt-body">
      {renderOption && !create
        ? renderOption(option, { selected, active, disabled: option.disabled === true, query })
        : option.label}
    </span>
    {selected && (
      <Check
        {...slot(SELECT_SLOTS, "check", { check: checkClass })}
        size={15}
        strokeWidth={2.4}
        aria-hidden="true"
      />
    )}
  </li>
);

/**
 * Una opción del menú. Memoizada: mover la activa (flecha, puntero) o elegir vuelve a dibujar sólo las
 * filas cuyo estado cambió, no la lista entera. Por eso sus props son valores (no la lista de elegidas
 * ni el índice activo) y los handlers llegan estables desde el menú.
 */
const SelectOptionRow = memo(SelectOptionRowInner) as typeof SelectOptionRowInner;

/** Listbox portaleado de `KapiSelect`: grupos, fila de crear y mensaje de estado. Solo dibuja. */
export const KapiSelectMenu = <T,>({
  classNames,
  root,
  ref,
  side,
  hug,
  style,
  listboxId,
  optionId,
  multiple,
  "aria-label": ariaLabel,
  rows,
  createRow,
  createIndex,
  loading,
  empty,
  message,
  active,
  values,
  renderOption,
  query,
  virtual,
  onHover,
  onChoose
}: KapiSelectMenuProps<T>) => {
  const listRef = useRef<HTMLUListElement>(null);
  const flatRows = useMemo(
    () => (virtual ? flattenMenuRows(rows, createRow, createIndex) : null),
    [virtual, rows, createRow, createIndex]
  );
  const rowKeys = useMemo(() => flatRows?.rows.map((r) => r.key), [flatRows]);
  const list = useVirtualList({
    enabled: virtual && !loading,
    count: flatRows?.rows.length ?? 0,
    scrollRef: listRef,
    estimate: VIRTUAL_ROW_ESTIMATE,
    measure: true,
    keys: rowKeys,
    overscan: VIRTUAL_OVERSCAN,
    fallbackViewHeight: VIRTUAL_VIEW_HEIGHT
  });
  /* La opción activa tiene que estar en el DOM (`aria-activedescendant` la nombra) y a la vista. */
  const { scrollToIndex } = list;
  const activeRow = active >= 0 ? flatRows?.rowOf[active] : undefined;
  useLayoutEffect(() => {
    if (activeRow !== undefined) scrollToIndex(activeRow);
  }, [activeRow, scrollToIndex]);

  // Elegidas como conjunto, armado una vez por valor: un `includes` por opción era opciones × elegidas.
  const selectedValues = useMemo(() => new Set(values), [values]);
  // `onHover` / `onChoose` cambian en cada render del select: las filas reciben envoltorios estables
  // (leen el último al momento del evento), así el `memo` de cada fila no se rompe.
  const handlers = useRef({ onHover, onChoose });
  useLayoutEffect(() => {
    handlers.current = { onHover, onChoose };
  });
  const hover = useCallback((index: number) => handlers.current.onHover(index), []);
  const choose = useCallback(
    (option: KapiSelectOption<T, KapiSelectPrimitive>, shift: boolean) =>
      handlers.current.onChoose(option, shift),
    []
  );

  /** Total de opciones navegables (con "Crear …"): `aria-setsize` del menú virtual. */
  const setSize = createIndex + 1;
  const renderItem = ({ option, index }: IndexedOption<T, KapiSelectPrimitive>, vindex?: number) => {
    const create = option === createRow;
    // `query` sólo importa a `renderOption`: sin él no se pasa, y tipear no redibuja las filas que quedan.
    const custom = renderOption && !create ? renderOption : undefined;
    return (
      <SelectOptionRow<T>
        key={`${selectValueKey(option.value)}-${index}`}
        optionClass={classNames?.option}
        checkClass={classNames?.check}
        option={option}
        index={index}
        id={optionId(index)}
        selected={selectedValues.has(option.value)}
        active={index === active}
        create={create}
        vindex={vindex}
        setSize={vindex === undefined ? undefined : setSize}
        renderOption={custom}
        query={custom ? query : ""}
        onHover={hover}
        onChoose={choose}
      />
    );
  };

  /** Ventana del menú virtual: las filas `[start, end)` reagrupadas en su `group`, entre dos rellenos. */
  const renderWindow = (
    flat: KapiSelectMenuRow<T, KapiSelectPrimitive>[],
    start: number,
    end: number,
    padTop: number,
    padBottom: number
  ) => {
    const out: ReactNode[] = [];
    if (padTop > 0) out.push(<li key="pad-top" role="presentation" aria-hidden style={{ height: padTop }} />);
    let i = start;
    while (i < end) {
      const row = flat[i]!;
      if (row.group === null) {
        if (row.kind === "option") out.push(renderItem(row.item, i));
        i += 1;
        continue;
      }
      const group = row.group;
      let header: ReactNode = null;
      const items: ReactNode[] = [];
      while (i < end && flat[i]!.group?.key === group.key) {
        const r = flat[i]!;
        if (r.kind === "header")
          header = (
            <div key="h" {...slot(SELECT_SLOTS, "groupLabel", classNames)} aria-hidden="true" data-vindex={i}>
              {group.label}
            </div>
          );
        else items.push(renderItem(r.item, i));
        i += 1;
      }
      out.push(
        <li key={group.key} role="presentation" {...slot(SELECT_SLOTS, "group", classNames)}>
          {header}
          {items.length > 0 && (
            <ul role="group" aria-label={group.label} className="kapisel__group-list">
              {items}
            </ul>
          )}
        </li>
      );
    }
    if (padBottom > 0)
      out.push(<li key="pad-bottom" role="presentation" aria-hidden style={{ height: padBottom }} />);
    return out;
  };

  return createPortal(
    // mousedown prevenido: elegir una opción nunca le saca el foco al control antes del click.
    <div
      ref={ref}
      {...slot(SELECT_SLOTS, "menu", classNames, `kapisel__menu--${side}`, hug && "kapisel__menu--hug")}
      style={style}
      onMouseDown={(event) => event.preventDefault()}
    >
      <ul
        id={listboxId}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        aria-label={ariaLabel}
        {...slot(SELECT_SLOTS, "list", classNames, virtual && "kapisel__list--virtual")}
        hidden={empty || loading}
        ref={listRef}
        onScroll={virtual ? list.onScroll : undefined}
      >
        {!loading &&
          flatRows &&
          renderWindow(flatRows.rows, list.start, list.end, list.padTop, list.padBottom)}
        {!loading &&
          !flatRows &&
          rows.map((row) =>
            row.kind === "option" ? (
              renderItem(row.item)
            ) : (
              <li key={row.key} role="presentation" {...slot(SELECT_SLOTS, "group", classNames)}>
                <div {...slot(SELECT_SLOTS, "groupLabel", classNames)} aria-hidden="true">
                  {row.label}
                </div>
                <ul role="group" aria-label={row.label} className="kapisel__group-list">
                  {row.items.map((item) => renderItem(item))}
                </ul>
              </li>
            )
          )}
        {!flatRows && createRow && renderItem({ option: createRow, index: createIndex })}
      </ul>
      {/* Montado siempre: un lector de pantalla anuncia el cambio de texto, no una región que aparece llena. */}
      <div {...slot(SELECT_SLOTS, "status", classNames)} role="status" aria-live="polite">
        {message}
      </div>
    </div>,
    root
  );
};
