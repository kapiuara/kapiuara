// Lógica pura de CapyComment / CapyCommentComposer.

/** Se puede enviar si hay texto que no sea solo espacio y el compositor no está deshabilitado ni enviando. */
export const canSubmitComment = (
  text: string,
  {
    disabled = false,
    loading = false
  }: { disabled?: boolean | undefined; loading?: boolean | undefined } = {}
): boolean => !disabled && !loading && text.trim().length > 0;

/** Ctrl+Enter o Cmd+Enter envían; Enter solo es salto de línea. Nunca en medio de una composición (IME). */
export const isSubmitShortcut = (e: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  isComposing?: boolean | undefined;
}): boolean => e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing;
