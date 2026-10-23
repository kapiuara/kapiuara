// Lógica pura del KapiuaraFileUpload (sin React ni DOM).

/** Tamaño legible en KB (como el original: sin decimales). */
export const formatFileSize = (bytes: number): string =>
  `${bytes > 0 ? Math.max(1, Math.round(bytes / 1024)) : 0} KB`;

/** ¿El archivo cumple el atributo `accept` (`.pdf,image/*,text/plain`)? Sin `accept` todo pasa. */
export const matchesAccept = (file: { name: string; type: string }, accept?: string): boolean => {
  const tokens = (accept ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((t) => {
    if (t.startsWith(".")) return name.endsWith(t);
    if (t.endsWith("/*")) return type.startsWith(t.slice(0, -1));
    return type === t;
  });
};

/** Arma la nueva lista: en `multiple` agrega al final; si no, queda sólo el primero. */
export const mergeFiles = (current: File[], incoming: File[], multiple: boolean): File[] =>
  multiple ? [...current, ...incoming] : incoming.slice(0, 1);

/** Quita el archivo en la posición `index` (sin mutar). */
export const removeFileAt = (files: File[], index: number): File[] => files.filter((_, i) => i !== index);

/** Teclas que activan la dropzone (rol button): Enter y Espacio. */
export const isActivationKey = (key: string): boolean => key === "Enter" || key === " " || key === "Spacebar";
