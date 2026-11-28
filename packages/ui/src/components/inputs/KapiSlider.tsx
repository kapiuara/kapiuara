import { type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { isFamilyTone, type KapiFamilyTone } from "../tone";
import "./inputsExtra.css";
import { clampToStep, percentOf } from "./sliderLogic";
import { useOwnField } from "./ownField";
import { useControllableState } from "../../hooks/useControllableState";
import { nativeFieldProps, resolveReadOnly } from "./fieldLogic";
import { slot } from "../slotsLogic";
import { SLIDER_SLOTS } from "./sliderSlots";
import type { KapiClassNames } from "../slotCatalog";

export type KapiSliderTone = "primary" | "success" | "warning" | "danger";

export type KapiSliderProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** Valor actual; con él, el control es controlado. */
  value?: number | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda los cambios. Sin ninguno de los dos arranca en `min`. */
  defaultValue?: number | undefined;
  /** Se llama con el número nuevo al mover el control. */
  onChange?: ((value: number) => void) | undefined;
  /** Mínimo del rango. */
  min?: number | undefined;
  /** Máximo del rango. */
  max?: number | undefined;
  /** Paso entre valores. */
  step?: number | undefined;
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
  /** Format the shown value (e.g. `(v) => `${v}%``). */
  formatValue?: ((value: number) => string) | undefined;
  /** Marks the slider invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Class of the slider wrapper (label row + range). `className` goes to the `<input>`. */
  fieldClassName?: string | undefined;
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
  className = ""
}: {
  tone?: KapiSliderTone | KapiFamilyTone | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-slider",
    // Una familia propia de la app va por `kapi-slider--family` y sus variables locales: sin esto
    // emitía `kapi-slider--<nombre>`, que no existe en ningún CSS y no pintaba nada.
    isFamilyTone(tone) ? "kapi-slider--family" : tone !== "primary" && `kapi-slider--${tone}`,
    disabled && "kapi-slider--disabled",
    readOnly && "kapi-slider--readonly",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Range slider of the design system. Controlled with `value`, or uncontrolled with `defaultValue`;
 * emits a number already snapped to `step`.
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
  tone,
  label,
  help,
  error,
  readOnly: readOnlyProp,
  showValue,
  formatValue,
  fieldClassName,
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
  const own = useOwnField({ id, help, error, required, invalid, readOnly: readOnlyProp });
  const autoId = own.autoId;
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const [value, setValue] = useControllableState(valueProp, defaultValue ?? min, onChange);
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
  const current = clampToStep(value, { min, max, step });
  const family = useToneLook("KapiSlider", tone);
  const style = { "--kapi-slider-pct": `${percentOf(current, min, max)}%` } as CSSProperties;
  const hasHead = label != null || showValue;
  const valueText = formatValue ? formatValue(current) : undefined;

  return own.wrap(
    <div
      className={sliderClasses({
        tone: family.tone,
        disabled,
        readOnly,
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
          if (!readOnly) setValue(clampToStep(Number(e.target.value), { min, max, step }));
        }}
      />
    </div>
  );
};
