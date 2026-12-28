import {
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref
} from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { isFamilyTone, type KapiFamilyTone } from "../tone";
import "./KapiSlider.css";
import { clampToStep, percentOf, sliderKeyValue, sliderMarks } from "./sliderLogic";
import { useOwnField } from "./ownField";
import { useControllableState } from "../../hooks/useControllableState";
import { nativeFieldProps, resolveReadOnly, type KapiFieldHelpPosition } from "./fieldLogic";
import { slot } from "../slotsLogic";
import { SLIDER_SLOTS } from "./sliderSlots";
import type { KapiClassNames } from "../slotCatalog";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { logicalKeyOf } from "../../hooks/directionLogic";

export type KapiSliderTone = "primary" | "success" | "warning" | "danger";

export type KapiSliderLabels = {
  /** Lo que anuncia (y muestra `showValue`) el slider con `value={null}`: todavía no se eligió nada. */
  unanswered: string;
};

export const DEFAULT_SLIDER_LABELS: KapiSliderLabels = { unanswered: "Sin responder" };

export type KapiSliderProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /**
   * Valor actual; con él, el control es controlado. `null` es «sin responder»: el pulgar se ve
   * apagado, la pista sin relleno, se anuncia `labels.unanswered` y un form nativo no envía `name`.
   * El primer toque (clic, arrastre o tecla) elige un valor.
   */
  value?: number | null | undefined;
  /**
   * Valor inicial sin controlar (sin `value`): el control guarda los cambios. Sin ninguno de los dos
   * arranca en `min`. `null` arranca «sin responder» (ver `value`).
   */
  defaultValue?: number | null | undefined;
  /** Se llama con el número nuevo al mover el control (nunca con `null`). */
  onChange?: ((value: number) => void) | undefined;
  /** Mínimo del rango. */
  min?: number | undefined;
  /** Máximo del rango. */
  max?: number | undefined;
  /** Paso entre valores. */
  step?: number | undefined;
  /**
   * Marcas con su número bajo la pista: `true` pone una por `step`, y un número, una cada tanto
   * (`step={5} marks={20}`). El número pasa por `formatValue`. Si son muchas y no hay ancho, se escribe
   * una de por medio. Con un paso chico usa el número: `true` dibujaría una marca por valor.
   */
  marks?: boolean | number | undefined;
  /** Color of the filled track and the thumb. */
  tone?: KapiSliderTone | KapiFamilyTone | undefined;
  /**
   * Etiqueta arriba del slider, en la misma fila que `showValue` (por eso no es el `<label>` de un
   * `KapiField`: el valor va a su derecha). Lo nombra con `for`.
   */
  label?: ReactNode;
  /** Ayuda / mensaje de error bajo el slider (lo envuelve en un `KapiField` sin etiqueta). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /**
   * Solo lectura: se enfoca y muestra el valor, pero no se mueve (`aria-readonly`). Sin la prop, lo
   * toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Show the current value at the right of the label row. */
  showValue?: boolean | undefined;
  /** Texto bajo el inicio de la pista («Nada probable»). Se parte en líneas si no entra. */
  startLabel?: ReactNode | undefined;
  /** Texto bajo el fin de la pista («Muy probable»). Se parte en líneas si no entra. */
  endLabel?: ReactNode | undefined;
  /** Textos fijos (clave `unanswered`). */
  labels?: KapiLabelsOverride<KapiSliderLabels> | undefined;
  /** Format the shown value (e.g. `(v) => `${v}%``). */
  formatValue?: ((value: number) => string) | undefined;
  /** Marks the slider invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Class of the slider wrapper (label row + range). `className` goes to the `<input>`. */
  fieldClassName?: string | undefined;
  /**
   * Dónde va la ayuda del campo propio: `below` bajo el control, `above` entre la etiqueta y el
   * control. El mensaje de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Con `false` el mensaje de `error` no lleva `role="alert"`: sigue atado al control por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Clases por parte: `classNames={{ input: "mi-rango" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiSliderClassNames | undefined;
  /** Ref to the `<input type="range">`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/** Partes de `KapiSlider` que acepta `classNames`. */
export type KapiSliderClassNames = KapiClassNames<"slider">;

