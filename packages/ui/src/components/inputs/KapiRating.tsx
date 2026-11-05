import { useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref } from "react";
import { Star } from "lucide-react";
import "./inputsExtra.css";
import { normalizeRating, ratingFromKey, ratingFromPointer, starFills } from "./ratingLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { useControllableState } from "../../hooks/useControllableState";
import { useKapiField } from "./KapiField";
import { fieldControlProps } from "./fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { directionOf, logicalKeyOf } from "../../hooks/directionLogic";

export type KapiRatingSize = "sm" | "md" | "lg";

export type KapiRatingLabels = {
  /** Accessible name when there is no `aria-label`. */
  rating: string;
  /** Joins value and max: "3 de 5". */
  of: string;
};

export const DEFAULT_RATING_LABELS: KapiRatingLabels = { rating: "Calificación", of: "de" };

/** Native attributes (`id`, `style`, `data-*`…) go to the root (slider or image). */
export type KapiRatingProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "aria-label" | "defaultValue"
> & {
  /** Current rating, 0..max (halves allowed with `allowHalf`). With it the rating is controlled. */
  value?: number | undefined;
  /**
   * Valor inicial sin controlar (sin `value`): el componente guarda los cambios. Con él la
   * calificación es interactiva aunque no haya `onChange` (útil con `name` en un form nativo).
   */
  defaultValue?: number | undefined;
  /** Omit (together with `defaultValue`) to render a read-only (non-interactive) rating. */
  onChange?: ((value: number) => void) | undefined;
  /** Cantidad de estrellas (el valor máximo). */
  max?: number;
  /** Tamaño de las estrellas. */
  size?: KapiRatingSize;
  /** Deshabilita la interacción (se ve atenuado). */
  disabled?: boolean;
  /** Allow half stars. */
  allowHalf?: boolean;
  /** Accessible name; wins over `labels.rating` ("Calificación"). */
  "aria-label"?: string;
  /** Fixed copy (key `rating`). */
  labels?: KapiLabelsOverride<KapiRatingLabels> | undefined;
  /** Clase de la raíz. */
  className?: string;
  /** Name for native forms: renders an `<input type="hidden">` with the value (disabled with the rating). */
  name?: string;
  /** Marks the rating invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean;
  /** Marks the rating required (`aria-required`). Without it, taken from the wrapping `KapiField`. */
  required?: boolean;
  /** Ref to the root (the focusable slider when interactive). */
  ref?: Ref<HTMLDivElement>;
};

const ICON_PX: Record<KapiRatingSize, number> = { sm: 16, md: 22, lg: 30 };

/** Wrapper classes. Pure and exported. */
export const ratingClasses = ({
  size = "md",
  interactive = false,
  disabled = false,
  className = ""
}: {
  size?: KapiRatingSize | undefined;
  interactive?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-rating",
    size !== "md" && `kapi-rating--${size}`,
    interactive && "kapi-rating--interactive",
    disabled && "kapi-rating--disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Star rating. Controlled with `value` or uncontrolled with `defaultValue`. With `onChange` (or
 * uncontrolled with `defaultValue`) it is a keyboard-operable slider
 * (arrows, Home, End; click or hover-preview with the mouse; clicking the current
 * value clears it). Otherwise it is a read-only image.
 * Inside a `KapiField` the interactive slider takes the field id, name (`aria-labelledby`), help,
 * `aria-invalid` and `aria-required`.
 */
export const KapiRating = ({
  value: valueProp,
  defaultValue,
  onChange,
  max = 5,
  size = "md",
  disabled = false,
  allowHalf = false,
  className,
  labels,
  "aria-label": ariaLabelProp,
  name,
  invalid,
  required,
  id,
  "aria-describedby": describedBy,
  ref,
  ...rest
}: KapiRatingProps) => {
  const tx = useLabels("rating", DEFAULT_RATING_LABELS, labels);
  const field = useKapiField();
  const [hover, setHover] = useState<number | null>(null);
  const [value, setValue] = useControllableState(valueProp, defaultValue ?? 0, onChange);
  // Interactiva con `onChange`, o sin controlar con `defaultValue` (guarda el cambio ella misma).
  const interactive =
    (onChange !== undefined || (valueProp === undefined && defaultValue !== undefined)) && !disabled;
  const a11y = fieldControlProps(interactive ? field : null, {
    id,
    describedBy,
    invalid,
    required,
    labelable: false,
    ariaLabel: ariaLabelProp
  });
  // Named by the field label when there is one; otherwise by `aria-label` or the default copy.
  const ariaLabel = ariaLabelProp ?? tx.rating;
  const current = normalizeRating(value, max, allowHalf);
  const hidden = name ? <input type="hidden" name={name} value={current} disabled={disabled} /> : null;
  const shown = interactive && hover !== null ? hover : current;
  const fills = starFills(shown, max, allowHalf);
  const px = ICON_PX[size];

  const pointerValue = (e: MouseEvent<HTMLSpanElement>, index: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // La mitad "de inicio" de la estrella está a la izquierda en LTR y a la derecha en RTL.
    const fromStart = directionOf(e.currentTarget) === "rtl" ? rect.right - e.clientX : e.clientX - rect.left;
    const ratio = rect.width > 0 ? fromStart / rect.width : 1;
    return ratingFromPointer(index, ratio, allowHalf);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = ratingFromKey(logicalKeyOf(e), current, max, allowHalf);
    if (next === null) return;
    e.preventDefault();
    if (next !== current) setValue(next);
  };

  const stars = fills.map((fill, i) => (
    <span
      key={i}
      className="kapi-rating__star"
      data-fill={fill}
      onMouseMove={interactive ? (e) => setHover(pointerValue(e, i)) : undefined}
      onClick={
        interactive
          ? (e) => {
              const next = pointerValue(e, i);
              setValue(next === current ? 0 : next);
            }
          : undefined
      }
    >
      <Star size={px} strokeWidth={2} className="kapi-rating__base" aria-hidden="true" />
      {fill !== "empty" && (
        <span className="kapi-rating__fill" style={{ width: fill === "half" ? "50%" : "100%" }}>
          <Star size={px} strokeWidth={2} fill="currentColor" aria-hidden="true" />
        </span>
      )}
    </span>
  ));

  const cls = ratingClasses({ size, interactive, disabled, className });

  if (!interactive) {
    return (
      <div
        {...rest}
        ref={ref}
        id={id}
        aria-describedby={describedBy}
        className={cls}
        role="img"
        aria-label={`${ariaLabel}: ${current} ${tx.of} ${max}`}
      >
        {stars}
        {hidden}
      </div>
    );
  }
  return (
    <div
      {...rest}
      {...a11y}
      ref={ref}
      className={cls}
      role="slider"
      tabIndex={0}
      aria-label={a11y["aria-labelledby"] ? undefined : ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={current}
      aria-valuetext={`${current} ${tx.of} ${max}`}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHover(null)}
    >
      {stars}
      {hidden}
    </div>
  );
};
