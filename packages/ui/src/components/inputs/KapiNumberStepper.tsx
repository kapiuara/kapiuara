import { useEffect, useState, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { Minus, Plus } from "lucide-react";
import "./inputsExtra.css";
import type { KapiFieldStatus } from "./KapiField";
import { useOwnField } from "./ownField";
import { fieldControlProps, joinIds, resolveReadOnly, resolveFieldMessage } from "./fieldLogic";
import { inputClasses, type KapiInputSize } from "./KapiInput";
import {
  canDecrement,
  canIncrement,
  clampNumber,
  parseTypedNumber,
  snapToStep,
  stepValue
} from "./numberStepLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { useControllableState } from "../../hooks/useControllableState";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { NUMBER_STEPPER_SLOTS as SLOTS } from "./numberStepperSlots";

export type KapiNumberStepperProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** Ref al `<input>` numérico (el enfocable del contrato de campo). */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Valor actual; con él, el control es controlado. */
  value?: number | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda los cambios. Sin ninguno de los dos arranca en 0 (acotado a `min`/`max`). */
  defaultValue?: number | undefined;
  /** Se llama con el número nuevo, ya acotado a `min`/`max`. */
  onChange?: ((value: number) => void) | undefined;
  /** Mínimo permitido; en el tope el botón − se deshabilita. */
  min?: number | undefined;
  /** Máximo permitido; en el tope el botón + se deshabilita. */
  max?: number | undefined;
  /** Cuánto suman o restan los botones − y +. */
  step?: number | undefined;
  /** Tamaño del control: `sm` · `md` · `lg`. */
  size?: KapiInputSize | undefined;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación no erróneo (`ok`, `pending`): borde y ayuda. Para marcar un error usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Marca el campo obligatorio (`required` en el input y asterisco en la etiqueta). */
  required?: boolean | undefined;
  /** Etiqueta visible; con ella (o `help`) el control se envuelve en un `KapiField`. */
  label?: ReactNode;
  /** Texto de ayuda o error bajo el control. */
  help?: ReactNode;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del contenedor del control (`.kapi-stepper`, botones + input). `className` va al `<input>`. */
  fieldClassName?: string | undefined;
  /** Textos de los botones − y +. */
  labels?: KapiLabelsOverride<KapiNumberStepperLabels> | undefined;
  /**
   * Clases por parte: `classNames={{ decrease: "mi-menos" }}`. Se suman a las propias. `root` es el contenedor
   * (se suma a `fieldClassName`) e `input` el `<input>` (se suma a `className`).
   */
  classNames?: KapiNumberStepperClassNames | undefined;
};

/** Partes de `KapiNumberStepper` que acepta `classNames`: `root`, `decrease`, `input` e `increase`. */
export type KapiNumberStepperClassNames = KapiClassNames<"numberStepper">;

/** Wrapper classes. Pure and exported. */
export const stepperClasses = ({
  size = "md",
  className = ""
}: { size?: KapiInputSize | undefined; className?: string | undefined } = {}): string =>
  ["kapi-stepper", size !== "md" && `kapi-stepper--${size}`, className].filter(Boolean).join(" ");

/**
 * Numeric field with − / + buttons. Controlled with `value`, or uncontrolled with `defaultValue`. Typing is free while focused and is
 * committed (clamped to bounds) on blur / Enter; the buttons and arrow keys step immediately.
 */
export type KapiNumberStepperLabels = { decrease: string; increase: string };

export const DEFAULT_NUMBER_STEPPER_LABELS: KapiNumberStepperLabels = {
  decrease: "Disminuir",
  increase: "Aumentar"
};

export const KapiNumberStepper = ({
  value: valueProp,
  defaultValue,
  onChange,
  min,
  max,
  step = 1,
  size = "md",
  invalid: invalidProp,
  status: statusProp,
  required,
  label,
  help,
  error,
  fieldClassName,
  labels,
  className,
  classNames,
  disabled,
  readOnly: readOnlyProp,
  id,
  ...rest
}: KapiNumberStepperProps) => {
  const tx = useLabels("numberStepper", DEFAULT_NUMBER_STEPPER_LABELS, labels);
  const [value, setValue] = useControllableState(
    valueProp,
    () => clampNumber(defaultValue ?? 0, { min, max, step }),
    onChange
  );
  const { invalid, status } = resolveFieldMessage(error, help, invalidProp, statusProp);
  // Si se envuelve solo, el campo es el suyo; si no, toma id, ayuda y estado del `KapiField` que lo contiene.
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid: invalidProp,
    status: statusProp,
    readOnly: readOnlyProp
  });
  const inputId = own.controlId ?? own.autoId;
  const { helpId } = own;
  // Solo lectura: se enfoca y se copia; ni los botones ni las flechas cambian el valor.
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const bounds = { min, max, step };
  const [draft, setDraft] = useState<string | null>(null);

  // Drop the draft whenever the value changes (from outside, or committed while uncontrolled).
  useEffect(() => setDraft(null), [value]);

  const commit = (next: number) => {
    const clamped = clampNumber(next, bounds);
    if (clamped !== value) setValue(clamped);
    setDraft(null);
  };
  const handleBlur = () => {
    if (draft === null) return;
    // Lo tipeado se ajusta al escalón, como ya caía lo de los botones y las flechas: con
    // `step={1}`, escribir `2,5` dejaba el contador en un valor que sus propios botones no podían
    // producir. Lo que no es un número decimal (vacío, `abc`, `0x1F`) deja el valor como estaba.
    const parsed = parseTypedNumber(draft);
    commit(parsed === null ? value : snapToStep(parsed, bounds));
  };
  const stepBy = (delta: number) => {
    if (readOnly) return;
    // El borrador se ajusta al escalón ANTES de moverse, igual que al salir del campo. Sin esto,
    // las flechas quedaban fuera de la grilla: tipeando `2,5` con `step={1}`, ArrowUp daba 3,5,
    // mientras el botón daba 4 —porque hacer clic saca el foco y el blur ya ajustaba— y salir del
    // campo daba 3. Tres caminos, tres resultados. Ahora el teclado y el botón coinciden.
    const parsed = draft === null ? null : parseTypedNumber(draft);
    const base = parsed === null ? value : snapToStep(parsed, bounds);
    commit(stepValue(base, delta, bounds));
  };

  const group = (
    <div {...slot(SLOTS, "root", classNames, stepperClasses({ size, className: fieldClassName }))}>
      <button
        type="button"
        {...slot(SLOTS, "decrease", classNames)}
        aria-label={tx.decrease}
        tabIndex={-1}
        disabled={disabled || readOnly || !canDecrement(value, bounds)}
        onClick={() => stepBy(-1)}
      >
        <Minus size={15} strokeWidth={2.4} />
      </button>
      <input
        {...rest}
        {...fieldControlProps(own.outer, {
          id: inputId,
          describedBy: joinIds(helpId, rest["aria-describedby"]),
          invalid
        })}
        required={required}
        readOnly={readOnly || undefined}
        type="text"
        inputMode={step % 1 === 0 ? "numeric" : "decimal"}
        role="spinbutton"
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        {...slot(SLOTS, "input", classNames, inputClasses({ size, status, num: true, className }))}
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
        {...slot(SLOTS, "increase", classNames)}
        aria-label={tx.increase}
        tabIndex={-1}
        disabled={disabled || readOnly || !canIncrement(value, bounds)}
        onClick={() => stepBy(1)}
      >
        <Plus size={15} strokeWidth={2.4} />
      </button>
    </div>
  );

  return own.wrap(group);
};
