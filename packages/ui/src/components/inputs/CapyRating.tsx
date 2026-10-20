import { useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent } from "react";
import { Star } from "lucide-react";
import "./inputsExtra.css";
import { normalizeRating, ratingFromKey, ratingFromPointer, starFills } from "./ratingLogic";
import { useLabels } from "../locale/CapyLocaleProvider";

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
  max?: number;
  size?: CapyRatingSize;
  disabled?: boolean;
  /** Allow half stars. */
  allowHalf?: boolean;
  /** Accessible name; wins over `labels.rating` ("Calificación"). */
  "aria-label"?: string;
  /** Fixed copy (key `rating`). */
  labels?: Partial<CapyRatingLabels>;
  className?: string;
};

const ICON_PX: Record<CapyRatingSize, number> = { sm: 16, md: 22, lg: 30 };

/** Wrapper classes. Pure and exported. */
export const ratingClasses = ({
  size = "md",
  interactive = false,
  disabled = false,
  className = ""
}: { size?: CapyRatingSize; interactive?: boolean; disabled?: boolean; className?: string } = {}): string =>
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
  ...rest
}: CapyRatingProps) => {
  const tx = useLabels("rating", DEFAULT_RATING_LABELS, labels);
  const ariaLabel = ariaLabelProp ?? tx.rating;
  const [hover, setHover] = useState<number | null>(null);
  const interactive = onChange !== undefined && !disabled;
  const current = normalizeRating(value, max, allowHalf);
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
      <div {...rest} className={cls} role="img" aria-label={`${ariaLabel}: ${current} ${tx.of} ${max}`}>
        {stars}
      </div>
    );
  }
  return (
    <div
      {...rest}
      className={cls}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={current}
      aria-valuetext={`${current} ${tx.of} ${max}`}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHover(null)}
    >
      {stars}
    </div>
  );
};
