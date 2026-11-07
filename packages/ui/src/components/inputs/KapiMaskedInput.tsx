import { useCallback, useRef, useState, type ChangeEvent, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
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
  /**
   * Nombre para formularios nativos: un `<input type="hidden">` con el valor CRUDO (los dígitos, o
   * el número en el caso del importe). El campo de texto no lleva `name`.
   */
  name?: string | undefined;
};

/**
 * El `<input type="hidden">` que lleva el valor al formulario, o `null` sin `name`.
 *
 * Por qué existe. El campo visible muestra el texto con máscara —`12.345.678`, `$ 1.234,50`— y
 * hasta acá ese era también el valor que viajaba, porque `name` caía en él por el passthrough
 * nativo. O sea que un `<form>` mandaba `"$ 1.234,50"` donde el servidor espera un número, en
 * silencio y sin que nada lo dijera. Es el mismo molde que ya usan `KapiSelect`, `KapiDatePicker`,
 * `KapiRating` y `KapiSegmented`: el `name` va al oculto y el campo de texto no lo lleva.
 *
 * `disabled` se espeja para que un campo deshabilitado no envíe nada, como uno nativo.
 */
const campoOculto = (name: string | undefined, value: string, disabled: boolean | undefined) =>
  name ? <input type="hidden" name={name} value={value} disabled={disabled} /> : null;

/**
 * Aplica la máscara en el `onChange` conservando la posición del cursor: cuenta los dígitos (y la coma)
 * antes del cursor y lo vuelve a poner después de la misma cantidad en el texto formateado. Escribe el
 * valor en el DOM antes del `setState`, así React no lo pisa y el cursor no salta al final.
 */
const useMaskedChange = (
  format: (raw: string) => string,
  userRef: Ref<HTMLInputElement> | undefined,
  maxDigits?: number,
  // Ref extra de `useFormReset`: va al mismo `<input>`, que es el nodo que siempre está en el
  // formulario (el oculto sólo existe con `name`, y el reset nativo limpia todo igual).
  formReset?: ((node: Element | null) => void) | undefined
) => {
  const setRef = useCallback(
    (node: HTMLInputElement | null) => {
      assignRef(userRef, node);
      formReset?.(node);
    },
    [userRef, formReset]
  );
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
  name,
  disabled,
  placeholder = "12.345.678",
  ...rest
}: KapiDniInputProps) => {
  const [raw, setDigits, , resetDigits] = useControllableState(
    value,
    () => onlyDigits(defaultValue, DNI_MAX_DIGITS),
    onValueChange
  );
  const digits = onlyDigits(raw, DNI_MAX_DIGITS);
  const { setRef, apply } = useMaskedChange(formatDni, ref, DNI_MAX_DIGITS, useFormReset(resetDigits));
  return (
    <>
      <KapiInput
        {...rest}
        ref={setRef}
        disabled={disabled}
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
      {campoOculto(name, digits, disabled)}
    </>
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
  name,
  disabled,
  placeholder = "20-12345678-9",
  ...rest
}: KapiCuitInputProps) => {
  const tx = useLabels("cuitInput", DEFAULT_CUIT_INPUT_LABELS);
  const [raw, setDigits, , resetDigits] = useControllableState(
    value,
    () => onlyDigits(defaultValue, CUIT_DIGITS),
    onValueChange && ((next: string) => onValueChange(next, isValidCuit(next)))
  );
  const digits = onlyDigits(raw, CUIT_DIGITS);
  const formReset = useFormReset(resetDigits);
  const badCheckDigit = digits.length === CUIT_DIGITS && !isValidCuit(digits);
  // El estado de afuera (`invalid` o `status`) manda; si no hay, decide el dígito verificador.
  const external = invalidProp !== undefined || status !== undefined;
  // Sólo se agrega el mensaje si ya hay KapiField propio: sumarlo cambiaría el árbol y se perdería el foco.
  const wraps = label != null || Boolean(help);
  const { setRef, apply } = useMaskedChange(formatCuit, ref, CUIT_DIGITS, formReset);
  return (
    <>
      <KapiInput
        {...rest}
        ref={setRef}
        disabled={disabled}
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
      {campoOculto(name, digits, disabled)}
    </>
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
  name,
  disabled,
  placeholder = "$ 0,00",
  ...rest
}: KapiCurrencyInputProps) => {
  const [text, setText] = useState(() => formatCurrency(value !== undefined ? value : defaultValue));
  const emitted = useRef<number | null>(parseCurrency(text));
  // El texto del PRIMER render: a eso vuelve un `reset` nativo del formulario.
  const textoInicial = useRef(text);

  // Controlado: si `value` cambia desde afuera y no coincide con lo tipeado, se reformatea (en render).
  const [synced, setSynced] = useState(value);
  if (value !== undefined && value !== synced) {
    setSynced(value);
    if (value !== parseCurrency(text)) {
      setText(formatCurrency(value));
      emitted.current = value;
    }
  }

  const formReset = useFormReset(() => {
    // Controlado: el estado es del consumidor y el componente no puede devolverlo. Es el mismo
    // guard `if (!controlled)` que `useControllableState` le da gratis a los demás controles;
    // acá hay que escribirlo a mano porque el importe usa su propio `useState` (necesita guardar
    // el TEXTO a medio tipear, no sólo el número).
    //
    // Sin este guard revertía igual: medido con un padre que pasa de 500 a 900 y después
    // resetea, el padre quedaba en 900 mientras el campo mostraba `$ 500,00` y el formulario
    // enviaba 500. Y no se reparaba nunca, porque la sincronización de abajo sólo corre cuando
    // `value` cambia.
    if (value !== undefined) return;
    setText(textoInicial.current);
    emitted.current = parseCurrency(textoInicial.current);
  });
  const { setRef, apply } = useMaskedChange(maskCurrencyInput, ref, undefined, formReset);
  // El importe crudo que viaja al formulario: un número, no `$ 1.234,50`. Vacío es cadena vacía,
  // igual que un campo nativo sin completar.
  const amount = parseCurrency(text);
  return (
    <>
      <KapiInput
        {...rest}
        ref={setRef}
        disabled={disabled}
        value={text}
        placeholder={placeholder}
        inputMode="decimal"
        autoComplete="off"
        onChange={(e) => {
          const next = apply(e, text);
          setText(next);
          const nextAmount = parseCurrency(next);
          if (nextAmount !== emitted.current) {
            emitted.current = nextAmount;
            onValueChange?.(nextAmount);
          }
          onChange?.(e);
        }}
        onBlur={(e) => {
          setText(formatCurrency(parseCurrency(text)));
          onBlur?.(e);
        }}
      />
      {campoOculto(name, amount === null ? "" : String(amount), disabled)}
    </>
  );
};
