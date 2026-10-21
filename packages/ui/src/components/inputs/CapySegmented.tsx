import type { FocusEvent, HTMLAttributes, KeyboardEvent, ReactNode, Ref } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { CapyTooltip } from "../overlays/CapyTooltip";
import { nextRadioIndex } from "./segmentedLogic";
import { joinClasses } from "../rootProps";
import { useCapyField } from "./CapyField";
import { assignRef, fieldControlProps } from "./fieldLogic";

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
  /** Opciones, en orden; cada una con `id`, `label` y opcionalmente `icon`. */
  items: CapySegmentedItem<Id>[];
  /** `id` de la opción seleccionada (controlado). */
  value: Id;
  /** Se llama con el `id` de la opción elegida. */
  onChange: (id: Id) => void;
  /** `text` sólo label · `icon` sólo ícono (label en tooltip) · `both` ambos. */
  variant?: CapySegmentedVariant | undefined;
  /** Name for native forms: renders an `<input type="hidden">` with the selected `id`. */
  name?: string | undefined;
  /** Fires when focus leaves the group as a whole (moving between options does not count). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /** Marks the group invalid (`aria-invalid`). Without it, taken from the wrapping `CapyField` (`status="err"`). */
  invalid?: boolean | undefined;
  /** Marks the group required (`aria-required`). Without it, taken from the wrapping `CapyField`. */
  required?: boolean | undefined;
  /** Ref to the `radiogroup`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Segmentado: elección única (patrón WAI-ARIA radio group: `radiogroup`/`radio`, roving tabindex,
 * flechas con vuelta, Home/End; la flecha marca y enfoca). Un ítem activo con `color` usa ese color (vía `data-color`).
 * En variante `icon` cada tab muestra su label en un tooltip al hover.
 * Dentro de un `CapyField` toma id, nombre (`aria-labelledby`), ayuda, `aria-invalid` y `aria-required`.
 */
export const CapySegmented = <Id extends string | number = string>({
  items,
  value,
  onChange,
  variant = "text",
  "aria-label": ariaLabel,
  className,
  name,
  onBlur,
  invalid,
  required,
  id,
  "aria-describedby": describedBy,
  ref,
  ...rest
}: CapySegmentedProps<Id>) => {
  const a11y = fieldControlProps(useCapyField(), {
    id,
    describedBy,
    invalid,
    required,
    labelable: false,
    ariaLabel
  });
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

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur?.(e);
  };

  return (
    <div
      {...rest}
      {...a11y}
      ref={(node) => {
        containerRef.current = node;
        assignRef(ref, node);
      }}
      className={joinClasses("capy-seg", className)}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onBlur={handleBlur}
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
      {name && <input type="hidden" name={name} value={String(value)} />}
    </div>
  );
};
