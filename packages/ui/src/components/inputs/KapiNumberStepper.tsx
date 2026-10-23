import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import "./inputsExtra.css";
import type { KapiFieldStatus } from "./KapiField";
import { KapiField } from "./KapiField";
import { inputClasses, type KapiInputSize } from "./KapiInput";
import { canDecrement, canIncrement, clampNumber, stepValue } from "./numberStepLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiNumberStepperProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** Valor actual (controlado). */
  value: number;
  /** Se llama con el número nuevo, ya acotado a `min`/`max`. */
  onChange: (value: number) => void;
  /** Mínimo permitido; en el tope el botón − se deshabilita. */
  min?: number;
  /** Máximo permitido; en el tope el botón + se deshabilita. */
  max?: number;
  /** Cuánto suman o restan los botones − y +. */
  step?: number;
  /** Tamaño del control: `sm` · `md` · `lg`. */
  size?: KapiInputSize;
  /** Estado de validación (borde y ayuda). */
  status?: KapiFieldStatus;
  /** Etiqueta visible; con ella (o `help`) el control se envuelve en un `KapiField`. */
  label?: ReactNode;
  /** Texto de ayuda o error bajo el control. */
  help?: ReactNode;
  /** Class of the group wrapper. `className` goes to the `<input>`. */
  wrapperClassName?: string;
  /** Textos de los botones − y +. */
  labels?: KapiLabelsOverride<KapiNumberStepperLabels> | undefined;
};

/** Wrapper classes. Pure and exported. */
export const stepperClasses = ({
  size = "md",
  className = ""
}: { size?: KapiInputSize | undefined; className?: string | undefined } = {}): string =>
  ["kapi-stepper", size !== "md" && `kapi-stepper--${size}`, className].filter(Boolean).join(" ");

/**
 * Numeric field with − / + buttons. Controlled. Typing is free while focused and is
 * committed (clamped to bounds) on blur / Enter; the buttons and arrow keys step immediately.
 */
export type KapiNumberStepperLabels = { decrease: string; increase: string };

export const DEFAULT_NUMBER_STEPPER_LABELS: KapiNumberStepperLabels = {
  decrease: "Disminuir",
  increase: "Aumentar"
};

export const KapiNumberStepper = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  size = "md",
  status,
  label,
  help,
  wrapperClassName,
  labels,
  className,
  disabled,
  id,
  ...rest
}: KapiNumberStepperProps) => {
  const tx = useLabels("numberStepper", DEFAULT_NUMBER_STEPPER_LABELS, labels);
  const autoId = useId();
  const inputId = id ?? autoId;
  const bounds = { min, max, step };
  const [draft, setDraft] = useState<string | null>(null);

  // Drop the draft whenever the controlled value changes from outside.
  useEffect(() => setDraft(null), [value]);

  const commit = (next: number) => {
    const clamped = clampNumber(next, bounds);
    if (clamped !== value) onChange(clamped);
    setDraft(null);
  };
  const handleBlur = () => {
    if (draft === null) return;
    const parsed = Number(draft.replace(",", "."));
    commit(draft.trim() === "" || Number.isNaN(parsed) ? value : parsed);
  };
  const stepBy = (delta: number) => {
    const parsed = draft === null || draft.trim() === "" ? NaN : Number(draft.replace(",", "."));
    commit(stepValue(Number.isNaN(parsed) ? value : parsed, delta, bounds));
  };

  const group = (
    <div className={stepperClasses({ size, className: wrapperClassName })}>
      <button
        type="button"
        className="kapi-stepper__btn"
        aria-label={tx.decrease}
        tabIndex={-1}
        disabled={disabled || !canDecrement(value, bounds)}
        onClick={() => stepBy(-1)}
      >
        <Minus size={15} strokeWidth={2.4} />
      </button>
      <input
        {...rest}
        id={inputId}
        type="text"
        inputMode={step % 1 === 0 ? "numeric" : "decimal"}
        role="spinbutton"
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-invalid={status === "err" ? true : undefined}
        className={inputClasses({
          size,
          status,
          num: true,
          className: `kapi-stepper__input ${className ?? ""}`.trim()
        })}
        value={draft ?? String(value)}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            stepBy(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            stepBy(-1);
          } else if (e.key === "Enter") handleBlur();
        }}
      />
      <button
        type="button"
        className="kapi-stepper__btn"
        aria-label={tx.increase}
        tabIndex={-1}
        disabled={disabled || !canIncrement(value, bounds)}
        onClick={() => stepBy(1)}
      >
        <Plus size={15} strokeWidth={2.4} />
      </button>
    </div>
  );

  if (label == null && !help) return group;
  return (
    <KapiField label={label} htmlFor={inputId} help={help} status={status}>
      {group}
    </KapiField>
  );
};
