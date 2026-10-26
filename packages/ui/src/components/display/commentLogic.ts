// Lógica pura de KapiComment / KapiCommentComposer.

/** Se puede enviar si hay texto que no sea solo espacio y el compositor no está deshabilitado ni enviando. */
export const canSubmitComment = (
  text: string,
  {
    disabled = false,
    loading = false
  }: { disabled?: boolean | undefined; loading?: boolean | undefined } = {}
): boolean => !disabled && !loading && text.trim().length > 0;

/** Atajo que envía: `"modifier"` (Ctrl/Cmd+Enter) o `"enter"` (Enter solo). */
export type KapiSubmitShortcut = "modifier" | "enter";

/**
 * Decide si una tecla envía. Con `"modifier"` (default) envían Ctrl+Enter y Cmd+Enter, y Enter solo es
 * salto de línea. Con `"enter"` envía Enter; Shift+Enter, Ctrl+Enter y Cmd+Enter son salto de línea.
 * En ambos modos, nunca en medio de una composición (IME).
 */
export const isSubmitShortcut = (
  e: {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey?: boolean | undefined;
    isComposing?: boolean | undefined;
  },
  mode: KapiSubmitShortcut = "modifier"
): boolean => {
  if (e.key !== "Enter" || e.isComposing) return false;
  if (mode === "enter") return !e.ctrlKey && !e.metaKey && !e.shiftKey;
  return e.ctrlKey || e.metaKey;
};

/**
 * Borrador que queda después de un envío que resolvió: lo enviado se quita del principio (lo escrito
 * mientras el envío corría se conserva, sin repetir lo que ya se publicó); si el borrador cambió de otra
 * forma, queda como está.
 */
export const draftAfterSubmit = (draft: string, sent: string): string => {
  const start = draft.trimStart();
  const rest = start.slice(sent.length);
  // Solo con límite de palabra (cualquier cosa que no sea letra o dígito): "Holanda" no empieza con el
  // envío "Hola", pero "Hola, y más" sí.
  if (!start.startsWith(sent) || /^[\p{L}\p{N}]/u.test(rest)) return draft;
  return rest.trimStart();
};
