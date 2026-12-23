// Lógica pura de KapiVersionHistory.

/**
 * Con qué se compara una versión al abrir: con la actual, o con la anterior si es la actual (o si no se
 * sabe cuál es). `ids` va de la más nueva a la más vieja; la más vieja de las dos queda antes.
 */
export const comparedPair = <Id extends string>(
  ids: readonly Id[],
  id: Id,
  currentId: Id | undefined
): { before: Id; after: Id } => {
  const at = ids.indexOf(id);
  const current = currentId === undefined ? -1 : ids.indexOf(currentId);
  const other = current >= 0 && current !== at ? current : at + 1 < ids.length ? at + 1 : Math.max(at - 1, 0);
  return { before: ids[Math.max(at, other)] ?? id, after: ids[Math.min(at, other)] ?? id };
};
