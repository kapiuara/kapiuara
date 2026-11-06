import { useCallback, useRef, useState, type ChangeEvent, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiInput, type KapiInputProps } from "./KapiInput";
import { assignRef } from "./fieldLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import {
  caretForSignificant,
  countSignificant,
  formatCuit,
  formatCurrency,
  formatDni,
  isValidCuit,
  maskCurrencyInput,
  onlyDigits,
  parseCurrency,
  CUIT_DIGITS,
  DNI_MAX_DIGITS
} from "./maskLogic";
import { activeElementOf } from "../../hooks/ownerDocument";

/** Props comunes: las de `KapiInput` (label, help, invalid, status, size…) salvo el valor, que cada máscara tipa. */
type MaskedBaseProps = Omit<KapiInputProps, "value" | "defaultValue" | "multiline" | "type"> & {
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/**
 * Aplica la máscara en el `onChange` conservando la posición del cursor: cuenta los dígitos (y la coma)
 * antes del cursor y lo vuelve a poner después de la misma cantidad en el texto formateado. Escribe el
 * valor en el DOM antes del `setState`, así React no lo pisa y el cursor no salta al final.
 */
const useMaskedChange = (
  format: (raw: string) => string,
  userRef: Ref<HTMLInputElement> | undefined,
  maxDigits?: number
) => {
  const setRef = useCallback((node: HTMLInputElement | null) => assignRef(userRef, node), [userRef]);
  const apply = (e: ChangeEvent<HTMLInputElement>, current: string): string => {
    const el = e.target;
    const caretIn = el.selectionStart ?? el.value.length;
    // Campo lleno: un dígito de más no corre los del final, se descarta (el cursor queda donde estaba).
    if (maxDigits !== undefined && onlyDigits(el.value).length > maxDigits) {
      const back = Math.max(0, caretIn - (el.value.length - current.length));
      el.value = current;
      el.setSelectionRange(back, back);
      return current;
    }
    const significant = countSignificant(el.value, caretIn);
    const next = format(el.value);
    el.value = next;
    if (activeElementOf(el) === el) {
      const caret = caretForSignificant(next, significant);
      el.setSelectionRange(caret, caret);
    }
    return next;
  };
  return { setRef, apply };
};

export type KapiDniInputProps = MaskedBaseProps & {
  /** Dígitos del DNI (sin puntos). Controlado si viene definido. */
  value?: string | undefined;
  /** Dígitos iniciales en modo no controlado (sin `value`). */
  defaultValue?: string | undefined;
  /** Se llama con los dígitos (sin puntos) en cada cambio. */
  onValueChange?: ((digits: string) => void) | undefined;
};

/** DNI argentino con máscara `12.345.678` (7 u 8 dígitos). El valor son sólo los dígitos. */
export const KapiDniInput = ({
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  ref,
  placeholder = "12.345.678",
  ...rest
}: KapiDniInputProps) => {
  const [raw, setDigits] = useControllableState(
    value,
    () => onlyDigits(defaultValue, DNI_MAX_DIGITS),
    onValueChange
  );
  const digits = onlyDigits(raw, DNI_MAX_DIGITS);
  const { setRef, apply } = useMaskedChange(formatDni, ref, DNI_MAX_DIGITS);
  return (
    <KapiInput
      {...rest}
      ref={setRef}
      value={formatDni(digits)}
      placeholder={placeholder}
      inputMode="numeric"
      autoComplete="off"
      onChange={(e) => {
        const next = onlyDigits(apply(e, formatDni(digits)));
        if (next !== digits) setDigits(next);
        onChange?.(e);
      }}
    />
  );
};

export type KapiCuitInputProps = MaskedBaseProps & {
  /** Dígitos del CUIT/CUIL (sin guiones). Controlado si viene definido. */
  value?: string | undefined;
  /** Dígitos iniciales en modo no controlado (sin `value`). */
  defaultValue?: string | undefined;
  /** Se llama con los dígitos y si el CUIT está completo y con dígito verificador correcto. */
  onValueChange?: ((digits: string, valid: boolean) => void) | undefined;
  /** Ayuda que se muestra cuando el CUIT está completo pero el dígito verificador no cierra. Gana sobre `invalid` de la clave `cuitInput`. */
  invalidMessage?: string | undefined;
};

/** Textos del CUIT (clave `cuitInput` del provider; por instancia se pisa con `invalidMessage`, porque `labels` es el de `KapiInput`). */
export type KapiCuitInputLabels = { invalid: string };

export const DEFAULT_CUIT_INPUT_LABELS: KapiCuitInputLabels = {
  invalid: "CUIT inválido: revisa el dígito verificador"
};

/**
 * CUIT/CUIL con máscara `20-12345678-9` y validación del dígito verificador. Completo e inválido → borde
 * rojo y `aria-invalid` (salvo que `invalid` o `status` vengan de afuera); si el campo tiene label o ayuda, muestra
 * `invalidMessage`.
 */
export const KapiCuitInput = ({
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  invalidMessage,
  invalid: invalidProp,
  status,
  help,
  label,
  ref,
  placeholder = "20-12345678-9",
  ...rest
}: KapiCuitInputProps) => {
  const tx = useLabels("cuitInput", DEFAULT_CUIT_INPUT_LABELS);
  const [raw, setDigits] = useControllableState(
    value,
    () => onlyDigits(defaultValue, CUIT_DIGITS),
    onValueChange && ((next: string) => onValueChange(next, isValidCuit(next)))
  );
  const digits = onlyDigits(raw, CUIT_DIGITS);
  const badCheckDigit = digits.length === CUIT_DIGITS && !isValidCuit(digits);
  // El estado de afuera (`invalid` o `status`) manda; si no hay, decide el dígito verificador.
  const external = invalidProp !== undefined || status !== undefined;
  // Sólo se agrega el mensaje si ya hay KapiField propio: sumarlo cambiaría el árbol y se perdería el foco.
  const wraps = label != null || Boolean(help);
  const { setRef, apply } = useMaskedChange(formatCuit, ref, CUIT_DIGITS);
  return (
    <KapiInput
      {...rest}
      ref={setRef}
      label={label}
      help={wraps && badCheckDigit ? (invalidMessage ?? tx.invalid) : help}
      status={status}
      invalid={external ? invalidProp : badCheckDigit || undefined}
      value={formatCuit(digits)}
      placeholder={placeholder}
      inputMode="numeric"
      autoComplete="off"
      onChange={(e) => {
        const next = onlyDigits(apply(e, formatCuit(digits)));
        if (next !== digits) setDigits(next);
        onChange?.(e);
      }}
    />
  );
};

export type KapiCurrencyInputProps = MaskedBaseProps & {
  /** Importe. Controlado si viene definido (`null` = vacío). */
  value?: number | null | undefined;
  /** Importe inicial en modo no controlado (sin `value`); `null` = vacío. */
  defaultValue?: number | null | undefined;
  /** Se llama con el importe (`null` si está vacío) cada vez que cambia. */
  onValueChange?: ((value: number | null) => void) | undefined;
};

/**
 * Importe en pesos con formato es-AR (`$ 1.234,56`): puntos de miles automáticos y coma decimal
 * mientras se tipea; al salir del campo completa los dos decimales. El valor es un `number`.
 */
export const KapiCurrencyInput = ({
  value,
  defaultValue = null,
  onValueChange,
  onChange,
  onBlur,
  ref,
  placeholder = "$ 0,00",
  ...rest
}: KapiCurrencyInputProps) => {
  const [text, setText] = useState(() => formatCurrency(value !== undefined ? value : defaultValue));
  const emitted = useRef<number | null>(parseCurrency(text));

  // Controlado: si `value` cambia desde afuera y no coincide con lo tipeado, se reformatea (en render).
  const [synced, setSynced] = useState(value);
  if (value !== undefined && value !== synced) {
    setSynced(value);
    if (value !== parseCurrency(text)) {
      setText(formatCurrency(value));
      emitted.current = value;
    }
  }

  const { setRef, apply } = useMaskedChange(maskCurrencyInput, ref);
  return (
    <KapiInput
      {...rest}
      ref={setRef}
      value={text}
      placeholder={placeholder}
      inputMode="decimal"
      autoComplete="off"
      onChange={(e) => {
        const next = apply(e, text);
        setText(next);
        const amount = parseCurrency(next);
        if (amount !== emitted.current) {
          emitted.current = amount;
          onValueChange?.(amount);
        }
        onChange?.(e);
      }}
      onBlur={(e) => {
        setText(formatCurrency(parseCurrency(text)));
        onBlur?.(e);
      }}
    />
  );
};
