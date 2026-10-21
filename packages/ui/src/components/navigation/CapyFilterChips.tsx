import { useRef, type HTMLAttributes, type KeyboardEvent } from "react";
import {
  activeChipIndex,
  chipAriaLabel,
  filterChipClasses,
  nextChipIndex,
  type CapyFilterChipItem
} from "./filterChipsLogic";
import "./CapyFilterChips.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyFilterChipsLabels = {
  /** Nombre accesible del grupo. */
  group: string;
};

export const DEFAULT_FILTER_CHIPS_LABELS: CapyFilterChipsLabels = { group: "Filtros" };

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van al `role="group"`; `aria-label` gana sobre `labels.group`.
 * `Id` se infiere de `items` (o del `onChange`).
 */
export type CapyFilterChipsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role" | "defaultValue"
> & {
  /** Chips, en orden; cada uno con `id`, texto y contador opcional. */
  items: CapyFilterChipItem<Id>[];
  /** Id del chip activo. */
  value: Id;
  /** Se llama con el `id` del chip elegido. */
  onChange: (id: Id) => void;
  /** Tamaño de los chips. */
  size?: "sm" | "md";
  /** Textos fijos (clave `filterChips`). */
  labels?: CapyLabelsOverride<CapyFilterChipsLabels> | undefined;
};

/**
 * Fila de chips-filtro con contador opcional. Cada chip es un toggle (`aria-pressed`);
 * flechas Izq/Der (y Home/End) mueven el foco con roving tabindex.
 */
export function CapyFilterChips<Id extends string = string>({
  items,
  value,
  onChange,
  size = "md",
  labels,
  className,
  "aria-label": ariaLabelAttr,
  ...rest
}: CapyFilterChipsProps<Id>) {
  const tx = useLabels("filterChips", DEFAULT_FILTER_CHIPS_LABELS, labels);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabStop = activeChipIndex(items, value);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextChipIndex(index, items.length, e.key);
    if (next == null) return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  return (
    <div
      {...rest}
      role="group"
      aria-label={ariaLabelAttr ?? tx.group}
      className={joinClasses("capy-filterchips", className)}
    >
      {items.map((it, i) => (
        <button
          key={it.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          className={filterChipClasses(it, it.id === value, size)}
          aria-pressed={it.id === value}
          aria-label={chipAriaLabel(it)}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => onChange(it.id)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          <span>{it.label}</span>
          {it.count != null && (
            <span className="capy-filterchip__count" aria-hidden>
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
