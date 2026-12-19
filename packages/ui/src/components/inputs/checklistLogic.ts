import type { ReactNode } from "react";
import { normalizeText } from "./selectLogic";

/** Ítem de `KapiChecklist`. */
export type KapiChecklistItem<Id extends string = string> = {
  /** Identificador estable; es lo que viaja en `value` / `onChange`. */
  id: Id;
  /** Lo que se ve en la fila. */
  label: ReactNode;
  /** Texto para buscar y para el nombre accesible cuando `label` no es texto. */
  text?: string | undefined;
  /** Línea secundaria bajo la etiqueta. */
  description?: ReactNode | undefined;
  /** No se puede marcar ni desmarcar (el teclado lo saltea y los tramos lo respetan). */
  disabled?: boolean | undefined;
};

type ItemLike = { id: string; label: ReactNode; text?: string | undefined; disabled?: boolean | undefined };

/** Texto buscable de un ítem: `text` si está, si no la etiqueta cuando es texto o número. */
export const checklistItemText = (item: ItemLike): string => {
  if (item.text !== undefined) return item.text;
  return typeof item.label === "string" || typeof item.label === "number" ? String(item.label) : "";
};

/** Ítems que contienen la consulta (sin mayúsculas ni acentos), en su orden original. */
export const filterChecklistItems = <I extends ItemLike>(items: readonly I[], query: string): I[] => {
  const q = normalizeText(query.trim());
  if (!q) return [...items];
  return items.filter((item) => normalizeText(checklistItemText(item)).includes(q));
};

/** La selección como lista, en el orden de los ítems (descarta ids que ya no están). */
export const orderedChecklistValue = <Id extends string>(
  items: readonly { id: Id }[],
  selected: ReadonlySet<string>
): Id[] => items.filter((item) => selected.has(item.id)).map((item) => item.id);

/** Marca o desmarca `ids` en bloque ("Marcar todo"); los deshabilitados quedan como estaban. */
export const setChecklistItems = (
  items: readonly ItemLike[],
  selected: ReadonlySet<string>,
  ids: readonly string[],
  select: boolean
): Set<string> => {
  const blocked = new Set(items.filter((i) => i.disabled).map((i) => i.id));
  const next = new Set(selected);
  ids.forEach((id) => {
    if (blocked.has(id)) return;
    if (select) next.add(id);
    else next.delete(id);
  });
  return next;
};

/**
 * Cuántos ítems quedan sin mostrar con la lista plegada en `limit`. Si sobra uno solo se muestra: el
 * botón "Ver 1 más" ocuparía el mismo lugar que el ítem. Un `limit` que no es un entero positivo no pliega.
 */
export const checklistHiddenCount = (total: number, limit: number | undefined): number => {
  if (limit === undefined || !Number.isInteger(limit) || limit < 1) return 0;
  const hidden = total - limit;
  return hidden > 1 ? hidden : 0;
};

/** Cuántos de los ítems habilitados dados están marcados: ninguno, algunos o todos. */
export const checklistBulkState = (
  items: readonly ItemLike[],
  selected: ReadonlySet<string>
): "none" | "some" | "all" => {
  const enabled = items.filter((i) => !i.disabled);
  const on = enabled.filter((i) => selected.has(i.id)).length;
  if (on === 0) return "none";
  return on === enabled.length ? "all" : "some";
};
