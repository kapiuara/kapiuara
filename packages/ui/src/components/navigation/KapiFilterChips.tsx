import { useRef, type HTMLAttributes, type KeyboardEvent, type Ref } from "react";
import {
  activeChipIndex,
  chipAriaLabel,
  filterChipClasses,
  nextChipIndex,
  type KapiFilterChipItem
} from "./filterChipsLogic";
import "./KapiFilterChips.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiFilterChipsLabels = {
  /** Nombre accesible del grupo. */
  group: string;
};

export const DEFAULT_FILTER_CHIPS_LABELS: KapiFilterChipsLabels = { group: "Filtros" };

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van al `role="group"`; `aria-label` gana sobre `labels.group`.
 * `Id` se infiere de `items` (o del `onChange`).
 */
export type KapiFilterChipsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role" | "defaultValue"
> & {
  /** Ref al `<div>` raíz de los chips. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Chips, en orden; cada uno con `id`, texto y contador opcional. */
  items: KapiFilterChipItem<Id>[];
  /** Id del chip activo. */
  value: Id;
  /** Se llama con el `id` del chip elegido. */
  onChange: (id: Id) => void;
  /** Tamaño de los chips. */
  size?: "sm" | "md";
  /** Textos fijos (clave `filterChips`). */
  labels?: KapiLabelsOverride<KapiFilterChipsLabels> | undefined;
};

/**
 * Fila de chips-filtro con contador opcional. Cada chip es un toggle (`aria-pressed`);
 * flechas Izq/Der (y Home/End) mueven el foco con roving tabindex.
 */
export function KapiFilterChips<Id extends string = string>({
  items,
  value,
  onChange,
  size = "md",
  labels,
  className,
  "aria-label": ariaLabelAttr,
  ...rest
}: KapiFilterChipsProps<Id>) {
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
      className={joinClasses("kapi-filterchips", className)}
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
            <span className="kapi-filterpill__count" aria-hidden>
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
