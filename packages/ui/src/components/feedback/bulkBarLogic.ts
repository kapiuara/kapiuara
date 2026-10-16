/** Etiqueta del conteo de filas seleccionadas ("filas" es femenino). */
export const selectedCountLabel = (n: number): string => {
  const count = Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
  return count === 1 ? "1 seleccionada" : `${count} seleccionadas`;
};
