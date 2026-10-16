/** Etiqueta pluralizada: "1 cambio sin guardar" / "N cambios sin guardar"; sin conteo, genérica. */
export const unsavedCountLabel = (count?: number): string => {
  if (count === undefined || !Number.isFinite(count)) return "Cambios sin guardar";
  const n = Math.max(0, Math.floor(count));
  return `${n} ${n === 1 ? "cambio" : "cambios"} sin guardar`;
};
