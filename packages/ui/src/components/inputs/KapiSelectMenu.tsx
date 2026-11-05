import type { CSSProperties, ReactNode, Ref } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import type { IndexedOption, IndexedRow, KapiSelectOption } from "./selectLogic";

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
  message: string | null;
  active: number;
  values: readonly string[];
  renderOption: ((opt: KapiSelectOption<T>) => ReactNode) | undefined;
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
  onHover,
  onChoose
}: KapiSelectMenuProps<T>) => {
  const renderItem = ({ option, index }: IndexedOption<T>) => {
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
          {renderOption && option !== createRow ? renderOption(option) : option.label}
        </span>
        {isSelected && <Check className="kapisel__check" size={15} strokeWidth={2.4} aria-hidden="true" />}
      </li>
    );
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
        className="kapisel__list"
        hidden={empty || loading}
      >
        {!loading &&
          rows.map((row) =>
            row.kind === "option" ? (
              renderItem(row.item)
            ) : (
              <li key={row.key} role="presentation" className="kapisel__group">
                <div className="kapisel__group-label" aria-hidden="true">
                  {row.label}
                </div>
                <ul role="group" aria-label={row.label} className="kapisel__group-list">
                  {row.items.map(renderItem)}
                </ul>
              </li>
            )
          )}
        {createRow && renderItem({ option: createRow, index: createIndex })}
      </ul>
      {message && (
        <div className="kapisel__status" role="status" aria-live="polite">
          {message}
        </div>
      )}
    </div>,
    root
  );
};
