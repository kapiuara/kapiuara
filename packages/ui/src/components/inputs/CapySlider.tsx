import { forwardRef, useId, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";
import "./inputsExtra.css";
import { clampToStep, percentOf } from "./sliderLogic";

export type CapySliderTone = "primary" | "success" | "warning" | "danger";

export type CapySliderProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Color of the filled track and the thumb. */
  tone?: CapySliderTone;
  /** Label above the slider. */
  label?: ReactNode;
  /** Show the current value at the right of the label row. */
  showValue?: boolean;
  /** Format the shown value (e.g. `(v) => `${v}%``). */
  formatValue?: (value: number) => string;
  /** Class of the wrapper. `className` goes to the `<input>`. */
  wrapperClassName?: string;
};

/** Wrapper classes. Pure and exported. */
export const sliderClasses = ({
  tone = "primary",
  disabled = false,
  className = ""
}: { tone?: CapySliderTone; disabled?: boolean; className?: string } = {}): string =>
  [
    "capy-slider",
    tone !== "primary" && `capy-slider--${tone}`,
    disabled && "capy-slider--disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Range slider of Suave. Controlled; emits a number already snapped to `step`.
 * The filled track is driven by the `--capy-slider-pct` custom property.
 */
export const CapySlider = forwardRef<HTMLInputElement, CapySliderProps>(function CapySlider(
  {
    value,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    tone,
    label,
    showValue,
    formatValue,
    wrapperClassName,
    className,
    disabled,
    id,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const current = clampToStep(value, { min, max, step });
  const style = { "--capy-slider-pct": `${percentOf(current, min, max)}%` } as CSSProperties;
  const hasHead = label != null || showValue;

  return (
    <div className={sliderClasses({ tone, disabled, className: wrapperClassName })}>
      {hasHead && (
        <div className="capy-slider__head">
          {label != null && <label htmlFor={inputId}>{label}</label>}
          {showValue && (
            <output htmlFor={inputId} className="capy-slider__value">
              {formatValue ? formatValue(current) : current}
            </output>
          )}
        </div>
      )}
      <input
        {...rest}
        ref={ref}
        id={inputId}
        type="range"
        className={["capy-slider__input", className].filter(Boolean).join(" ")}
        min={min}
        max={max}
        step={step}
        value={current}
        disabled={disabled}
        style={style}
        onChange={(e) => onChange(clampToStep(Number(e.target.value), { min, max, step }))}
      />
    </div>
  );
});

export default CapySlider;
