import {
  useRef,
  type ClipboardEvent,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { PIN_INPUT_SLOTS } from "./pinInputSlots";
import type { KapiClassNames } from "../slotCatalog";
import { fieldControlProps, type KapiFieldStatus, type KapiFieldHelpPosition } from "./fieldLogic";
import { useOwnField } from "./ownField";
import {
  joinPin,
  pinAfterBackspace,
  pinAfterInput,
  pinAfterPaste,
  splitPin,
  type KapiPinInputType
} from "./pinInputLogic";
import "./KapiPinInput.css";
import "./inputAutofill.css";
import type { KapiSize } from "../scaleLogic";

export type KapiPinInputLabels = {
  /** Nombre de cada caja. `{n}` es el número de caja y `{total}`, cuántas hay. */
  digit: string;
};

export const DEFAULT_PIN_INPUT_LABELS: KapiPinInputLabels = {
  digit: "Dígito {n} de {total}"
};

/** Partes de `KapiPinInput` que acepta `classNames`. */
export type KapiPinInputClassNames = KapiClassNames<"pinInput">;

export type KapiPinInputProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "onBlur" | "defaultValue" | "children"
> & {
  /** `ref` a la PRIMERA caja, que es la que enfoca el campo. */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Cuántas cajas. @default 6 */
  length?: number | undefined;
  /** Qué acepta cada caja. @default "numeric" */
  type?: KapiPinInputType | undefined;
  /** El código. Controlado. */
  value?: string | undefined;
  /** El código inicial, sin controlar. */
  defaultValue?: string | undefined;
  /** Avisa el código completo (las cajas unidas, sin los huecos). */
  onChange?: ((value: string) => void) | undefined;
  /** Avisa cuando se llenaron todas las cajas: el momento de enviar sin que aprieten un botón. */
  onComplete?: ((value: string) => void) | undefined;
  /**
   * Oculta los caracteres, como una contraseña. Para un código que llega por SMS no va: verlo es
   * parte de poder tipearlo bien.
   */
  mask?: boolean | undefined;
  /**
   * Deja que el teléfono ofrezca el código del SMS (`autocomplete="one-time-code"`). Va en la
   * PRIMERA caja nada más, que es como lo espera el navegador; el reparto a las demás lo hace solo.
   * @default true
   */
  oneTimeCode?: boolean | undefined;
  /** Etiqueta del grupo. Con `label` o `help` se envuelve solo en un `KapiField`. */
  label?: ReactNode | undefined;
  /** Pista bajo las cajas. */
  help?: ReactNode | undefined;
  /** El motivo por el que está mal: reemplaza a `help` y lo marca inválido. Ver `KapiFieldProps`. */
  error?: ReactNode | undefined;
  /** Marca el grupo inválido. Sin esto, lo toma del `KapiField` que lo envuelve. */
  invalid?: boolean | undefined;
  /** Validación que no es error: `ok` o `pending`. */
  status?: KapiFieldStatus | undefined;
  /** Obligatorio. */
  required?: boolean | undefined;
  /** No se edita, pero se lee y se copia. */
  readOnly?: boolean | undefined;
  /** Deshabilitado. */
  disabled?: boolean | undefined;
  /** Enfoca la primera caja al montar. */
  autoFocus?: boolean | undefined;
  /**
   * Dónde quedan las cajas en el ancho del campo: al inicio, centradas (una pantalla de código de
   * verificación) o al final. Escribe `--kapi-pin-justify`, que una app también puede fijar en un
   * ancestro sin la prop.
   * @default "start"
   */
  align?: "start" | "center" | "end" | undefined;
  /** Para el envío nativo del `<form>`: emite un `<input type="hidden">` con el código. */
  name?: string | undefined;
  /** Se llama cuando el foco sale del grupo entero (moverse entre cajas no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /** Clase del contenedor del campo. */
  fieldClassName?: string | undefined;
  /**
   * Dónde va la ayuda del campo propio: `below` bajo el control, `above` entre la etiqueta y el
   * control. El mensaje de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la etiqueta, en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * Con `false` el mensaje de `error` no lleva `role="alert"`: sigue atado al control por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Clases por parte: `classNames={{ box: "mi-caja" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiPinInputClassNames | undefined;
  /** Textos propios. */
  labels?: KapiLabelsOverride<KapiPinInputLabels> | undefined;
};

/**
 * Un código en cajas, una por carácter: el segundo factor, el código del SMS, un PIN.
 *
 * NOMBRA CADA CAJA, y es el motivo por el que existe en vez de componerse a mano: seis `<input>`
 * seguidos se anuncian como seis campos idénticos, así que cada uno lleva «Dígito 3 de 6» y el
 * grupo entero lleva la etiqueta. Eso, el pegado desde cualquier caja y el Backspace que retrocede
 * son justamente lo que cada app termina reescribiendo —y a veces olvidando— cuando compone esto
 * con inputs sueltos.
 */
export function KapiPinInput({
  ref,
  classNames,
  length = 6,
  type = "numeric",
  value: valueProp,
  defaultValue,
  onChange,
  onComplete,
  mask,
  oneTimeCode = true,
  label,
  help,
  error,
  invalid,
  status,
  required,
  readOnly,
  disabled,
  autoFocus,
  align = "start",
  name,
  onBlur,
  fieldClassName,
  helpPosition,
  labelSize,
  errorAnnounce,
  className,
  id,
  labels,
  ...rest
}: KapiPinInputProps) {
  const tx = useLabels("pinInput", DEFAULT_PIN_INPUT_LABELS, labels);
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid,
    status,
    readOnly,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce
  });
  const [value, setValue] = useControllableState(valueProp, defaultValue ?? "", onChange);
  const cajas = useRef<(HTMLInputElement | null)[]>([]);
  const primera = useMergedRefs<HTMLInputElement>(ref, (el: HTMLInputElement | null) => {
    cajas.current[0] = el;
  });
  const boxes = splitPin(value, length);

  const aplicar = ({ boxes: next, focus }: { boxes: readonly string[]; focus: number }) => {
    const unido = joinPin(next);
    setValue(unido);
    cajas.current[focus]?.focus();
    cajas.current[focus]?.select();
    if (unido.length === length) onComplete?.(unido);
  };

  const teclas = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (readOnly || disabled) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      aplicar(pinAfterBackspace(boxes, i));
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      cajas.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < length - 1) {
      e.preventDefault();
      cajas.current[i + 1]?.focus();
    }
  };

  const pegar = (i: number) => (e: ClipboardEvent<HTMLInputElement>) => {
    if (readOnly || disabled) return;
    e.preventDefault();
    aplicar(pinAfterPaste(boxes, i, e.clipboardData.getData("text"), type));
  };

  const a11y = fieldControlProps(own.field, { id, required, invalid, labelable: false });

  return own.wrap(
    <div
      {...rest}
      {...slot(
        PIN_INPUT_SLOTS,
        "root",
        classNames,
        // `start` no lleva modificador: es el comportamiento de siempre, y así una
        // `--kapi-pin-justify` puesta en un ancestro sigue llegando.
        joinClasses(align === "start" ? undefined : `kapi-pin--${align}`, className)
      )}
      role="group"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlur?.(e);
      }}
      {...a11y}
    >
      {boxes.map((ch, i) => (
        <input
          key={i}
          ref={
            i === 0
              ? primera
              : (el) => {
                  cajas.current[i] = el;
                }
          }
          {...slot(PIN_INPUT_SLOTS, "box", classNames)}
          // `inputMode` saca el teclado numérico en el teléfono; `type` sigue siendo texto para no
          // heredar las flechas ni el scroll del `number`, que acá no tienen sentido.
          type={mask ? "password" : "text"}
          inputMode={type === "numeric" ? "numeric" : "text"}
          autoComplete={oneTimeCode && i === 0 ? "one-time-code" : "off"}
          aria-label={tx.digit.replace("{n}", String(i + 1)).replace("{total}", String(length))}
          aria-invalid={a11y["aria-invalid"]}
          value={ch}
          readOnly={readOnly}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          onPaste={pegar(i)}
          onKeyDown={teclas(i)}
          onChange={(e) => aplicar(pinAfterInput(boxes, i, e.target.value, type))}
          onFocus={(e) => e.currentTarget.select()}
        />
      ))}
      {name && <input type="hidden" name={name} value={disabled ? "" : value} />}
    </div>
  );
}
