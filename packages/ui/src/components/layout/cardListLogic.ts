// Lógica pura de KapiCardList: cuándo pide sola y dónde quedó la lista al salir.

/** Lo que hace falta para volver a dejar la lista donde estaba: una tarjeta y a cuánto del borde quedaba. */
export type CardListPosition = { id: string; offset: number };

/** La primera tarjeta que se ve y su distancia al borde; `null` si la lista está desde el principio. */
export const cardAtEdge = (
  cards: readonly { id: string; top: number; bottom: number }[],
  edge: number
): CardListPosition | null => {
  const index = cards.findIndex((card) => card.bottom > edge);
  const card = cards[index];
  if (!card || (index === 0 && card.top >= edge)) return null;
  return { id: card.id, offset: card.top - edge };
};

/** Si al llegar al final pide la página sola: no con algo en curso, ni tras un error, ni pasado el tope. */
export const loadsAlone = (state: {
  autoLoad: boolean;
  limit: number;
  /** Páginas seguidas que ya pidió sola. */
  done: number;
  busy: boolean;
  failed: boolean;
}): boolean => state.autoLoad && !state.busy && !state.failed && state.done < state.limit;

/** «24 de 130»; sin total no hay cuenta. */
export const shownMessage = (
  shown: number,
  total: number | undefined,
  template: string,
  format: (n: number) => string
): string | null =>
  total === undefined
    ? null
    : template.replace("{n}", format(shown)).replace("{total}", format(Math.max(total, shown)));
