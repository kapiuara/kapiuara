// Lógica pura del CapyFileUpload (sin React ni DOM).

/** Tamaño legible en KB (como el original: sin decimales). */
export const formatFileSize = (bytes: number): string => `${(bytes / 1024).toFixed(0)} KB`;

/** Arma la nueva lista: en `multiple` agrega al final; si no, queda sólo el primero. */
export const mergeFiles = (current: File[], incoming: File[], multiple: boolean): File[] =>
  multiple ? [...current, ...incoming] : incoming.slice(0, 1);

/** Quita el archivo en la posición `index` (sin mutar). */
export const removeFileAt = (files: File[], index: number): File[] => files.filter((_, i) => i !== index);

/** Teclas que activan la dropzone (rol button): Enter y Espacio. */
export const isActivationKey = (key: string): boolean => key === "Enter" || key === " " || key === "Spacebar";
