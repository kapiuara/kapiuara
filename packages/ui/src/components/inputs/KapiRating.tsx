import {
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { Star } from "lucide-react";
import "./inputsExtra.css";
import { normalizeRating, ratingFromKey, ratingFromPointer, starFills } from "./ratingLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useFormReset } from "../../hooks/useFormReset";
import { useOwnField } from "./ownField";
import { fieldControlProps, resolveReadOnly } from "./fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { directionOf, logicalKeyOf } from "../../hooks/directionLogic";
import { slot } from "../slotsLogic";
import { RATING_SLOTS } from "./ratingSlots";
import type { KapiClassNames } from "../slotCatalog";
import type { KapiSize } from "../scaleLogic";

/** Un paso de la escala compartida (estrellas de 12 · 16 · 22 · 30 · 40 px). */
export type KapiRatingSize = KapiSize;

export type KapiRatingLabels = {
  /** Accessible name when there is no `aria-label`. */
  rating: string;
  /** Joins value and max: "3 de 5". */
  of: string;
};

export const DEFAULT_RATING_LABELS: KapiRatingLabels = { rating: "Calificación", of: "de" };

/** Partes de `KapiRating` que acepta `classNames`. */
export type KapiRatingClassNames = KapiClassNames<"rating">;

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
  max?: number | undefined;
  /** Tamaño de las estrellas: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiRatingSize | undefined;
  /** Deshabilita la interacción (se ve atenuado). */
  disabled?: boolean | undefined;
  /** Allow half stars. */
  allowHalf?: boolean | undefined;
  /** Accessible name; wins over `labels.rating` ("Calificación"). */
  "aria-label"?: string | undefined;
  /** Fixed copy (key `rating`). */
  labels?: KapiLabelsOverride<KapiRatingLabels> | undefined;
  /** Clase de la raíz. */
  className?: string | undefined;
  /** Name for native forms: renders an `<input type="hidden">` with the value (disabled with the rating). */
  name?: string | undefined;
  /** Marks the rating invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Marks the rating required (`aria-required`). Without it, taken from the wrapping `KapiField`. */
  required?: boolean | undefined;
  /** Etiqueta del campo: con `label` o `help` la calificación se envuelve en un `KapiField`, como `KapiInput`. */
  label?: ReactNode | undefined;
  /** Ayuda / mensaje de error bajo la calificación (la envuelve en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va a la raíz. */
  fieldClassName?: string | undefined;
  /** Clases por parte: `classNames={{ star: "mi-estrella" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiRatingClassNames | undefined;
  /**
   * Solo lectura: la calificación interactiva se enfoca y anuncia su valor, pero no cambia
   * (`aria-readonly`). Sin la prop, la toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Ref to the root (the focusable slider when interactive). */
  ref?: Ref<HTMLDivElement> | undefined;
};

const ICON_PX: Record<KapiRatingSize, number> = { xs: 12, sm: 16, md: 22, lg: 30, xl: 40 };

/** Wrapper classes. Pure and exported. */
export const ratingClasses = ({
  size = "md",
  interactive = false,
  disabled = false,
  readOnly = false,
  className = ""
}: {
  size?: KapiRatingSize | undefined;
  interactive?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-rating",
    `kapi-rating--${size}`,
    interactive && "kapi-rating--interactive",
    disabled && "kapi-rating--disabled",
    readOnly && "kapi-rating--readonly",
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
  classNames,
  labels,
  "aria-label": ariaLabelProp,
  name,
  invalid,
  required,
  label,
  help,
  error,
  fieldClassName,
  readOnly: readOnlyProp,
  id,
  "aria-describedby": describedBy,
  ref,
  ...rest
}: KapiRatingProps) => {
  const tx = useLabels("rating", DEFAULT_RATING_LABELS, labels);
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid,
    readOnly: readOnlyProp,
    fieldClassName
  });
  const field = own.field;
  const readOnly = resolveReadOnly(readOnlyProp, field);
  const [hover, setHover] = useState<number | null>(null);
  const [value, setValue, , resetValue] = useControllableState(valueProp, defaultValue ?? 0, onChange);
  const rootRef = useMergedRefs<HTMLDivElement>(ref, useFormReset(resetValue));
  // Interactiva con `onChange`, o sin controlar con `defaultValue` (guarda el cambio ella misma).
  const interactive =
    (onChange !== undefined || (valueProp === undefined && defaultValue !== undefined)) && !disabled;
  // Solo lectura: sigue siendo un slider enfocable (anuncia el valor), pero no cambia.
  const editable = interactive && !readOnly;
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
  const shown = editable && hover !== null ? hover : current;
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
    if (!editable) return;
    const next = ratingFromKey(logicalKeyOf(e), current, max, allowHalf);
    if (next === null) return;
    e.preventDefault();
    if (next !== current) setValue(next);
  };

  const stars = fills.map((fill, i) => (
    <span
      key={i}
      {...slot(RATING_SLOTS, "star", classNames)}
      data-fill={fill}
      onMouseMove={editable ? (e) => setHover(pointerValue(e, i)) : undefined}
      onClick={
        editable
          ? (e) => {
              const next = pointerValue(e, i);
              setValue(next === current ? 0 : next);
            }
          : undefined
      }
    >
      <Star size={px} strokeWidth={2} {...slot(RATING_SLOTS, "base", classNames)} aria-hidden="true" />
      {fill !== "empty" && (
        <span {...slot(RATING_SLOTS, "fill", classNames)} style={{ width: fill === "half" ? "50%" : "100%" }}>
          <Star size={px} strokeWidth={2} fill="currentColor" aria-hidden="true" />
        </span>
      )}
    </span>
  ));

  const cls = ratingClasses({ size, interactive, disabled, readOnly: interactive && readOnly, className });

  if (!interactive) {
    return own.wrap(
      <div
        {...rest}
        ref={rootRef}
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
  return own.wrap(
    <div
      {...rest}
      {...a11y}
      ref={rootRef}
      className={cls}
      role="slider"
      tabIndex={0}
      aria-label={a11y["aria-labelledby"] ? undefined : ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={current}
      aria-valuetext={`${current} ${tx.of} ${max}`}
      aria-readonly={readOnly || undefined}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHover(null)}
    >
      {stars}
      {hidden}
    </div>
  );
};
