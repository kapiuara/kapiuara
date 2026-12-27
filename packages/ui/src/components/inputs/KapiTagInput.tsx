import {
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useFormReset } from "../../hooks/useFormReset";
import "./KapiTagInput.css";
import "./inputAutofill.css";
import { useOwnField } from "./ownField";
import {
  assignRef,
  fieldControlProps,
  focusLeaves,
  joinIds,
  resolveReadOnly,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import {
  addTags,
  hasSeparator,
  removeTagAt,
  splitDraft,
  splitTags,
  spliceText,
  type TagRejection
} from "./tagInputLogic";
import { KapiTag } from "../display/KapiTag";
import { slot } from "../slotsLogic";
import { TAG_INPUT_SLOTS } from "./tagInputSlots";
import type { KapiClassNames } from "../slotCatalog";
import { joinClasses } from "../rootProps";
import { controlSizeName, withControlSize, type KapiControlSize, type KapiSize } from "../scaleLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

/** Un paso de la escala compartida (`xs` … `xl`) o el alto mínimo en px. */
export type KapiTagInputSize = KapiControlSize;

export type KapiTagInputLabels = {
  /** Prefijo del botón × de cada etiqueta ("Quitar ana@x.com"). */
  remove: string;
  /** Mensaje al repetir una etiqueta (va seguido de la etiqueta). */
  duplicate: string;
  /** Mensaje al llegar a `maxTags` (va seguido del tope). */
  max: string;
};

export const DEFAULT_TAG_INPUT_LABELS: KapiTagInputLabels = {
  remove: "Quitar",
  duplicate: "Ya está en la lista:",
  max: "Llegaste al máximo de"
};

/** Lo que va al `<input>` de texto y no al contenedor. */
type InputOwnedKeys = "id" | "aria-label" | "aria-labelledby" | "aria-describedby";

/**
 * Atributos nativos (`className`, `style`, `data-*`…) van al contenedor; `id` y los `aria-*` de nombre y
 * descripción van al `<input>` de texto (el enfocable, el que nombra el `KapiField`).
 */
export type KapiTagInputProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "onBlur" | "defaultValue" | InputOwnedKeys
> & {
  /** Controlado: etiquetas actuales. */
  value?: readonly string[] | undefined;
  /** Etiquetas iniciales cuando no es controlado. */
  defaultValue?: readonly string[] | undefined;
  /** Nueva lista de etiquetas. */
  onChange?: ((values: string[]) => void) | undefined;
  /**
   * Mensaje de error si el texto no sirve como etiqueta; `null` si sirve. Sólo un mensaje no vacío rechaza
   * (`""` cuenta como válido). Una inválida no se agrega.
   */
  validate?: ((tag: string) => string | null) | undefined;
  /** Tope de etiquetas. */
  maxTags?: number | undefined;
  /** Deja repetir etiquetas. Default `false`. */
  allowDuplicates?: boolean | undefined;
  /** Al comparar duplicados, distingue mayúsculas. Default `false`. */
  caseSensitive?: boolean | undefined;
  /** Texto de ejemplo; se oculta cuando ya hay etiquetas. */
  placeholder?: string | undefined;
  /** Deshabilita el control entero (texto y etiquetas). */
  disabled?: boolean | undefined;
  /** Escala compartida con inputs y selects: `xs` … `xl`, o el alto mínimo en px. Default `md`. */
  size?: KapiTagInputSize | undefined;
  /** Con `name`, cada etiqueta viaja en el form como un `<input type="hidden">` con ese nombre. */
  name?: string | undefined;
  /** `id` del `<input>` de texto. */
  id?: string | undefined;
  /** Marca el control inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Marca el control obligatorio (`aria-required`). Sin la prop, lo toma del `KapiField`. */
  required?: boolean | undefined;
  /** Etiqueta del campo: con `label` o `help` el control se envuelve en un `KapiField`, como `KapiInput`. */
  label?: ReactNode | undefined;
  /** Ayuda / mensaje de error bajo el control (lo envuelve en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al contenedor. */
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
  /**
   * Solo lectura: el texto se enfoca y las etiquetas se ven y se copian, pero no se agregan ni se quitan.
   * Sin la prop, lo toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Nombre accesible del `<input>` de texto. */
  "aria-label"?: string | undefined;
  /** `id` del elemento que nombra al `<input>` de texto. */
  "aria-labelledby"?: string | undefined;
  /** `id` del elemento que describe al `<input>` de texto (se suma al del mensaje de error propio). */
  "aria-describedby"?: string | undefined;
  /** Se dispara cuando el foco sale de todo el control (ir del texto a un × no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /** Ref al `<input>` de texto. */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Textos fijos (clave `tagInput`). */
  labels?: KapiLabelsOverride<KapiTagInputLabels> | undefined;
  /** Clases por parte: `classNames={{ item: "mi-tag" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiTagInputClassNames | undefined;
};

/** Partes de `KapiTagInput` que acepta `classNames`. */
export type KapiTagInputClassNames = KapiClassNames<"tagInput">;

/** Clases del contenedor. Pura y exportada para testear. */
export const tagInputClasses = ({
  size = "md",
  invalid,
  disabled,
  readOnly,
  className
}: {
  size?: KapiTagInputSize | undefined;
  invalid?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  className?: string | undefined;
}): string =>
  joinClasses(
    "kapi-taginput",
    `kapi-taginput--${controlSizeName(size)}`,
    invalid && "kapi-taginput--err",
    disabled && "kapi-taginput--disabled",
    readOnly && "kapi-taginput--readonly",
    className
  );

/**
 * Campo de varios valores de texto (correos, códigos): cada valor queda como una etiqueta. Se confirma con
 * Enter, coma, pegando una lista (separada por comas o renglones) o al salir del control; Retroceso con el
 * texto vacío quita la última. `validate`, `maxTags` y los duplicados rechazan con un mensaje y dejan el
 * texto para corregirlo.
 */
export function KapiTagInput(props: KapiTagInputProps) {
  const {
    value,
    defaultValue = [],
    onChange,
    validate,
    maxTags,
    allowDuplicates,
    caseSensitive,
    placeholder,
    disabled = false,
    size = "md",
    name,
    id,
    invalid,
    required,
    label,
    help,
    error: errorProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    readOnly: readOnlyProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    onBlur,
    ref,
    labels,
    className,
    classNames,
    onClick,
    ...rest
  } = props;
  const tx = useLabels("tagInput", DEFAULT_TAG_INPUT_LABELS, labels);
  const own = useOwnField({
    id,
    label,
    help,
    error: errorProp,
    required,
    invalid,
    readOnly: readOnlyProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
  });
  const field = own.field;
  const readOnly = resolveReadOnly(readOnlyProp, field);
  const errorId = useId();
  const [values, setValues, , resetValues] = useControllableState<readonly string[], string[]>(
    value,
    defaultValue,
    onChange
  );
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const rootWithReset = useMergedRefs<HTMLDivElement>(rootRef, useFormReset(resetValues));
  const inputRef = useRef<HTMLInputElement | null>(null);

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref]
  );

  const messageFor = (r: TagRejection): string =>
    r.reason === "invalid"
      ? r.message
      : r.reason === "duplicate"
        ? `${tx.duplicate} ${r.tag}`
        : `${tx.max} ${maxTags}`;

  /** Suma candidatos; los rechazados vuelven al texto (antes de `tail`) con el mensaje del primero. */
  const commit = (candidates: string[], tail = "") => {
    const { values: next, rejected } = addTags(values, candidates, {
      validate,
      maxTags,
      allowDuplicates,
      caseSensitive
    });
    if (next.length !== values.length) setValues(next);
    setError(rejected[0] ? messageFor(rejected[0]) : null);
    setDraft([...rejected.map((r) => r.tag), tail].filter(Boolean).join(", "));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value;
    setError(null);
    if (!hasSeparator(text)) {
      setDraft(text);
      return;
    }
    const { complete, tail } = splitDraft(text);
    commit(complete, tail);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter while an IME composes confirms the composed text; it is not "add the tag".
    if (disabled || readOnly || event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && draft.trim()) {
      event.preventDefault();
      commit(splitTags(draft));
    } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
      event.preventDefault();
      setError(null);
      setValues(removeTagAt(values, values.length - 1));
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const pasted = event.clipboardData.getData("text");
    if (!hasSeparator(pasted)) return;
    event.preventDefault();
    const el = event.currentTarget;
    const full = spliceText(
      draft,
      el.selectionStart ?? draft.length,
      el.selectionEnd ?? draft.length,
      pasted
    );
    commit(splitTags(full));
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!focusLeaves(event.relatedTarget, rootRef.current)) return;
    if (draft.trim() && !readOnly) commit(splitTags(draft));
    onBlur?.(event);
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || disabled) return;
    const target = event.target as HTMLElement;
    if (!target.closest("button, input")) inputRef.current?.focus();
  };

  const remove = (index: number) => {
    setError(null);
    setValues(removeTagAt(values, index));
    inputRef.current?.focus();
  };

  const isInvalid = error !== null || (invalid ?? field?.invalid ?? false);

  return own.wrap(
    <div
      {...rest}
      style={withControlSize(size, rest.style)}
      ref={rootWithReset}
      className={tagInputClasses({ size, invalid: isInvalid, disabled, readOnly, className })}
      onClick={handleClick}
      onBlur={handleBlur}
    >
      <div {...slot(TAG_INPUT_SLOTS, "box", classNames)}>
        {values.length > 0 && (
          <ul {...slot(TAG_INPUT_SLOTS, "tags", classNames)}>
            {values.map((tag, i) => (
              <li key={`${i}-${tag}`} {...slot(TAG_INPUT_SLOTS, "item", classNames)}>
                <KapiTag
                  tone="primary"
                  size={size === "xs" || size === "sm" ? size : "md"}
                  onRemove={disabled || readOnly ? undefined : () => remove(i)}
                  removeLabel={`${tx.remove} ${tag}`}
                >
                  {tag}
                </KapiTag>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={setInputRef}
          type="text"
          {...slot(TAG_INPUT_SLOTS, "input", classNames)}
          {...fieldControlProps(field, {
            id,
            describedBy: joinIds(error !== null && errorId, ariaDescribedBy),
            invalid: isInvalid,
            required
          })}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          placeholder={values.length ? undefined : placeholder}
          value={draft}
          disabled={disabled}
          readOnly={readOnly || undefined}
          enterKeyHint="enter"
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
        />
      </div>
      {error !== null && (
        <span id={errorId} {...slot(TAG_INPUT_SLOTS, "error", classNames)} role="alert">
          {error}
        </span>
      )}
      {name && values.map((tag, i) => <input key={`${i}-${tag}`} type="hidden" name={name} value={tag} />)}
    </div>
  );
}