/** Wrapper classes. Pure and exported. */
export const sliderClasses = ({
  tone = "primary",
  disabled = false,
  readOnly = false,
  unanswered = false,
  className = ""
}: {
  tone?: KapiSliderTone | KapiFamilyTone | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  unanswered?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-slider",
    // Una familia propia de la app va por `kapi-slider--family` y sus variables locales: sin esto
    // emitía `kapi-slider--<nombre>`, que no existe en ningún CSS y no pintaba nada.
    isFamilyTone(tone) ? "kapi-slider--family" : tone !== "primary" && `kapi-slider--${tone}`,
    disabled && "kapi-slider--disabled",
    readOnly && "kapi-slider--readonly",
    unanswered && "kapi-slider--unanswered",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Range slider of the design system. Controlled with `value`, or uncontrolled with `defaultValue`;
 * emits a number already snapped to `step`. `value={null}` (or `defaultValue={null}`) is "unanswered"
 * until the first click, drag or key, so the resting position never counts as an answer.
 * The filled track is driven by the `--kapi-slider-pct` custom property.
 * `name` goes to the native range, so a native `<form>` submits the number. Inside a `KapiField`
 * (and without its own `label`) it takes the field id, help, `aria-invalid` and `aria-required`.
 */
export const KapiSlider = ({
  value: valueProp,
  defaultValue,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  marks,
  tone,
  label,
  help,
  error,
  readOnly: readOnlyProp,
  showValue,
  formatValue,
  startLabel,
  endLabel,
  labels,
  name,
  onKeyDown,
  onPointerUp,
  fieldClassName,
  helpPosition,
  errorAnnounce,
  className,
  classNames,
  style: styleProp,
  disabled,
  id,
  ref,
  invalid,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: KapiSliderProps) => {
  // `help` lo envuelve en un `KapiField` propio (sin etiqueta: la suya va en la fila del valor).
  const tx = useLabels("slider", DEFAULT_SLIDER_LABELS, labels);
  const own = useOwnField({
    id,
    help,
    error,
    required,
    invalid,
    readOnly: readOnlyProp,
    helpPosition,
    errorAnnounce
  });
  const autoId = own.autoId;
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const [value, setValue] = useControllableState<number | null, number>(
    valueProp,
    defaultValue === undefined ? min : defaultValue,
    onChange
  );
  const unanswered = value === null;
  // With its own `label`, the slider is its own field; otherwise the wrapping `KapiField` names it.
  const a11y = nativeFieldProps(own.wraps ? own.field : label != null ? null : own.field, {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  const inputId = a11y.id ?? autoId;
  const range = { min, max, step };
  // Unanswered rests at `min` (empty fill) until the first interaction picks a value.
  const current = value === null ? min : clampToStep(value, range);
  const family = useToneLook("KapiSlider", tone);
  const style = { "--kapi-slider-pct": `${percentOf(current, min, max)}%` } as CSSProperties;
  const hasHead = label != null || showValue;
  const valueText = unanswered ? tx.unanswered : formatValue ? formatValue(current) : undefined;
  const markValues = sliderMarks(marks, range);
  const hasEnds = startLabel != null || endLabel != null;
  const startId = startLabel != null ? `${inputId}-start` : undefined;
  const endId = endLabel != null ? `${inputId}-end` : undefined;
  const describedByIds = [a11y["aria-describedby"], startId, endId].filter(Boolean).join(" ") || undefined;
  const answerable = unanswered && !readOnly && !disabled;

  // Unanswered: the native range fires no `change` when the key or the click lands on the resting
  // position (Home, ArrowLeft, a click on the thumb), so the first interaction is committed here.
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || !answerable) return;
    const next = sliderKeyValue(logicalKeyOf(e), current, range);
    if (next === null) return;
    e.preventDefault();
    setValue(next);
  };
  const handlePointerUp = (e: PointerEvent<HTMLInputElement>) => {
    onPointerUp?.(e);
    if (e.defaultPrevented || !answerable) return;
    setValue(clampToStep(Number(e.currentTarget.value), range));
  };

  return own.wrap(
    <div
      className={sliderClasses({
        tone: family.tone,
        disabled,
        readOnly,
        unanswered,
        className: fieldClassName
      })}
    >
      {hasHead && (
        <div {...slot(SLIDER_SLOTS, "head", classNames)}>
          {label != null && <label htmlFor={inputId}>{label}</label>}
          {showValue && (
            <output htmlFor={inputId} {...slot(SLIDER_SLOTS, "value", classNames)}>
              {valueText ?? current}
            </output>
          )}
        </div>
      )}
      <input
        {...rest}
        {...a11y}
        aria-describedby={describedByIds}
        name={unanswered ? undefined : name}
        ref={ref}
        id={inputId}
        required={required}
        type="range"
        {...slot(SLIDER_SLOTS, "input", classNames, className)}
        min={min}
        max={max}
        step={step}
        value={current}
        aria-valuetext={valueText}
        aria-readonly={readOnly || undefined}
        disabled={disabled}
        // Orden: familia < consumidor < posición. El color de la familia se puede pisar; el
        // porcentaje no, porque es la posición real del control y no una decoración.
        style={{ ...family.style, ...styleProp, ...style }}
        // Solo lectura: el rango nativo no tiene `readonly`; el valor controlado vuelve a su lugar.
        onChange={(e) => {
          if (!readOnly) setValue(clampToStep(Number(e.target.value), range));
        }}
        onKeyDown={handleKeyDown}
        onPointerUp={handlePointerUp}
      />
      {/* Ocultas al lector de pantalla: el rango ya dice su valor, su mínimo y su máximo. */}
      {markValues.length > 0 && (
        <div
          {...slot(SLIDER_SLOTS, "marks", classNames, markValues.length > 7 && "kapi-slider__marks--many")}
          aria-hidden="true"
        >
          {markValues.map((mark) => {
            const at = percentOf(mark, min, max);
            const edge = at === 0 ? "kapi-slider__mark--start" : at === 100 && "kapi-slider__mark--end";
            return (
              <span
                key={mark}
                {...slot(SLIDER_SLOTS, "mark", classNames, edge)}
                style={{ insetInlineStart: `${at}%` }}
              >
                <span>{formatValue ? formatValue(mark) : mark}</span>
              </span>
            );
          })}
        </div>
      )}
      {hasEnds && (
        <div {...slot(SLIDER_SLOTS, "ends", classNames)}>
          {startLabel != null && (
            <span id={startId} {...slot(SLIDER_SLOTS, "end", classNames, "kapi-slider__end--start")}>
              {startLabel}
            </span>
          )}
          {endLabel != null && (
            <span id={endId} {...slot(SLIDER_SLOTS, "end", classNames, "kapi-slider__end--end")}>
              {endLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
