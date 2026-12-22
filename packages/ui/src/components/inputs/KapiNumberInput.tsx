import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import { activeElementOf } from "../../hooks/ownerDocument";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import { fieldWidthValue, type KapiFieldWidth } from "./KapiField";
import { KapiInput, type KapiInputProps } from "./KapiInput";
import { assignRef } from "./fieldLogic";
import {
  DEFAULT_AMOUNT_DECIMALS,
  clampAmount,
  editableAmount,
  formatAmount,
  parseTypedAmount,
  sanitizeAmountText,
  type AmountDecimals
} from "./numberInputLogic";
import "./KapiNumberInput.css";

/**
 * Props de `KapiNumberInput`: las de `KapiInput` (label, help, error, size, prefix, suffix,
 * classNames…) salvo el valor, que acá es un número, y lo que no aplica a un número.
 */
export type KapiNumberInputProps = Omit<
  KapiInputProps,
  | "value"
  | "defaultValue"
  | "onChange"
  | "multiline"
  | "type"
  | "min"
  | "max"
  | "step"
  | "num"
  | "mono"
  | "reveal"
  | "clearable"
  | "onClear"
  | "name"
  | "width"
> & {
  /** Ref al `<input>` visible (el enfocable del contrato de campo). */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Valor actual; `null` = vacío. Con él, el control es controlado. */
  value?: number | null | undefined;
  /** Valor inicial sin controlar (sin `value`); `null` = vacío. @default null */
  defaultValue?: number | null | undefined;
  /** Se llama con el número mientras se escribe, o con `null` al vaciar el campo. Un texto que todavía no es un número (un `-` o una coma sola) no avisa. */
  onChange?: ((value: number | null) => void) | undefined;
  /**
   * Decimales que se guardan y se muestran al salir del campo; `0` = enteros. Con `"auto"` se
   * conservan los que se escribieron (hasta 10), sin ceros de relleno ni redondeo: `30` se ve «30» y
   * `3,14159` queda tal cual. @default 2
   */
  decimals?: number | "auto" | undefined;
  /** Mínimo permitido: lo escrito se ajusta al salir del campo (o con Enter), salvo con `clamp={false}`. */
  min?: number | undefined;
  /** Máximo permitido: lo escrito se ajusta al salir del campo (o con Enter), salvo con `clamp={false}`. */
  max?: number | undefined;
  /**
   * Con `false` un número fuera de `min` / `max` no se ajusta al salir del campo ni con Enter: queda
   * como se escribió, para que el formulario muestre el rango como un error en vez de cambiar el
   * valor en silencio. @default true
   */
  clamp?: boolean | undefined;
  /** Admite números negativos (un `-` al inicio). Sin esto el signo se descarta. @default false */
  allowNegative?: boolean | undefined;
  /**
   * Nombre para formularios nativos: un `<input type="hidden">` con el número plano y punto decimal
   * (`1234.5`; vacío = cadena vacía). El campo de texto no lleva `name`.
   */
  name?: string | undefined;
  /**
   * Hacia dónde se alinea el número dentro del campo: `end` para una columna de importes, que se
   * comparan dígito a dígito; `start` para un número suelto en un formulario o una encuesta, que se
   * lee donde empieza el campo. @default "end"
   */
  align?: "start" | "end" | undefined;
  /**
   * Ancho del control, con los nombres de `KapiField`: `"xs"` 120px, `"sm"` 160px, `"md"` 240px,
   * `"lg"` 360px, `"full"` todo el ancho. Angosta sólo la caja: la etiqueta y la ayuda siguen
   * ocupando el renglón (para angostar el campo entero va `width` de `KapiField`). @default "full"
   */
  width?: KapiFieldWidth | undefined;
};

/**
 * Número que se escribe libremente (importes, cantidades), sin flechas ni rueda: es un campo de
 * texto, así que nada lo cambia salvo el teclado. Acepta coma o punto decimal e ignora los
 * separadores de miles tipeados o pegados. Con el foco muestra el texto crudo, todo seleccionado
 * para que escribir lo reemplace; al salir muestra el número con miles y `decimals` decimales,
 * con los separadores del locale. El valor es `number | null`.
 *
 * Es `KapiInput` por dentro: misma caja, altos, anillo de foco y adornos (`prefix` / `suffix` para
 * la moneda o la unidad), y `classNames` son las partes de `KapiInput`. Para un contador con − / +
 * y escalones va `KapiNumberStepper`.
 */
