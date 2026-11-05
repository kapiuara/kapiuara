import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import "./inputsExtra.css";
import { clampToStep, percentOf } from "./sliderLogic";
import { useKapiField } from "./KapiField";
import { nativeFieldProps, resolveFieldClassName } from "./fieldLogic";

export type KapiSliderTone = "primary" | "success" | "warning" | "danger";

export type KapiSliderProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** Valor actual (controlado). */
  value: number;
  /** Se llama con el número nuevo al mover el control. */
  onChange: (value: number) => void;
  /** Mínimo del rango. */
  min?: number;
  /** Máximo del rango. */
  max?: number;
  /** Paso entre valores. */
  step?: number;
  /** Color of the filled track and the thumb. */
  tone?: KapiSliderTone;
  /** Label above the slider. */
  label?: ReactNode;
  /** Show the current value at the right of the label row. */
  showValue?: boolean;
  /** Format the shown value (e.g. `(v) => `${v}%``). */
  formatValue?: (value: number) => string;
  /** Marks the slider invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean;
  /** Class of the slider wrapper (label row + range). `className` goes to the `<input>`. */
  fieldClassName?: string | undefined;
  /**
   * Class of the slider wrapper.
   * @deprecated Use `fieldClassName`.
   */
  wrapperClassName?: string | undefined;
  /** Ref to the `<input type="range">`. */
  ref?: Ref<HTMLInputElement>;
};

/** Wrapper classes. Pure and exported. */
export const sliderClasses = ({
  tone = "primary",
  disabled = false,
  className = ""
}: {
  tone?: KapiSliderTone | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-slider",
    tone !== "primary" && `kapi-slider--${tone}`,
    disabled && "kapi-slider--disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Range slider of the design system. Controlled; emits a number already snapped to `step`.
 * The filled track is driven by the `--kapi-slider-pct` custom property.
 * `name` goes to the native range, so a native `<form>` submits the number. Inside a `KapiField`
 * (and without its own `label`) it takes the field id, help, `aria-invalid` and `aria-required`.
 */
export const KapiSlider = ({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  tone,
  label,
  showValue,
  formatValue,
  fieldClassName,
  wrapperClassName,
  className,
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
  const autoId = useId();
  const field = useKapiField();
  // With its own `label`, the slider is its own field; otherwise the wrapping `KapiField` names it.
  const a11y = nativeFieldProps(label != null ? null : field, {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  const inputId = a11y.id ?? autoId;
  const current = clampToStep(value, { min, max, step });
  const style = { "--kapi-slider-pct": `${percentOf(current, min, max)}%` } as CSSProperties;
  const hasHead = label != null || showValue;
  const valueText = formatValue ? formatValue(current) : undefined;

  return (
    <div
      className={sliderClasses({
        tone,
        disabled,
        className: resolveFieldClassName(fieldClassName, wrapperClassName)
      })}
    >
      {hasHead && (
        <div className="kapi-slider__head">
          {label != null && <label htmlFor={inputId}>{label}</label>}
          {showValue && (
            <output htmlFor={inputId} className="kapi-slider__value">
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
        className={["kapi-slider__input", className].filter(Boolean).join(" ")}
        min={min}
        max={max}
        step={step}
        value={current}
        aria-valuetext={valueText}
        disabled={disabled}
        style={{ ...styleProp, ...style }}
        onChange={(e) => onChange(clampToStep(Number(e.target.value), { min, max, step }))}
      />
    </div>
  );
};
