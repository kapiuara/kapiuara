import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import { KapiuaraButton } from "../inputs/KapiuaraButton";
import { useKapiuaraField } from "../inputs/KapiuaraField";
import { KapiuaraTextarea } from "../inputs/KapiuaraTextarea";
import { assignRef, joinIds } from "../inputs/fieldLogic";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { canSubmitComment, isSubmitShortcut, draftAfterSubmit } from "./commentLogic";
import "./KapiuaraComment.css";

export type KapiuaraCommentComposerLabels = {
  /** Nombre accesible del textarea si no hay `KapiuaraField`, `aria-label` ni `aria-labelledby`. */
  label: string;
  /** Placeholder del textarea (lo pisa la prop `placeholder`). */
  placeholder: string;
  /** Texto del botón de envío. */
  submit: string;
  /** Ayuda del atajo de teclado (descripción accesible y texto bajo el control). */
  shortcut: string;
};

export const DEFAULT_COMMENT_COMPOSER_LABELS: KapiuaraCommentComposerLabels = {
  label: "Comentario",
  placeholder: "Escribe un comentario…",
  submit: "Comentar",
  shortcut: "Ctrl o ⌘ + Enter para enviar"
};

type OwnKeys = "value" | "defaultValue" | "onChange" | "onSubmit" | "children" | "className" | "style";

/**
 * Los atributos nativos (`name`, `id`, `rows`, `maxLength`, `onBlur`, `aria-*`…) van al `<textarea>`;
 * `className` y `style` van al contenedor.
 */
export type KapiuaraCommentComposerProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, OwnKeys> & {
  /** Texto (controlado). */
  value?: string | undefined;
  /** Texto inicial (no controlado). */
  defaultValue?: string | undefined;
  /** Cambio del texto, ya como string. */
  onChange?: ((text: string) => void) | undefined;
  /**
   * Envío (botón o Ctrl/Cmd+Enter) con el texto recortado. No controlado, el compositor se vacía después;
   * si devuelve una promesa, queda ocupado mientras corre y se vacía solo si resuelve (si rechaza, el
   * borrador se conserva para reintentar).
   */
  onSubmit: (text: string) => void | PromiseLike<unknown>;
  /** Enviando: bloquea el envío y marca el botón `aria-busy`. */
  loading?: boolean | undefined;
  /** Marca el textarea `aria-invalid` (o lo toma del `KapiuaraField`). */
  invalid?: boolean | undefined;
  /** Marca el textarea obligatorio (o lo toma del `KapiuaraField`). */
  required?: boolean | undefined;
  /** Clase extra del contenedor. */
  className?: string | undefined;
  /** Estilos en línea del contenedor. */
  style?: CSSProperties | undefined;
  /** Textos fijos (clave `commentComposer`). */
  labels?: KapiuaraLabelsOverride<KapiuaraCommentComposerLabels> | undefined;
  /** Ref al `<textarea>`. */
  ref?: Ref<HTMLTextAreaElement>;
};

/**
 * Compositor de comentarios: textarea que crece con el texto + botón de envío. Ctrl/Cmd+Enter envía,
 * Enter solo hace salto de línea; el botón queda deshabilitado mientras no haya texto.
 */
/** Promesa o cualquier thenable (otra realm, librerías de deferreds). */
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as { then?: unknown } | null)?.then === "function";

export const KapiuaraCommentComposer = ({
  value: valueProp,
  defaultValue = "",
  onChange,
  onSubmit,
  loading = false,
  invalid,
  required,
  disabled,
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
}: KapiuaraCommentComposerProps) => {
  const tx = useLabels("commentComposer", DEFAULT_COMMENT_COMPOSER_LABELS, labels);
  const field = useKapiuaraField();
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
    if (e.defaultPrevented || !isSubmitShortcut({ ...e, isComposing: e.nativeEvent.isComposing })) return;
    e.preventDefault();
    submit();
  };

  // Sin etiqueta propia ni de un KapiuaraField, el textarea se nombra con `labels.label`.
  const named = ariaLabel !== undefined || ariaLabelledBy !== undefined || field !== null;

  return (
    <div className={joinClasses("kapiuara-composer", className)} style={style}>
      <KapiuaraTextarea
        {...rest}
        ref={(el) => {
          boxRef.current = el;
          assignRef(ref, el);
        }}
        className="kapiuara-composer__input"
        autosize
        maxRows={8}
        rows={2}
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
      <div className="kapiuara-composer__foot">
        <span id={hintId} className="kapiuara-composer__hint">
          {tx.shortcut}
        </span>
        <KapiuaraButton
          variant="primary"
          size="sm"
          disabled={!canSubmit}
          aria-busy={busy || undefined}
          onClick={submit}
        >
          {tx.submit}
        </KapiuaraButton>
      </div>
    </div>
  );
};
