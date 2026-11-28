import {
  useId,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import { KapiButton } from "../inputs/KapiButton";
import { useKapiField } from "../inputs/KapiField";
import { KapiTextarea } from "../inputs/KapiTextarea";
import { assignRef, joinIds } from "../inputs/fieldLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useSubmitDraft } from "../../hooks/useSubmitDraft";
import { isSubmitShortcut } from "./commentLogic";
import "./KapiComment.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { COMMENT_COMPOSER_SLOTS } from "./commentComposerSlots";

/** Partes de `KapiCommentComposer` que acepta `classNames` (`root`, `input`, `foot`, `hint`). */
export type KapiCommentComposerClassNames = KapiClassNames<"commentComposer">;

export type KapiCommentComposerLabels = {
  /** Nombre accesible del textarea si no hay `KapiField`, `aria-label` ni `aria-labelledby`. */
  label: string;
  /** Placeholder del textarea (lo pisa la prop `placeholder`). */
  placeholder: string;
  /** Texto del botón de envío. */
  submit: string;
  /** Ayuda del atajo de teclado (descripción accesible y texto bajo el control). */
  shortcut: string;
};

export const DEFAULT_COMMENT_COMPOSER_LABELS: KapiCommentComposerLabels = {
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
export type KapiCommentComposerProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, OwnKeys> & {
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
  /** Marca el textarea `aria-invalid` (o lo toma del `KapiField`). */
  invalid?: boolean | undefined;
  /** Marca el textarea obligatorio (o lo toma del `KapiField`). */
  required?: boolean | undefined;
  /** Clase extra del contenedor. */
  className?: string | undefined;
  /** Estilos en línea del contenedor. */
  style?: CSSProperties | undefined;
  /** Textos fijos (clave `commentComposer`). */
  labels?: KapiLabelsOverride<KapiCommentComposerLabels> | undefined;
  /** Ref al `<textarea>`. */
  ref?: Ref<HTMLTextAreaElement> | undefined;
  /** Clases por parte (`root`, `input`, `foot`, `hint`). Se suman a las propias. */
  classNames?: KapiCommentComposerClassNames | undefined;
};

/**
 * Compositor de comentarios: textarea que crece con el texto + botón de envío. Ctrl/Cmd+Enter envía,
 * Enter solo hace salto de línea; el botón queda deshabilitado mientras no haya texto.
 */
export const KapiCommentComposer = ({
  value: valueProp,
  defaultValue,
  onChange,
  onSubmit,
  loading = false,
  invalid,
  required,
  disabled,
  className,
  classNames,
  style,
  labels,
  ref,
  placeholder,
  onKeyDown,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: KapiCommentComposerProps) => {
  const tx = useLabels("commentComposer", DEFAULT_COMMENT_COMPOSER_LABELS, labels);
  const field = useKapiField();
  const hintId = useId();
  const { text, setText, submit, busy, canSubmit, boxRef } = useSubmitDraft({
    value: valueProp,
    defaultValue,
    onChange,
    onSubmit,
    disabled,
    loading
  });

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || !isSubmitShortcut({ ...e, isComposing: e.nativeEvent.isComposing })) return;
    e.preventDefault();
    submit();
  };

  // Sin etiqueta propia ni de un KapiField, el textarea se nombra con `labels.label`.
  const named = ariaLabel !== undefined || ariaLabelledBy !== undefined || field !== null;

  return (
    <div {...slot(COMMENT_COMPOSER_SLOTS, "root", classNames, className)} style={style}>
      <KapiTextarea
        {...rest}
        ref={(el) => {
          boxRef.current = el;
          assignRef(ref, el);
        }}
        /*
         * La parte declara `null` y la clase se escribe acá: `.kapi-composer__input` no la estiliza
         * ningún CSS del paquete (el textarea hereda de `.kapi-textarea`), así que no puede ser el
         * valor de la parte, pero se sigue emitiendo por si alguna app la apunta desde afuera.
         */
        {...slot(COMMENT_COMPOSER_SLOTS, "input", classNames, "kapi-composer__input")}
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
        {...(invalid ? { invalid: true } : {})}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div {...slot(COMMENT_COMPOSER_SLOTS, "foot", classNames)}>
        <span id={hintId} {...slot(COMMENT_COMPOSER_SLOTS, "hint", classNames)}>
          {tx.shortcut}
        </span>
        <KapiButton
          tone="primary"
          size="sm"
          disabled={!canSubmit}
          aria-busy={busy || undefined}
          onClick={submit}
        >
          {tx.submit}
        </KapiButton>
      </div>
    </div>
  );
};
