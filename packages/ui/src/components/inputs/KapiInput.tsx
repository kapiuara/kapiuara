import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import { X } from "lucide-react";
import { KapiField, useKapiField, type KapiFieldStatus } from "./KapiField";
import { fieldControlProps, joinIds, resolveValidation } from "./fieldLogic";
import { useKapiInputGroup } from "./KapiInputGroup";
import { resolveGroupSize } from "./inputGroupLogic";
import { hasAdornments, hasValue, inputBoxClasses, present } from "./inputLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import "./inputsExtra.css";

export type KapiInputSize = "sm" | "md" | "lg";

/** Props propias del design system, comunes a input y textarea. */
type KapiInputOwnProps = {
  /** Escala de control compartida con botones y selects. */
  size?: KapiInputSize | undefined;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación no erróneo: borde verde (`ok`) u ocupado (`pending`). El valor `err` está deprecado: usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Angosto y centrado (notas, cantidades en celdas). */
  num?: boolean | undefined;
  /** Etiqueta. Si hay `label` o `help`, el control se envuelve en un `KapiField`. */
  label?: ReactNode | undefined;
  /** Agrega el asterisco de obligatorio a la etiqueta. */
  required?: boolean | undefined;
  /** Ayuda / mensaje de error bajo el control (toma el color de `invalid` o `status`). */
  help?: ReactNode | undefined;
  /** Clase del `KapiField` contenedor (si lo hay). `className` va al control. */
  fieldClassName?: string | undefined;
};

/** Textos fijos del input (prop `labels`). */
export type KapiInputLabels = {
  /** `aria-label` del botón de limpiar. */
  clear: string;
};

export const DEFAULT_INPUT_LABELS: KapiInputLabels = { clear: "Limpiar" };

/**
 * Adornos del input (sólo `<input>`, no `multiline`). Con alguno, el input se envuelve en una caja
 * (`.kapi-inputbox`) que lleva el borde, el fondo y el anillo de foco; sin ninguno el markup es el de siempre.
 */
type KapiInputAdornmentProps = {
  /** Ícono al inicio. Decorativo (`aria-hidden`). */
  startIcon?: ReactNode;
  /** Ícono al final. Decorativo (`aria-hidden`). */
  endIcon?: ReactNode;
  /** Texto corto antes del valor (`$`, `+54`). Lo leen los lectores (se suma a `aria-describedby`). */
  prefix?: ReactNode;
  /** Texto corto después del valor (`kg`, `ARS`). Lo leen los lectores (se suma a `aria-describedby`). */
  suffix?: ReactNode;
  /** Botón para vaciar el campo; aparece sólo con valor. Dispara `onChange` con `""` y deja el foco en el input. */
  clearable?: boolean;
  /** Avisa que se limpió (además del `onChange`). */
  onClear?: () => void;
  /**
   * Atajo de teclado que enfoca el campo (`"/"`, `"Control+K"`), dibujado como `<kbd>` al final mientras el
   * campo está vacío y anunciado con `aria-keyshortcuts`. Sólo presentación: la app registra la tecla
   * (p. ej. con `useHotkey`).
   */
  shortcut?: string | undefined;
  /** Textos fijos (botón de limpiar). */
  labels?: KapiLabelsOverride<KapiInputLabels> | undefined;
};

/**
 * `prefix` se omite de los atributos HTML: el global `prefix` (RDFa) choca con el adorno del mismo nombre.
 * Con adornos, `className` va a la caja (es la que se ve y ocupa el lugar); sin adornos, al `<input>`.
 */
export type KapiInputProps = KapiInputOwnProps &
  KapiInputAdornmentProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> & {
    multiline?: false;
    /** Ref al `<input>`. */
    ref?: Ref<HTMLInputElement>;
  };

/** El textarea no lleva adornos. */
export type KapiTextareaProps = KapiInputOwnProps & {
  [K in keyof KapiInputAdornmentProps]?: never;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size" | "prefix"> & {
    /** Renderiza un `<textarea>` en vez de un `<input>`. */
    multiline: true;
    /** Ref al `<textarea>`. */
    ref?: Ref<HTMLTextAreaElement>;
  };

/** Vacía un input nativo de forma que React lo vea como un tipeo: así dispara el `onChange` del dueño. */
const clearNativeInput = (el: HTMLInputElement) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, "");
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

