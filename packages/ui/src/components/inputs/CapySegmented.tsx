import type { ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { CapyTooltip } from "../overlays/CapyTooltip";

export type CapySegmentedVariant = "text" | "icon" | "both";
export type CapySegmentedColor = "success" | "warning" | "danger" | "info";

export type CapySegmentedItem<Id extends string | number = string> = {
  id: Id;
  label: string;
  /** Ícono (lucide-react). Se muestra en las variantes `icon` y `both`. */
  icon?: ReactNode;
  /** Contador en píldora a la derecha. */
  count?: number;
  /** Color del ítem cuando está activo (en vez del primario). */
  color?: CapySegmentedColor;
};

export type CapySegmentedProps<Id extends string | number = string> = {
  items: CapySegmentedItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** `text` sólo label · `icon` sólo ícono (label en tooltip) · `both` ambos. */
  variant?: CapySegmentedVariant;
  "aria-label"?: string;
};

/**
 * Segmentado / tabs. Un ítem activo con `color` usa ese color (vía `data-color`).
 * En variante `icon` cada tab muestra su label en un tooltip al hover.
 */
export const CapySegmented = <Id extends string | number = string>({
  items,
  value,
  onChange,
  variant = "text",
  "aria-label": ariaLabel
}: CapySegmentedProps<Id>) => {
  const activeItem = items.find((i) => i.id === value);
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: value,
    deps: [items, variant],
    findActive: (tablist) => tablist.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
  });

  return (
    <div ref={containerRef} className="capy-seg" role="tablist" aria-label={ariaLabel}>
      <span
        ref={indicatorRef}
        className="capy-seg__indicator"
        data-color={activeItem?.color}
        aria-hidden="true"
      />
      {items.map((it) => {
        const on = value === it.id;
        const btn = (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={variant === "icon" ? it.label : undefined}
            className={`capy-seg__btn${on ? " is-on" : ""}`}
            data-color={on && it.color ? it.color : undefined}
            onClick={() => onChange(it.id)}
          >
            {(variant === "icon" || variant === "both") && it.icon && (
              <span className="capy-seg__ico">{it.icon}</span>
            )}
            {variant !== "icon" && <span>{it.label}</span>}
            {it.count != null && <span className="capy-seg__n">{it.count}</span>}
          </button>
        );
        if (variant === "icon" && it.label)
          return (
            <CapyTooltip key={it.id} label={it.label} prefer="top">
              {btn}
            </CapyTooltip>
          );
        return btn;
      })}
    </div>
  );
};

export default CapySegmented;
