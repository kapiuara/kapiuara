// La lista de archivos de una pregunta: qué filas se ven en el control y qué archivos van a la respuesta.
import type { KapiFormFile } from "../../model";

/** El estado de la subida de una fila. Sin estado, el archivo vino ya subido (de un borrador). */
export type FileRowStatus = "uploading" | "done" | "error";

/** Lo que el control dibuja en una fila. `F` es el archivo elegido (`File` en el navegador). */
export type FileRowItem<F = unknown> = {
  /** La identidad de la fila en la lista. */
  id: string;
  /** El nombre que se muestra. */
  name: string;
  /** El tamaño en bytes, si se conoce. */
  size?: number | undefined;
  /** El archivo elegido en esta visita. Uno restaurado no lo trae. */
  file?: F | undefined;
  /** El estado de la subida. */
  status?: FileRowStatus | undefined;
  /** El mensaje del fallo, cuando `status` es `"error"`. */
  error?: string | undefined;
};

/** Una fila de la lista: lo que se dibuja y, si ya se subió, los datos que van a la respuesta. */
export type FileRow<F = unknown> = {
  /** Lo que recibe el control. */
  item: FileRowItem<F>;
  /** Los datos que devolvió la app. Sólo una fila con datos está en la respuesta. */
  data?: KapiFormFile | undefined;
};

/** La respuesta sin los archivos con esos ids. */
export const withoutFiles = (files: readonly KapiFormFile[], ids: readonly string[]): KapiFormFile[] =>
  files.filter((file) => !ids.includes(file.id));

/** La respuesta con un archivo más. Cuando la pregunta admite uno solo, el nuevo reemplaza al anterior. */
export const withFile = (
  files: readonly KapiFormFile[],
  file: KapiFormFile,
  maxFiles: number
): KapiFormFile[] => (maxFiles <= 1 ? [file] : [...files.filter((other) => other.id !== file.id), file]);

/** La fila de un archivo que ya estaba en la respuesta: nombre, tamaño si se conoce, y sin estado. */
export const restoredRow = <F>(file: KapiFormFile): FileRow<F> => ({
  item: { id: file.id, name: file.name, ...(file.size !== undefined && { size: file.size }) },
  data: file
});

/**
 * Pone las filas al día con la respuesta: saca las de archivos que ya no están en ella y agrega al
 * final los que no tienen fila (vinieron de un borrador, o los puso la app). Las filas que todavía
 * suben o que fallaron no dependen de la respuesta y quedan. Si no cambia nada, devuelve la misma lista.
 */
export const syncFileRows = <F>(
  rows: readonly FileRow<F>[],
  files: readonly KapiFormFile[]
): FileRow<F>[] => {
  const answered = new Set(files.map((file) => file.id));
  const kept = rows.filter((row) => row.data === undefined || answered.has(row.data.id));
  const shown = new Set(kept.flatMap((row) => (row.data === undefined ? [] : [row.data.id])));
  const missing = files.filter((file) => !shown.has(file.id));
  if (kept.length === rows.length && missing.length === 0) return rows as FileRow<F>[];
  return [...kept, ...missing.map((file) => restoredRow<F>(file))];
};

/** Lo que hay que hacer cuando el control entrega su lista después de agregar o quitar. */
export type FileRowsChange<F> = {
  /** Las filas que siguen, con las nuevas al final marcadas como subiendo. */
  rows: FileRow<F>[];
  /** Las filas nuevas: hay que subir su archivo. */
  added: FileRow<F>[];
  /** Las filas que la persona quitó, estén subidas, subiendo o fallidas. */
  removed: FileRow<F>[];
};

/**
 * Compara las filas que había con la lista que entrega el control. No modifica nada. Con `maxFiles`,
 * de los archivos nuevos sólo entran los primeros que caben junto a las filas que siguen (subidas,
 * subiendo o fallidas); el resto no se agrega ni se sube.
 */
export const diffFileRows = <F>(
  rows: readonly FileRow<F>[],
  next: readonly FileRowItem<F>[],
  maxFiles: number = Infinity
): FileRowsChange<F> => {
  const nextIds = new Set(next.map((item) => item.id));
  const known = new Set(rows.map((row) => row.item.id));
  const kept = rows.filter((row) => nextIds.has(row.item.id));
  const added = next
    .filter((item) => !known.has(item.id) && item.file !== undefined)
    .slice(0, Math.max(0, Math.max(1, maxFiles) - kept.length))
    .map((item): FileRow<F> => ({ item: { ...item, status: "uploading" } }));
  return {
    rows: [...kept, ...added],
    added,
    removed: rows.filter((row) => !nextIds.has(row.item.id))
  };
};

/** Las filas con la de ese id cambiada. Si la fila ya no está (la quitaron), no cambia nada. */
export const withRow = <F>(
  rows: readonly FileRow<F>[],
  id: string,
  change: (row: FileRow<F>) => FileRow<F>
): FileRow<F>[] => rows.map((row) => (row.item.id === id ? change(row) : row));

/** La fila, otra vez subiendo: sin el mensaje del fallo anterior. */
export const uploadingRow = <F>(row: FileRow<F>): FileRow<F> => {
  const { error: _error, ...item } = row.item;
  return { item: { ...item, status: "uploading" } };
};

/** La fila con la subida terminada y los datos que devolvió la app. */
export const doneRow = <F>(row: FileRow<F>, data: KapiFormFile): FileRow<F> => ({
  item: { ...row.item, status: "done" },
  data
});

/** La fila con la subida fallida y su mensaje. */
export const failedRow = <F>(row: FileRow<F>, error: string): FileRow<F> => ({
  item: { ...row.item, status: "error", error }
});

// Un nombre que ningún texto trae: sirve para ver dónde lo pone `fileRemove`.
const NAME_PROBE = "\u0001\u0002\u0001";

/**
 * Lo que `fileRemove` escribe antes del nombre, o `undefined` si no sirve como prefijo. El control
 * arma el nombre accesible del botón como «prefijo + nombre» y no acepta otra forma: un texto con
 * el nombre en otro lugar («Quitar X de la lista») no se puede respetar, y partirlo daría un nombre
 * roto. Un texto que no usa el nombre va entero, como prefijo.
 */
const removePrefix = (fileRemove: (name: string) => string): string | undefined => {
  const text = fileRemove(NAME_PROBE);
  if (!text.includes(NAME_PROBE)) return text.trim() || undefined;
  const rest = text.trimEnd();
  if (!rest.endsWith(NAME_PROBE)) return undefined;
  const prefix = rest.slice(0, -NAME_PROBE.length);
  return prefix.includes(NAME_PROBE) ? undefined : prefix.trim() || undefined;
};

/**
 * Los textos del recorrido, en la forma que los pide el control: un prefijo que él completa con el
 * nombre del archivo («Quitar informe.pdf») o con los puntos suspensivos («Subiendo…»). Un texto
 * que queda vacío no se pasa, y el control usa el suyo; tampoco un `fileRemove` que no termina con
 * el nombre.
 */
export const fileControlLabels = (labels: {
  fileRemove: (name: string) => string;
  fileUploading: string;
}): { remove?: string; uploading?: string } => {
  const remove = removePrefix(labels.fileRemove);
  const uploading = labels.fileUploading.replace(/(…|\.{3})\s*$/, "").trim();
  return { ...(remove !== undefined && { remove }), ...(uploading !== "" && { uploading }) };
};
