import { Send } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import {
  canSubmitComment,
  draftAfterSubmit,
  isSubmitShortcut,
  type KapiSubmitShortcut
} from "../display/commentLogic";
import { useKapiField } from "../inputs/KapiField";
import { KapiIconButton } from "../inputs/KapiIconButton";
import { KapiTextarea } from "../inputs/KapiTextarea";
import { assignRef, joinIds } from "../inputs/fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import "./chat.css";

export type KapiComposerLabels = {
  /** Nombre accesible del textarea si no hay `KapiField`, `aria-label` ni `aria-labelledby`. */
  label: string;
  /** Placeholder del textarea (lo pisa la prop `placeholder`). */
  placeholder: string;
  /** Nombre accesible del botón de envío. */
  send: string;
  /** Pista del atajo de teclado, como descripción accesible del campo (no se dibuja). */
  shortcut: string;
};

export const DEFAULT_COMPOSER_LABELS: KapiComposerLabels = {
  label: "Mensaje",
  placeholder: "Escribe un mensaje…",
  send: "Enviar",
  shortcut: "Enter envía, Shift + Enter hace un salto de línea"
};

type OwnKeys = "value" | "defaultValue" | "onChange" | "onSubmit" | "children" | "className" | "style";

/**
 * Los atributos nativos (`name`, `id`, `rows`, `maxLength`, `onBlur`, `aria-*`…) van al `<textarea>`;
 * `className` y `style` van a la barra.
 */
export type KapiComposerProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, OwnKeys> & {
  /** Texto (controlado). */
  value?: string | undefined;
  /** Texto inicial (no controlado). */
  defaultValue?: string | undefined;
  /** Cambio del texto, ya como string. */
  onChange?: ((text: string) => void) | undefined;
  /**
   * Envío (botón o atajo) con el texto recortado. No controlado, el campo se vacía después; si devuelve una
   * promesa, queda ocupado mientras corre y se vacía solo si resuelve (si rechaza, el borrador se conserva).
   */
  onSubmit: (text: string) => void | PromiseLike<unknown>;
  /** Tecla que envía: `"enter"` (Shift+Enter salta de línea) o `"modifier"` (Ctrl/Cmd+Enter). @default "enter" */
  submitOn?: KapiSubmitShortcut | undefined;
  /** Enviando: bloquea el envío y marca el botón `aria-busy`. */
  loading?: boolean | undefined;
  /** Marca el textarea `aria-invalid` (o lo toma del `KapiField`). */
  invalid?: boolean | undefined;
  /** Acciones antes del campo (adjuntar, emoji), alineadas al fondo de la barra. */
  leading?: ReactNode;
  /** Acciones después del campo y antes de Enviar, alineadas al fondo de la barra. */
  trailing?: ReactNode;
  /** Filas visibles antes de que el campo scrollee. @default 6 */
  maxRows?: number | undefined;
  /** Clase extra de la barra. */
  className?: string | undefined;
  /** Estilos en línea de la barra. */
  style?: CSSProperties | undefined;
  /** Textos fijos (clave `composer`). */
  labels?: KapiLabelsOverride<KapiComposerLabels> | undefined;
  /** Ref al `<textarea>`. */
  ref?: Ref<HTMLTextAreaElement>;
};

/** Promesa o cualquier thenable (otra realm, librerías de deferreds). */
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as { then?: unknown } | null)?.then === "function";

/**
 * Campo de escritura de un chat: una barra al pie del hilo con un textarea que crece, acciones a los lados
 * y un botón de envío. Enter envía y Shift+Enter hace salto de línea (`submitOn="modifier"` invierte el
 * contrato: Ctrl/Cmd+Enter envía). Comparte la lógica de envío con `KapiCommentComposer`.
 */
export const KapiComposer = ({
  value: valueProp,
  defaultValue = "",
  onChange,
  onSubmit,
  submitOn = "enter",
  loading = false,
  invalid,
  required,
  disabled,
  leading,
  trailing,
  maxRows = 6,
  rows = 1,
  className,
  style,
  labels,
  ref,
  placeholder,
  onKeyDown,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: KapiComposerProps) => {
  const tx = useLabels("composer", DEFAULT_COMPOSER_LABELS, labels);
  const field = useKapiField();
  const [inner, setInner] = useState(defaultValue);
  const text = valueProp ?? inner;
  const hintId = useId();
  const boxRef = useRef<HTMLTextAreaElement | null>(null);
  const [pending, setPending] = useState(false);
  const busy = loading || pending;
  const canSubmit = canSubmitComment(text, { disabled, loading: busy });

  const setText = (next: string) => {
    if (valueProp === undefined) setInner(next);
    onChange?.(next);
  };

  const submit = () => {
    if (!canSubmit) return;
    const sent = text.trim();
    const result = onSubmit(sent);
    boxRef.current?.focus();
    if (!isThenable(result)) {
      if (valueProp === undefined) setInner("");
      return;
    }
    setPending(true);
    // Al resolver se quita lo enviado: lo escrito mientras tanto se conserva sin repetir lo ya publicado.
    Promise.resolve(result)
      .then(
        () => {
          if (valueProp === undefined) setInner((prev) => draftAfterSubmit(prev, sent));
        },
        // El error lo maneja quien envía (toast, alerta); acá solo se conserva el borrador.
        (reason: unknown) => console.error(reason)
      )
      .finally(() => setPending(false));
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (
      e.defaultPrevented ||
      !isSubmitShortcut(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          shiftKey: e.shiftKey,
          isComposing: e.nativeEvent.isComposing
        },
        submitOn
      )
    ) {
      return;
    }
    e.preventDefault();
    submit();
  };

  // Sin etiqueta propia ni de un KapiField, el textarea se nombra con `labels.label`.
  const named = ariaLabel !== undefined || ariaLabelledBy !== undefined || field !== null;

  return (
    <div className={joinClasses("kapi-chatcomposer", className)} style={style}>
      {leading != null && <div className="kapi-chatcomposer__side">{leading}</div>}
      <KapiTextarea
        {...rest}
        ref={(el) => {
          boxRef.current = el;
          assignRef(ref, el);
        }}
        className="kapi-chatcomposer__input"
        autosize
        maxRows={maxRows}
        rows={rows}
        value={text}
        disabled={disabled}
        placeholder={placeholder ?? tx.placeholder}
        aria-label={named ? ariaLabel : tx.label}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={joinIds(ariaDescribedBy, hintId)}
        {...(required !== undefined ? { required } : {})}
        {...(invalid ? { status: "err" as const } : {})}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <span id={hintId} className="kapi-sr-only">
        {tx.shortcut}
      </span>
      {trailing != null && <div className="kapi-chatcomposer__side">{trailing}</div>}
      <KapiIconButton
        className="kapi-chatcomposer__send"
        icon={<Send size={18} aria-hidden="true" />}
        aria-label={tx.send}
        disabled={!canSubmit}
        aria-busy={busy || undefined}
        onClick={submit}
      />
    </div>
  );
};