export const KapiNumberInput = ({
  value: valueProp,
  defaultValue = null,
  onChange,
  decimals = DEFAULT_AMOUNT_DECIMALS,
  min,
  max,
  clamp = true,
  allowNegative = false,
  name,
  align = "end",
  width,
  disabled,
  readOnly,
  className,
  style,
  inputMode,
  onFocus,
  onBlur,
  onKeyDown,
  onMouseDown,
  ref,
  ...rest
}: KapiNumberInputProps) => {
  const locale = useKapiFormatLocale();
  const [value, setValue, , reset] = useControllableState<number | null>(valueProp, defaultValue, onChange);
  // The text being edited; `null` while the field is at rest and shows the formatted number.
  const [draft, setDraft] = useState<string | null>(null);
  // Whether the person typed since entering: only then blur / Enter clamp and commit.
  const dirty = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formReset = useFormReset(reset);
  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
      formReset(node);
    },
    [ref, formReset]
  );
  const format = { decimals, locale };
  const parse = { decimals, allowNegative, locale };

  // The value changed under the text being edited (the owner set another one, or a form reset):
  // the draft follows it. What the person is typing already parses to the value, so it stays.
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    if (draft !== null && parseTypedAmount(draft, parse) !== value) setDraft(editableAmount(value, format));
  }

  /*
   * Entering the field swaps the formatted text for the raw one, and that swap is what loses the
   * browser's own selection: typed digits were then appended to the old value (1000 → 10001234,56).
   * Selecting here, after the raw text is in the DOM and before paint, makes typing replace it.
   */
  const editing = draft !== null;
  useLayoutEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  /** Reads the draft, clamps it (unless `clamp` is off) and stores it. Returns what the field holds afterwards. */
  const commit = (text: string): number | null => {
    const parsed = parseTypedAmount(text, parse);
    const next =
      parsed === undefined ? value : parsed === null || !clamp ? parsed : clampAmount(parsed, { min, max });
    if (next !== value) setValue(next);
    dirty.current = false;
    return next;
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    onFocus?.(e);
    if (readOnly || draft !== null) return;
    dirty.current = false;
    setDraft(editableAmount(value, format));
  };
  const handleMouseDown = (e: MouseEvent<HTMLInputElement>) => {
    onMouseDown?.(e);
    const el = e.currentTarget;
    if (e.defaultPrevented || e.button !== 0 || readOnly || activeElementOf(el) === el) return;
    // The click that enters the field must not drop a caret into the text that is about to be
    // replaced: it only focuses, and the layout effect selects everything. The next click places
    // the caret as usual.
    e.preventDefault();
    el.focus();
  };
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const clean = sanitizeAmountText(el.value, parse);
    if (clean !== el.value) {
      // Written to the DOM before the state so the caret stays where the person was typing.
      const caret = sanitizeAmountText(el.value.slice(0, el.selectionStart ?? el.value.length), parse).length;
      el.value = clean;
      if (activeElementOf(el) === el) el.setSelectionRange(caret, caret);
    }
    dirty.current = true;
    // A change that arrives without focus (autofill) has no draft to keep.
    if (activeElementOf(el) === el) setDraft(clean);
    const parsed = parseTypedAmount(clean, parse);
    if (parsed !== undefined && parsed !== value) setValue(parsed);
  };
  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (draft !== null) {
      if (dirty.current) commit(draft);
      setDraft(null);
    }
    onBlur?.(e);
  };
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    // Enter commits like blur does, so an implicit form submit sends the clamped number.
    if (e.defaultPrevented || e.key !== "Enter" || draft === null || !dirty.current) return;
    setDraft(editableAmount(commit(draft), format));
  };

  return (
    <>
      <KapiInput
        autoComplete="off"
        {...rest}
        ref={setRefs}
        type="text"
        inputMode={inputMode ?? amountInputMode(decimals, allowNegative)}
        className={joinClasses("kapi-numberinput", align === "start" && "kapi-numberinput--start", className)}
        style={width === undefined ? style : { width: fieldWidthValue(width), ...style }}
        disabled={disabled}
        readOnly={readOnly}
        value={draft ?? formatAmount(value, format)}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onMouseDown={handleMouseDown}
      />
      {name ? (
        <input type="hidden" name={name} value={value === null ? "" : String(value)} disabled={disabled} />
      ) : null}
    </>
  );
};

/**
 * Keyboard hint. The numeric and decimal keypads of a phone have no minus key, so a field that
 * admits negatives asks for the full keyboard.
 */
const amountInputMode = (decimals: AmountDecimals, allowNegative: boolean): "text" | "numeric" | "decimal" =>
  allowNegative ? "text" : decimals === 0 ? "numeric" : "decimal";
