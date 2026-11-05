import { useRef, useState, type RefObject } from "react";
import { useControllableState } from "./useControllableState";
import { canSubmitComment, draftAfterSubmit } from "../components/display/commentLogic";

export type UseSubmitDraftOptions = {
  /** Texto (controlado). */
  value?: string | undefined;
  /** Texto inicial (no controlado). */
  defaultValue?: string | undefined;
  /** Cambio del texto, ya como string. */
  onChange?: ((text: string) => void) | undefined;
  /** Envío con el texto recortado; si devuelve una promesa, el borrador se quita sólo al resolver. */
  onSubmit: (text: string) => void | PromiseLike<unknown>;
  /** Bloquea el envío. */
  disabled?: boolean | undefined;
  /** Enviando: bloquea el envío y cuenta como ocupado. */
  loading?: boolean | undefined;
};

export type UseSubmitDraftResult = {
  /** Texto actual (la prop `value` si está controlado, el estado interno si no). */
  text: string;
  /** Escribe el texto: actualiza el estado interno sólo si no está controlado, y avisa con `onChange`. */
  setText: (next: string) => void;
  /** Envía el texto recortado si se puede; no hace nada si no. */
  submit: () => void;
  /** `loading` de la prop o envío en curso. */
  busy: boolean;
  /** Hay texto y no está deshabilitado ni ocupado. */
  canSubmit: boolean;
  /** Ref al enfocable, para devolverle el foco después de enviar. */
  boxRef: RefObject<HTMLTextAreaElement | null>;
};

/** Promesa o cualquier thenable (otra realm, librerías de deferreds). */
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as { then?: unknown } | null)?.then === "function";

/**
 * Borrador + envío de un compositor (`KapiComposer`, `KapiCommentComposer`): estado controlado o no, envío
 * síncrono o asíncrono y el foco de vuelta al campo. Interno: no forma parte de la API pública.
 */
export const useSubmitDraft = ({
  value,
  defaultValue,
  onChange,
  onSubmit,
  disabled,
  loading = false
}: UseSubmitDraftOptions): UseSubmitDraftResult => {
  // Vaciar después de enviar no es un cambio del usuario: va por `clearDraft`, sin avisar con `onChange`.
  const [text, setText, clearDraft] = useControllableState(value, defaultValue ?? "", onChange);
  const boxRef = useRef<HTMLTextAreaElement | null>(null);
  const [pending, setPending] = useState(false);
  const busy = loading || pending;
  const canSubmit = canSubmitComment(text, { disabled, loading: busy });

  const submit = () => {
    if (!canSubmit) return;
    const sent = text.trim();
    const result = onSubmit(sent);
    boxRef.current?.focus();
    if (!isThenable(result)) {
      clearDraft("");
      return;
    }
    setPending(true);
    // Al resolver se quita lo enviado: lo escrito mientras tanto se conserva sin repetir lo ya publicado.
    Promise.resolve(result)
      .then(
        () => {
          clearDraft((prev) => draftAfterSubmit(prev, sent));
        },
        // El error lo maneja quien envía (toast, alerta); acá solo se conserva el borrador.
        (reason: unknown) => console.error(reason)
      )
      .finally(() => setPending(false));
  };

  return { text, setText, submit, busy, canSubmit, boxRef };
};
