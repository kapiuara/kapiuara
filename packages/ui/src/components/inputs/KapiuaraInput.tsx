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
import { KapiuaraField, useKapiuaraField, type KapiuaraFieldStatus } from "./KapiuaraField";
import { fieldControlProps, joinIds } from "./fieldLogic";
import { useKapiuaraInputGroup } from "./KapiuaraInputGroup";
import { resolveGroupSize } from "./inputGroupLogic";
import { hasAdornments, hasValue, inputBoxClasses, present } from "./inputLogic";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";
import "./inputsExtra.css";

export type KapiuaraInputSize = "sm" | "md" | "lg";

/** Props propias de Suave, comunes a input y textarea. */
type KapiuaraInputOwnProps = {
  /** Escala de control compartida con botones y selects. */
  size?: KapiuaraInputSize | undefined;
  /** Validación: borde verde (`ok`) o rojo (`err`). */
  status?: KapiuaraFieldStatus | undefined;
  /** Angosto y centrado (notas, cantidades en celdas). */
  num?: boolean | undefined;
  /** Etiqueta. Si hay `label` o `help`, el control se envuelve en un `KapiuaraField`. */
  label?: ReactNode | undefined;
  /** Agrega el asterisco de obligatorio a la etiqueta. */
  required?: boolean | undefined;
  /** Ayuda / mensaje de error bajo el control (toma el color de `status`). */
  help?: ReactNode | undefined;
  /** Clase del `KapiuaraField` contenedor (si lo hay). `className` va al control. */
  fieldClassName?: string | undefined;
};

/** Textos fijos del input (prop `labels`). */
export type KapiuaraInputLabels = {
  /** `aria-label` del botón de limpiar. */
  clear: string;
};

export const DEFAULT_INPUT_LABELS: KapiuaraInputLabels = { clear: "Limpiar" };

/**
 * Adornos del input (sólo `<input>`, no `multiline`). Con alguno, el input se envuelve en una caja
 * (`.kapiuara-inputbox`) que lleva el borde, el fondo y el anillo de foco; sin ninguno el markup es el de siempre.
 */
type KapiuaraInputAdornmentProps = {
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
  labels?: KapiuaraLabelsOverride<KapiuaraInputLabels> | undefined;
};

/**
 * `prefix` se omite de los atributos HTML: el global `prefix` (RDFa) choca con el adorno del mismo nombre.
 * Con adornos, `className` va a la caja (es la que se ve y ocupa el lugar); sin adornos, al `<input>`.
 */
export type KapiuaraInputProps = KapiuaraInputOwnProps &
  KapiuaraInputAdornmentProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> & {
    multiline?: false;
    /** Ref al `<input>`. */
    ref?: Ref<HTMLInputElement>;
  };

/** El textarea no lleva adornos. */
export type KapiuaraTextareaProps = KapiuaraInputOwnProps & {
  [K in keyof KapiuaraInputAdornmentProps]?: never;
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
  size?: KapiuaraInputSize | undefined;
  status?: KapiuaraFieldStatus | undefined;
  num?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapiuara-input",
    size !== "md" && `kapiuara-input--${size}`,
    num && "kapiuara-input--num",
    status && `kapiuara-input--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

type KapiuaraInputComponent = {
  (props: KapiuaraInputProps): ReactElement | null;
  (props: KapiuaraTextareaProps): ReactElement | null;
  displayName?: string;
};

const KapiuaraInputImpl = (props: KapiuaraInputProps | KapiuaraTextareaProps) => {
  const {
    size: sizeProp,
    status,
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
  const field = useKapiuaraField();
  const tx = useLabels("input", DEFAULT_INPUT_LABELS, labels);
  // Dentro de un `KapiuaraInputGroup` sin tamaño propio, toma el del grupo.
  const size = resolveGroupSize(sizeProp, useKapiuaraInputGroup()?.size);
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
    // Si se envuelve solo, el campo es el suyo; si no, toma el del `KapiuaraField` que lo contiene.
    ...fieldControlProps(wraps ? null : field, {
      id: controlId,
      describedBy: joinIds(
        helpId,
        (rest as { "aria-describedby"?: string })["aria-describedby"],
        prefixId,
        suffixId
      ),
      invalid: status ? status === "err" : undefined
    }),
    required,
    className: adorned ? "kapiuara-inputbox__control" : inputClasses({ size, status, num, className })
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
        <span className="kapiuara-inputbox__icon" aria-hidden="true">
          {startIcon}
        </span>
      )}
      {present(prefix) && (
        <span id={prefixId} className="kapiuara-inputbox__affix">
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
        <span id={suffixId} className="kapiuara-inputbox__affix">
          {suffix}
        </span>
      )}
      {clearable && filled && !inputRest.disabled && !inputRest.readOnly && (
        <button
          type="button"
          tabIndex={-1}
          className="kapiuara-inputbox__clear"
          aria-label={tx.clear}
          onClick={clear}
        >
          <X aria-hidden="true" />
        </button>
      )}
      {shortcut && !filled && (
        <kbd className="kapiuara-inputbox__kbd" aria-hidden="true">
          {shortcut}
        </kbd>
      )}
      {present(endIcon) && (
        <span className="kapiuara-inputbox__icon" aria-hidden="true">
          {endIcon}
        </span>
      )}
    </div>
  ) : (
    <input ref={ref as Ref<HTMLInputElement>} {...inputRest} {...a11y} />
  );

  if (!wraps) return control;
  return (
    <KapiuaraField
      label={label}
      htmlFor={controlId}
      required={required}
      help={help}
      helpId={helpId}
      status={status}
      className={fieldClassName}
    >
      {control}
    </KapiuaraField>
  );
};

/**
 * Campo de texto de Suave (`.kapiuara-input`). `<input>` por defecto; con `multiline` es un `<textarea>`.
 * Con `label` / `help` se envuelve en un `KapiuaraField` y conecta label, ayuda y `aria-invalid`.
 * Adornos opcionales (`startIcon`, `endIcon`, `prefix`, `suffix`, `clearable`, `shortcut`): ver
 * `KapiuaraInputAdornmentProps`.
 */
export const KapiuaraInput = KapiuaraInputImpl as KapiuaraInputComponent;
KapiuaraInput.displayName = "KapiuaraInput";
