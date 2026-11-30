/** Una celda de la tira numerada: un número de página, o un salto (`…`). */
export type KapiPageItem = number | "gap";

export type PageItemsOptions = {
  /** Página actual, desde 1. */
  page: number;
  /** Cantidad total de páginas. */
  totalPages: number;
  /** Cuántas páginas se muestran a cada lado de la actual. */
  siblings: number;
  /** Cuántas se muestran fijas en cada extremo. */
  boundaries: number;
};

const rango = (desde: number, hasta: number): number[] =>
  hasta < desde ? [] : Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

/**
 * La tira de páginas de la paginación numerada: los extremos fijos, los vecinos de la actual, y un
 * salto donde el camino se corta.
 *
 * Nunca mete un salto para esconder UNA sola página: en ese lugar va el número, que ocupa lo mismo
 * y además se puede clickear. Por eso la decisión mira `boundaries + 2` y no `boundaries + 1`.
 */
export function pageItems({ page, totalPages, siblings, boundaries }: PageItemsOptions): KapiPageItem[] {
  if (totalPages <= 0) return [];
  const actual = Math.min(Math.max(page, 1), totalPages);

  // Lo máximo que puede dibujar la tira: los dos extremos, los vecinos, la actual y dos saltos.
  const maximo = siblings * 2 + 3 + boundaries * 2;
  if (maximo >= totalPages) return rango(1, totalPages);

  const izq = Math.max(actual - siblings, boundaries);
  const der = Math.min(actual + siblings, totalPages - boundaries);
  const saltoIzq = izq > boundaries + 2;
  const saltoDer = der < totalPages - (boundaries + 1);

  if (!saltoIzq && saltoDer) {
    return [
      ...rango(1, siblings * 2 + boundaries + 2),
      "gap",
      ...rango(totalPages - boundaries + 1, totalPages)
    ];
  }
  if (saltoIzq && !saltoDer) {
    // El +1 es lo que hace la tira simétrica: la rama de la izquierda dibuja
    // `siblings * 2 + boundaries + 2` números, y ésta tiene que dibujar los mismos.
    return [
      ...rango(1, boundaries),
      "gap",
      ...rango(totalPages - (boundaries + 2 * siblings + 1), totalPages)
    ];
  }
  return [
    ...rango(1, boundaries),
    "gap",
    ...rango(izq, der),
    "gap",
    ...rango(totalPages - boundaries + 1, totalPages)
  ];
}
