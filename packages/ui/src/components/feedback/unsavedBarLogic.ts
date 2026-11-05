/** Textos del conteo (`{n}` = cambios). */
export type UnsavedCountLabels = { changes: string; changesOne: string; changesMany: string };

const DEFAULT_COUNT: UnsavedCountLabels = {
  changes: "Cambios sin guardar",
  changesOne: "{n} cambio sin guardar",
  changesMany: "{n} cambios sin guardar"
};

/** Etiqueta pluralizada: "1 cambio sin guardar" / "N cambios sin guardar"; sin conteo, genérica. */
export const unsavedCountLabel = (count?: number, labels: UnsavedCountLabels = DEFAULT_COUNT): string => {
  if (count === undefined || !Number.isFinite(count)) return labels.changes;
  const n = Math.max(0, Math.floor(count));
  return (n === 1 ? labels.changesOne : labels.changesMany).replace("{n}", String(n));
};
