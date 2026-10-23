// Lógica pura de KapiuaraFileItem: tipo de archivo para el ícono y partes de la línea de metadatos.
import type { ReactNode } from "react";
import { fileKind, type KapiuaraFileKind } from "../../hooks/downloadLogic";

/**
 * Tipo de visualización de un adjunto: el del MIME si lo reconoce; si no (vacío o genérico como
 * `application/octet-stream`), el de la extensión del nombre.
 */
export const fileItemKind = (mimeType: string | null | undefined, name: string): KapiuaraFileKind => {
  const byMime = fileKind(mimeType);
  return byMime === "other" ? fileKind(name) : byMime;
};

/** Partes de la línea de metadatos en orden (detalles, tamaño, fecha), sin las vacías. */
export const fileMetaParts = (
  details: ReadonlyArray<ReactNode> | undefined,
  size: string,
  date: ReactNode
): ReactNode[] =>
  [...(details ?? []), size, date].filter(
    (part) => part !== null && part !== undefined && part !== false && part !== ""
  );
