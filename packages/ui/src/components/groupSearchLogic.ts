// Búsqueda sobre listas agrupadas (`KapiNav groups`, `KapiActionList`): una sola regla para las dos.

/** Texto comparable: sin acentos ni mayúsculas y sin espacios en los bordes. */
export const foldSearchText = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Un grupo con sus ítems, la forma mínima que filtra `filterGroups`. */
export type SearchableGroup = { readonly items: readonly unknown[] };

/**
 * Los grupos con sólo los ítems cuyo texto contiene la consulta (sin distinguir acentos ni
 * mayúsculas); un grupo sin coincidencias se cae. Con la consulta vacía (o sólo espacios) devuelve
 * los mismos grupos, sin copiar. `textOf` dice qué texto se busca de cada ítem.
 */
export const filterGroups = <Group extends SearchableGroup>(
  groups: readonly Group[],
  query: string,
  textOf: (item: Group["items"][number]) => string
): readonly Group[] => {
  const needle = foldSearchText(query);
  if (needle === "") return groups;
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => foldSearchText(textOf(item)).includes(needle))
    }))
    .filter((group) => group.items.length > 0);
};

/** El texto buscable de un rótulo: el propio si es texto, `fallback` si es un nodo. */
export const searchTextOf = (label: unknown, fallback = ""): string =>
  typeof label === "string" || typeof label === "number" ? String(label) : fallback;
