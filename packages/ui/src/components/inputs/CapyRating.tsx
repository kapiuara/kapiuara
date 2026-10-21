import { useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref } from "react";
import { Star } from "lucide-react";
import "./inputsExtra.css";
import { normalizeRating, ratingFromKey, ratingFromPointer, starFills } from "./ratingLogic";
import { useLabels } from "../locale/CapyLocaleProvider";
import { useCapyField } from "./CapyField";
import { fieldControlProps } from "./fieldLogic";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyRatingSize = "sm" | "md" | "lg";

export type CapyRatingLabels = {
  /** Accessible name when there is no `aria-label`. */
  rating: string;
  /** Joins value and max: "3 de 5". */
  of: string;
};

export const DEFAULT_RATING_LABELS: CapyRatingLabels = { rating: "Calificación", of: "de" };

/** Native attributes (`id`, `style`, `data-*`…) go to the root (slider or image). */
export type CapyRatingProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "aria-label"> & {
  /** Current rating, 0..max (halves allowed with `allowHalf`). */
  value: number;
  /** Omit to render a read-only (non-interactive) rating. */
  onChange?: (value: number) => void;
  /** Cantidad de estrellas (el valor máximo). */
  max?: number;
  /** Tamaño de las estrellas. */
  size?: CapyRatingSize;
  /** Deshabilita la interacción (se ve atenuado). */
  disabled?: boolean;
  /** Allow half stars. */
  allowHalf?: boolean;
  /** Accessible name; wins over `labels.rating` ("Calificación"). */
  "aria-label"?: string;
  /** Fixed copy (key `rating`). */
  labels?: CapyLabelsOverride<CapyRatingLabels> | undefined;
  /** Clase de la raíz. */
  className?: string;
  /** Name for native forms: renders an `<input type="hidden">` with the value (disabled with the rating). */
  name?: string;
  /** Marks the rating invalid (`aria-invalid`). Without it, taken from the wrapping `CapyField` (`status="err"`). */
  invalid?: boolean;
  /** Marks the rating required (`aria-required`). Without it, taken from the wrapping `CapyField`. */
  required?: boolean;
  /** Ref to the root (the focusable slider when interactive). */
  ref?: Ref<HTMLDivElement>;
};

const ICON_PX: Record<CapyRatingSize, number> = { sm: 16, md: 22, lg: 30 };

/** Wrapper classes. Pure and exported. */
export const ratingClasses = ({
  size = "md",
  interactive = false,
  disabled = false,
  className = ""
}: {
  size?: CapyRatingSize | undefined;
  interactive?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "capy-rating",
    size !== "md" && `capy-rating--${size}`,
    interactive && "capy-rating--interactive",
    disabled && "capy-rating--disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Star rating of Suave. With `onChange` it is a keyboard-operable slider
 * (arrows, Home, End; click or hover-preview with the mouse; clicking the current
 * value clears it). Without `onChange` it is a read-only image.
 * Inside a `CapyField` the interactive slider takes the field id, name (`aria-labelledby`), help,
 * `aria-invalid` and `aria-required`.
 */
export const CapyRating = ({
  value,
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
}: CapyRatingProps) => {
  const tx = useLabels("rating", DEFAULT_RATING_LABELS, labels);
  const field = useCapyField();
  const [hover, setHover] = useState<number | null>(null);
  const interactive = onChange !== undefined && !disabled;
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
    const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 1;
    return ratingFromPointer(index, ratio, allowHalf);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = ratingFromKey(e.key, current, max, allowHalf);
    if (next === null) return;
    e.preventDefault();
    if (next !== current) onChange?.(next);
  };

  const stars = fills.map((fill, i) => (
    <span
      key={i}
      className="capy-rating__star"
      data-fill={fill}
      onMouseMove={interactive ? (e) => setHover(pointerValue(e, i)) : undefined}
      onClick={
        interactive
          ? (e) => {
              const next = pointerValue(e, i);
              onChange(next === current ? 0 : next);
            }
          : undefined
      }
    >
      <Star size={px} strokeWidth={2} className="capy-rating__base" aria-hidden="true" />
      {fill !== "empty" && (
        <span className="capy-rating__fill" style={{ width: fill === "half" ? "50%" : "100%" }}>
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
