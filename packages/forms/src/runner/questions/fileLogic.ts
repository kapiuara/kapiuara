// Qué cambió en la lista de archivos del control, para saber qué subir y qué sacar de la respuesta.
import type { KapiFormFile } from "../../model";

/** Lo que hay que hacer cuando el control entrega su lista completa de archivos. */
export type FileListChange<F> = {
  /** Los archivos nuevos: hay que subirlos. */
  added: F[];
  /** Los datos de los que la persona quitó: salen de la respuesta. */
  removed: KapiFormFile[];
};

/**
 * Compara la lista que entrega el control con lo que ya se subió (`known`) o se está subiendo
 * (`inFlight`). No modifica nada.
 */
export const diffFileList = <F>(
  list: readonly F[],
  known: ReadonlyMap<F, KapiFormFile>,
  inFlight: ReadonlySet<F>
): FileListChange<F> => ({
  added: list.filter((file) => !known.has(file) && !inFlight.has(file)),
  removed: [...known].filter(([file]) => !list.includes(file)).map(([, data]) => data)
});

/** La respuesta sin los archivos con esos ids. */
export const withoutFiles = (files: readonly KapiFormFile[], ids: readonly string[]): KapiFormFile[] =>
  files.filter((file) => !ids.includes(file.id));

/** La respuesta con un archivo más. Cuando la pregunta admite uno solo, el nuevo reemplaza al anterior. */
export const withFile = (
  files: readonly KapiFormFile[],
  file: KapiFormFile,
  maxFiles: number
): KapiFormFile[] => (maxFiles <= 1 ? [file] : [...files.filter((other) => other.id !== file.id), file]);

/** Los archivos de la respuesta que el control no tiene en su lista: vinieron de un borrador. */
export const restoredFiles = <F>(
  files: readonly KapiFormFile[],
  known: ReadonlyMap<F, KapiFormFile>
): KapiFormFile[] => {
  const local = new Set([...known.values()].map((file) => file.id));
  return files.filter((file) => !local.has(file.id));
};
