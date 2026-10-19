import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { CapyTooltip } from "../overlays/CapyTooltip";
import { nextRadioIndex } from "./segmentedLogic";
import { joinClasses } from "../rootProps";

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

/** Atributos nativos (`id`, `style`, `data-*`…) van al `radiogroup`; el rol y el teclado son propios. */
export type CapySegmentedProps<Id extends string | number = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue" | "role" | "onKeyDown"
> & {
  items: CapySegmentedItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** `text` sólo label · `icon` sólo ícono (label en tooltip) · `both` ambos. */
  variant?: CapySegmentedVariant;
};

/**
 * Segmentado: elección única (patrón WAI-ARIA radio group: `radiogroup`/`radio`, roving tabindex,
 * flechas con vuelta, Home/End; la flecha marca y enfoca). Un ítem activo con `color` usa ese color (vía `data-color`).
 * En variante `icon` cada tab muestra su label en un tooltip al hover.
 */
export const CapySegmented = <Id extends string | number = string>({
  items,
  value,
  onChange,
  variant = "text",
  "aria-label": ariaLabel,
  className,
  ...rest
}: CapySegmentedProps<Id>) => {
  const activeItem = items.find((i) => i.id === value);
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: value,
    deps: [items, variant],
    findActive: (group) => group.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
  });
  const currentIndex = items.findIndex((i) => i.id === value);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = nextRadioIndex(items.length, currentIndex, e.key);
    const target = next === undefined ? undefined : items[next];
    if (next === undefined || !target) return;
    e.preventDefault();
    onChange(target.id);
    containerRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div
      {...rest}
      ref={containerRef}
      className={joinClasses("capy-seg", className)}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
    >
      <span
        ref={indicatorRef}
        className="capy-seg__indicator"
        data-color={activeItem?.color}
        aria-hidden="true"
      />
      {items.map((it, idx) => {
        const on = value === it.id;
        // Roving tabindex: el marcado (o el primero si no hay ninguno) es el único tabulable.
        const tabbable = on || (currentIndex === -1 && idx === 0);
        const btn = (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={tabbable ? 0 : -1}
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
