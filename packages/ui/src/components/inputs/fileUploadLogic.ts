// Lógica pura del KapiFileUpload (sin React ni DOM).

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
export const mergeFiles = <T>(current: T[], incoming: T[], multiple: boolean): T[] =>
  multiple ? [...current, ...incoming] : incoming.slice(0, 1);

/** Quita el archivo en la posición `index` (sin mutar). */
export const removeFileAt = <T>(files: T[], index: number): T[] => files.filter((_, i) => i !== index);

/** Estado de subida de un ítem de la lista. */
export type FileUploadStatus = "uploading" | "done" | "error";

/** Un ítem de la lista: puede no tener `File` (restaurado de un borrador). */
export type FileUploadItem = {
  /** Identidad estable del ítem en la lista. */
  id: string;
  /** Nombre que se muestra. */
  name: string;
  /** Tamaño en bytes. Sin él, la fila no muestra tamaño. */
  size?: number | undefined;
  /** El archivo elegido en esta sesión. Un ítem restaurado no lo trae. */
  file?: File | undefined;
  /** Enlace al archivo ya subido: el nombre pasa a ser un enlace que abre en una pestaña nueva. */
  href?: string | undefined;
  /** Estado de la subida. Sin él, la fila se ve como siempre (sin marca). */
  status?: FileUploadStatus | undefined;
  /** Avance 0–100 mientras `status` es `"uploading"`. Sin él, la fila dice «Subiendo…» sin barra. */
  progress?: number | undefined;
  /** Mensaje del fallo cuando `status` es `"error"`. Sin él se usa `labels.failed`. */
  error?: string | undefined;
};

/** Convierte un `File` recién elegido en un ítem de la lista, con el id que le toca. */
export const itemFromFile = (file: File, id: string): FileUploadItem => ({
  id,
  name: file.name,
  size: file.size,
  file
});

/** Los `File` reales de la lista, en orden: lo que emite `onChange` y lo que va al input nativo. */
export const filesOf = (items: readonly FileUploadItem[]): File[] =>
  items.flatMap((item) => (item.file ? [item.file] : []));

/**
 * Avance a dibujar en la fila, o `undefined` si no va barra. Lo del ítem gana; la función `progress`
 * de siempre vale para un ítem sin estado o subiendo, nunca para uno terminado o fallido.
 */
export const itemProgress = (item: FileUploadItem, legacy: number | undefined): number | undefined => {
  if (item.status === "done" || item.status === "error") return undefined;
  return item.status === "uploading" ? (item.progress ?? legacy) : legacy;
};

/**
 * Texto de la región viva de la fila: lo que un lector de pantalla anuncia cuando el estado cambia.
 * Vacío mientras sube (la barra ya se nombra sola) y sin estado.
 */
export const statusAnnouncement = (
  item: FileUploadItem,
  labels: { done: string; failed: string }
): string => {
  if (item.status === "done") return `${labels.done}: ${item.name}`;
  if (item.status === "error") return `${labels.failed} ${item.name}${item.error ? `: ${item.error}` : ""}`;
  return "";
};

/** Teclas que activan la dropzone (rol button): Enter y Espacio. */
export const isActivationKey = (key: string): boolean => key === "Enter" || key === " " || key === "Spacebar";
