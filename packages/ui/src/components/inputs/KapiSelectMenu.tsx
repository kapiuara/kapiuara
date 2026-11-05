import { useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import {
  flattenMenuRows,
  type IndexedOption,
  type IndexedRow,
  type KapiSelectMenuRow,
  type KapiSelectOption
} from "./selectLogic";
import { useVirtualList } from "../../hooks/useVirtualList";
import type { KapiSelectRenderContext } from "./KapiSelect";

/** Alto estimado de una fila del menú virtual (opción de una línea), en px; después se mide. */
const VIRTUAL_ROW_ESTIMATE = 38;
/** Alto visible de la lista (`max-height` de `.kapisel__list`) mientras no se pudo medir. */
const VIRTUAL_VIEW_HEIGHT = 264;
/** Filas extra de cada lado en el menú virtual. */
const VIRTUAL_OVERSCAN = 4;

export type KapiSelectMenuProps<T> = {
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
  rows: IndexedRow<T>[];
  /** Fila "Crear …", siempre última (`createIndex`). */
  createRow: KapiSelectOption<T> | null;
  createIndex: number;
  /** Con carga en curso la lista se oculta y solo queda el mensaje. */
  loading: boolean;
  /** Sin filas que mostrar (la lista queda `hidden`). */
  empty: boolean;
  message: ReactNode;
  active: number;
  values: readonly string[];
  renderOption: ((opt: KapiSelectOption<T>, context: KapiSelectRenderContext) => ReactNode) | undefined;
  /** Texto buscado, para el contexto de `renderOption`. */
  query: string;
  /** Sólo dibuja las filas a la vista (ver `KapiSelect` `virtual`). */
  virtual: boolean;
  onHover: (index: number) => void;
  onChoose: (option: KapiSelectOption<T>, shift: boolean) => void;
};

/** Listbox portaleado de `KapiSelect`: grupos, fila de crear y mensaje de estado. Solo dibuja. */
export const KapiSelectMenu = <T,>({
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

  /** Total de opciones navegables (con "Crear …"): `aria-setsize` del menú virtual. */
  const setSize = createIndex + 1;
  const renderItem = ({ option, index }: IndexedOption<T>, vindex?: number) => {
    const isSelected = values.includes(option.value);
    const isActive = index === active;
    return (
      <li
        key={`${option.value}-${index}`}
        id={optionId(index)}
        role="option"
        aria-selected={isSelected}
        aria-disabled={option.disabled || undefined}
        data-kapisel-index={index}
        data-vindex={vindex}
        aria-setsize={vindex === undefined ? undefined : setSize}
        aria-posinset={vindex === undefined ? undefined : index + 1}
        className={[
          "kapisel__opt",
          isActive && "kapisel__opt--active",
          isSelected && "kapisel__opt--selected",
          option === createRow && "kapisel__opt--create",
          option.disabled && "kapisel__opt--disabled"
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseMove={() => {
          if (!option.disabled && !isActive) onHover(index);
        }}
        onClick={(event) => onChoose(option, event.shiftKey)}
      >
        <span className="kapisel__opt-body">
          {renderOption && option !== createRow
            ? renderOption(option, {
                selected: isSelected,
                active: isActive,
                disabled: option.disabled === true,
                query
              })
            : option.label}
        </span>
        {isSelected && <Check className="kapisel__check" size={15} strokeWidth={2.4} aria-hidden="true" />}
      </li>
    );
  };

  /** Ventana del menú virtual: las filas `[start, end)` reagrupadas en su `group`, entre dos rellenos. */
  const renderWindow = (
    flat: KapiSelectMenuRow<T>[],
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
            <div key="h" className="kapisel__group-label" aria-hidden="true" data-vindex={i}>
              {group.label}
            </div>
          );
        else items.push(renderItem(r.item, i));
        i += 1;
      }
      out.push(
        <li key={group.key} role="presentation" className="kapisel__group">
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
      className={`kapisel__menu kapisel__menu--${side}${hug ? " kapisel__menu--hug" : ""}`}
      style={style}
      onMouseDown={(event) => event.preventDefault()}
    >
      <ul
        id={listboxId}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        aria-label={ariaLabel}
        className={virtual ? "kapisel__list kapisel__list--virtual" : "kapisel__list"}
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
              <li key={row.key} role="presentation" className="kapisel__group">
                <div className="kapisel__group-label" aria-hidden="true">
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
      {message != null && message !== false && message !== "" && (
        <div className="kapisel__status" role="status" aria-live="polite">
          {message}
        </div>
      )}
    </div>,
    root
  );
};
