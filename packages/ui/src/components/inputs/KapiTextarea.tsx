import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  type InputEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import "./inputsExtra.css";
import { KapiField, useKapiField, type KapiFieldStatus } from "./KapiField";
import { fieldControlProps, joinIds, resolveValidation } from "./fieldLogic";
import { inputClasses } from "./KapiInput";
import { autosizeHeight, rowsToHeight } from "./textareaLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";

export type KapiTextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Marks the field invalid: red border, `aria-invalid` and the help in the error color. Wins over `status`. */
  invalid?: boolean | undefined;
  /** Non-error validation: green (`ok`) or busy (`pending`) border. The `err` value is deprecated: use `invalid`. */
  status?: KapiFieldStatus;
  /** Label. With `label` or `help` the control is wrapped in a `KapiField`. */
  label?: ReactNode;
  /** Adds the required asterisk to the label. */
  required?: boolean;
  /** Help / error message below the control (takes the color of `invalid` or `status`). */
  help?: ReactNode;
  /** Class of the wrapping `KapiField` (if any). `className` goes to the control. */
  fieldClassName?: string;
  /** Grow with the content instead of showing a scrollbar. */
  autosize?: boolean;
  /** With `autosize`: max visible rows before it scrolls (default: unlimited). */
  maxRows?: number;
  /** Ref to the `<textarea>`. */
  ref?: Ref<HTMLTextAreaElement>;
};

/** Control classes. Pure and exported: this is what gets tested (not the markup). */
export const textareaClasses = ({
  status,
  autosize = false,
  className = ""
}: {
  status?: KapiFieldStatus | undefined;
  autosize?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  inputClasses({
    status,
    className: ["kapi-textarea", autosize && "kapi-textarea--auto", className].filter(Boolean).join(" ")
  });

/**
 * Multiline text field of the design system (`.kapi-input` + `.kapi-textarea`). Works controlled or not.
 * With `autosize` it grows with its content, optionally up to `maxRows`.
 */
export const KapiTextarea = ({
  invalid: invalidProp,
  status: statusProp,
  label,
  required,
  help,
  fieldClassName,
  autosize,
  maxRows,
  className,
  id,
  rows = 3,
  onInput,
  ref,
  ...rest
}: KapiTextareaFieldProps) => {
  const field = useKapiField();
  const { invalid, status } = resolveValidation(invalidProp, statusProp);
  const wraps = label != null || Boolean(help);
  const autoId = useId();
  const controlId = id ?? (wraps ? autoId : field?.controlId);
  const helpId = help ? `${controlId}-help` : undefined;
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const resize = useCallback(() => {
    const el = innerRef.current;
    if (!el || !autosize) return;
    const cs = computedStyleOf(el);
    const px = (v: string) => parseFloat(v) || 0;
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

  // Re-measure after every render so controlled value changes are picked up too.
  useLayoutEffect(resize);

  const handleInput = (e: InputEvent<HTMLTextAreaElement>) => {
    resize();
    onInput?.(e);
  };

  const control = (
    <textarea
      {...rest}
      ref={setRefs}
      {...fieldControlProps(wraps ? null : field, {
        id: controlId,
        describedBy: joinIds(helpId, rest["aria-describedby"]),
        invalid
      })}
      rows={rows}
      required={required}
      className={textareaClasses({ status, autosize, className })}
      onInput={handleInput}
    />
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
