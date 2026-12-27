import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type InputEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import "./KapiTextarea.css";
import "./inputAutofill.css";
import type { KapiFieldStatus, KapiFieldVisualStatus } from "./KapiField";
import { useOwnField } from "./ownField";
import { fieldControlProps, joinIds, resolveFieldMessage, type KapiFieldHelpPosition } from "./fieldLogic";
import { inputClasses } from "./KapiInput";
import { autosizeHeight, rowsToHeight } from "./textareaLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";
import { rafThrottle } from "../../hooks/rafThrottle";
import type { KapiSize } from "../scaleLogic";

export type KapiTextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Marks the field invalid: red border, `aria-invalid` and the help in the error color. Wins over `status`. */
  invalid?: boolean | undefined;
  /** Non-error validation: green (`ok`) or busy (`pending`) border. To flag an error use `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Label. With `label` or `help` the control is wrapped in a `KapiField`. */
  label?: ReactNode;
  /** Adds the required asterisk to the label. */
  required?: boolean | undefined;
  /** Help / error message below the control (takes the color of `invalid` or `status`). */
  help?: ReactNode;
  /**
   * Why the field is wrong. Replaces `help` and marks the field invalid (red, icon and `role="alert"`).
   * This is what form libraries hand you: a message, not a boolean. An error React does not paint
   * (`true`, `""`, `null`) marks nothing. Wins over `invalid` and `status`.
   */
  error?: ReactNode | undefined;
  /** Class of the wrapping `KapiField` (if any). `className` goes to the control. */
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
  /** Grow with the content instead of showing a scrollbar. */
  autosize?: boolean | undefined;
  /** Letra monoespaciada, para valores que se leen carácter por carácter (un JSON, una expresión). */
  mono?: boolean | undefined;
  /** With `autosize`: max visible rows before it scrolls (default: unlimited). */
  maxRows?: number | undefined;
  /** Ref to the `<textarea>`. */
  ref?: Ref<HTMLTextAreaElement> | undefined;
};

/** Control classes. Pure and exported: this is what gets tested (not the markup). */
export const textareaClasses = ({
  status,
  autosize = false,
  mono = false,
  className = ""
}: {
  status?: KapiFieldVisualStatus | undefined;
  autosize?: boolean | undefined;
  mono?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  inputClasses({
    status,
    mono,
    className: ["kapi-textarea", autosize && "kapi-textarea--auto", className].filter(Boolean).join(" ")
  });

/**
 * Multiline text field of the design system (`.kapi-input` + `.kapi-textarea`). Works controlled or not.
 * With `autosize` it grows with its content, optionally up to `maxRows`.
 */
export const KapiTextarea = (props: KapiTextareaFieldProps) => {
  const {
    invalid: invalidProp,
    status: statusProp,
    label,
    required,
    help,
    error,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    autosize,
    mono,
    maxRows,
    className,
    id,
    rows = 3,
    onInput,
    ref,
    ...rest
  } = props;
  const { invalid, status } = resolveFieldMessage(error, help, invalidProp, statusProp);
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid: invalidProp,
    status: statusProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
  });
  const { controlId, helpId } = own;
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  /* Ancho de contenido de la última medida (el mismo que da `contentRect.width`): la primera
     notificación del ResizeObserver lo compara para no medir dos veces al montar. Montado oculto (`display:none`, p. ej. un KapiModal antes de
     `showModal()`) queda en 0, así la primera notificación con ancho real mide. */
  const measuredWidth = useRef<number | null>(null);
  const resize = useCallback(() => {
    const el = innerRef.current;
    if (!el || !autosize) return;
    const cs = computedStyleOf(el);
    const px = (v: string) => parseFloat(v) || 0;
    measuredWidth.current = Math.max(0, el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight));
    const lineHeight = px(cs.lineHeight) || px(cs.fontSize) * 1.5;
    const borders = px(cs.borderTopWidth) + px(cs.borderBottomWidth);
    const chrome = px(cs.paddingTop) + px(cs.paddingBottom) + borders;
    el.style.height = "auto";
    const { height, overflowing } = autosizeHeight(el.scrollHeight + borders, {
      minHeight: rowsToHeight(rows, lineHeight, chrome),
      maxHeight: maxRows ? rowsToHeight(maxRows, lineHeight, chrome) : undefined
    });
    el.style.height = `${height}px`;
    el.style.overflowY = overflowing ? "auto" : "hidden";
  }, [autosize, maxRows, rows]);

  /* Se mide solo cuando puede cambiar el alto: al montar, con el valor controlado o las filas
     (este efecto), al escribir (`onInput`) y al cambiar el ancho (ResizeObserver, abajo). Un
     re-render del padre que no toca nada de eso no lee el layout. */
  const value = rest.value;
  useLayoutEffect(() => {
    resize();
  }, [resize, value]);

  const resizeRef = useRef(resize);
  resizeRef.current = resize;
  useEffect(() => {
    const el = innerRef.current;
    if (!el || !autosize || typeof ResizeObserver === "undefined") return undefined;
    /* El ancho cambia el reflujo del texto; el alto lo pone el propio autosize, así que se ignora.
       La primera notificación mide solo si el ancho difiere del de la medida al montar (menos de 1px
       no cuenta: `clientWidth` viene redondeado); las siguientes, si cambia el ancho. */
    let lastWidth: number | null = null;
    const run = rafThrottle(() => resizeRef.current());
    const ro = new ResizeObserver((entries) => {
      const width = entries[entries.length - 1]?.contentRect.width;
      if (width === undefined || width === lastWidth) return;
      const first = lastWidth === null;
      lastWidth = width;
      const mounted = measuredWidth.current;
      if (first && mounted !== null && Math.abs(width - mounted) < 1) return;
      run();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      run.cancel();
    };
  }, [autosize]);

  const handleInput = (e: InputEvent<HTMLTextAreaElement>) => {
    resize();
    onInput?.(e);
  };

  const control = (
    <textarea
      {...rest}
      ref={setRefs}
      {...fieldControlProps(own.outer, {
        id: controlId,
        describedBy: joinIds(helpId, rest["aria-describedby"]),
        invalid
      })}
      rows={rows}
      required={required}
      className={textareaClasses({ status, autosize, mono, className })}
      onInput={handleInput}
    />
  );

  return own.wrap(control);
};