/** Clases del control. Pura y exportada: es lo que se testea (no el markup). */
export const inputClasses = ({
  size = "md",
  status,
  num = false,
  className = ""
}: {
  size?: KapiInputSize | undefined;
  status?: KapiFieldStatus | undefined;
  num?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-input",
    size !== "md" && `kapi-input--${size}`,
    num && "kapi-input--num",
    status && `kapi-input--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

type KapiInputComponent = {
  (props: KapiInputProps): ReactElement | null;
  (props: KapiTextareaProps): ReactElement | null;
  displayName?: string;
};

const KapiInputImpl = (props: KapiInputProps | KapiTextareaProps) => {
  const {
    size: sizeProp,
    invalid: invalidProp,
    status: statusProp,
    num,
    label,
    required,
    help,
    fieldClassName,
    className,
    multiline,
    id,
    startIcon,
    endIcon,
    prefix,
    suffix,
    clearable,
    onClear,
    shortcut,
    labels,
    ref: refProp,
    ...rest
  } = props;
  // Con `multiline` es del textarea; si no, del input (lo garantizan las sobrecargas).
  const ref = refProp as Ref<HTMLInputElement | HTMLTextAreaElement> | undefined;
  const field = useKapiField();
  const { invalid, status } = resolveValidation(invalidProp, statusProp);
  const tx = useLabels("input", DEFAULT_INPUT_LABELS, labels);
  // Dentro de un `KapiInputGroup` sin tamaño propio, toma el del grupo.
  const size = resolveGroupSize(sizeProp, useKapiInputGroup()?.size);
  const adorned = !multiline && hasAdornments({ startIcon, endIcon, prefix, suffix, clearable, shortcut });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputRest = rest as InputHTMLAttributes<HTMLInputElement>;
  // No controlado: se sigue si hay texto para mostrar el botón de limpiar.
  const [innerFilled, setInnerFilled] = useState(() => hasValue(inputRest.defaultValue));
  const wraps = label != null || Boolean(help);
  const autoId = useId();
  const controlId = id ?? (wraps ? autoId : field?.controlId);
  const helpId = help ? `${controlId}-help` : undefined;
  const affixId = useId();
  const prefixId = adorned && present(prefix) ? `${affixId}-prefix` : undefined;
  const suffixId = adorned && present(suffix) ? `${affixId}-suffix` : undefined;
  const a11y = {
    // Si se envuelve solo, el campo es el suyo; si no, toma el del `KapiField` que lo contiene.
    ...fieldControlProps(wraps ? null : field, {
      id: controlId,
      describedBy: joinIds(
        helpId,
        (rest as { "aria-describedby"?: string })["aria-describedby"],
        prefixId,
        suffixId
      ),
      invalid
    }),
    required,
    className: adorned ? "kapi-inputbox__control" : inputClasses({ size, status, num, className })
  };

  const setRefs = (el: HTMLInputElement | null) => {
    inputRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as { current: HTMLInputElement | HTMLTextAreaElement | null }).current = el;
  };
  const filled = inputRest.value !== undefined ? hasValue(inputRest.value) : innerFilled;
  const clear = () => {
    const el = inputRef.current;
    if (!el) return;
    clearNativeInput(el);
    setInnerFilled(false);
    el.focus();
    onClear?.();
  };
  // Un clic en la caja (íconos, prefijo) enfoca el input; el botón de limpiar no le roba el foco.
  const focusFromBox = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === inputRef.current || inputRest.disabled) return;
    e.preventDefault();
    inputRef.current?.focus();
  };

  const control = multiline ? (
    <textarea
      ref={ref as Ref<HTMLTextAreaElement>}
      {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
      {...a11y}
    />
  ) : adorned ? (
    <div
      className={inputBoxClasses({ size, status, disabled: inputRest.disabled, className })}
      onMouseDown={focusFromBox}
    >
      {present(startIcon) && (
        <span className="kapi-inputbox__icon" aria-hidden="true">
          {startIcon}
        </span>
      )}
      {present(prefix) && (
        <span id={prefixId} className="kapi-inputbox__affix">
          {prefix}
        </span>
      )}
      <input
        ref={setRefs}
        {...inputRest}
        {...a11y}
        aria-keyshortcuts={inputRest["aria-keyshortcuts"] ?? (shortcut || undefined)}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          setInnerFilled(hasValue(e.target.value));
          inputRest.onChange?.(e);
        }}
      />
      {present(suffix) && (
        <span id={suffixId} className="kapi-inputbox__affix">
          {suffix}
        </span>
      )}
      {clearable && filled && !inputRest.disabled && !inputRest.readOnly && (
        <button
          type="button"
          tabIndex={-1}
          className="kapi-inputbox__clear"
          aria-label={tx.clear}
          onClick={clear}
        >
          <X aria-hidden="true" />
        </button>
      )}
      {shortcut && !filled && (
        <kbd className="kapi-inputbox__kbd" aria-hidden="true">
          {shortcut}
        </kbd>
      )}
      {present(endIcon) && (
        <span className="kapi-inputbox__icon" aria-hidden="true">
          {endIcon}
        </span>
      )}
    </div>
  ) : (
    <input ref={ref as Ref<HTMLInputElement>} {...inputRest} {...a11y} />
  );

  if (!wraps) return control;
  return (
    <KapiField
      label={label}
      htmlFor={controlId}
      required={required}
      help={help}
      helpId={helpId}
      status={status}
      className={fieldClassName}
    >
      {control}
    </KapiField>
  );
};

/**
 * Campo de texto (`.kapi-input`). `<input>` por defecto; con `multiline` es un `<textarea>`.
 * Con `label` / `help` se envuelve en un `KapiField` y conecta label, ayuda y `aria-invalid`.
 * Adornos opcionales (`startIcon`, `endIcon`, `prefix`, `suffix`, `clearable`, `shortcut`): ver
 * `KapiInputAdornmentProps`.
 */
export const KapiInput = KapiInputImpl as KapiInputComponent;
KapiInput.displayName = "KapiInput";
