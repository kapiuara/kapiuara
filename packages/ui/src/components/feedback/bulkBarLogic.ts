/** Textos del conteo (`{n}` = filas seleccionadas). */
export type SelectedCountLabels = { selectedOne: string; selectedMany: string };

const DEFAULT_COUNT: SelectedCountLabels = {
  selectedOne: "{n} seleccionada",
  selectedMany: "{n} seleccionadas"
};

/** Etiqueta del conteo de filas seleccionadas ("filas" es femenino). */
export const selectedCountLabel = (n: number, labels: SelectedCountLabels = DEFAULT_COUNT): string => {
  const count = Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
  return (count === 1 ? labels.selectedOne : labels.selectedMany).replace("{n}", String(count));
};
