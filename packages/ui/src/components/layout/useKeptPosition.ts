import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { winOf } from "../../hooks/ownerDocument";
import { onViewportChange } from "../../hooks/rafThrottle";
import { cardAtEdge, type CardListPosition } from "./cardListLogic";
import { atFrameReset } from "./frameReset";
import { scrollerOf } from "./useStickyEdge";

/* En memoria, no en el navegador: vale mientras la app está abierta, que es ir a una ficha y volver. */
const positions = new Map<string, CardListPosition>();

const cardsIn = (box: HTMLElement) => Array.from(box.querySelectorAll<HTMLElement>("[data-kapi-card]"));

const edgeOf = (box: HTMLElement): number => scrollerOf(box)?.getBoundingClientRect().top ?? 0;

/**
 * Recuerda qué tarjeta estaba arriba y, al volver a montar la lista con la misma `key`, la deja en el mismo
 * lugar. Si las tarjetas llegan después de montar, espera a que esté la que se veía. Interno.
 */
export const useKeptPosition = (
  boxRef: RefObject<HTMLElement | null>,
  key: string | undefined,
  ids: readonly string[]
) => {
  const pending = useRef<CardListPosition | null>(null);
  const loadedKey = useRef<string | undefined>(undefined);

  useLayoutEffect(() => {
    if (loadedKey.current !== key) {
      loadedKey.current = key;
      pending.current = (key !== undefined && positions.get(key)) || null;
    }
    const box = boxRef.current;
    const at = pending.current;
    if (!box || !at || !ids.includes(at.id)) return;
    pending.current = null;
    const place = () => {
      const card = cardsIn(box).find((el) => el.dataset.kapiCard === at.id);
      if (!card) return;
      const delta = card.getBoundingClientRect().top - edgeOf(box) - at.offset;
      if (Math.abs(delta) >= 1) (scrollerOf(box) ?? winOf(box))?.scrollBy(0, delta);
    };
    place();
    // El router suele llevar la página arriba después de montar: se corrige en el cuadro siguiente.
    winOf(box)?.requestAnimationFrame(() => {
      if (box.isConnected) place();
    });
  }, [boxRef, key, ids]);

  useEffect(() => {
    if (key === undefined) return undefined;
    return onViewportChange(() => {
      const box = boxRef.current;
      // Mientras falta la tarjeta que se veía, un movimiento no pisa lo guardado.
      if (!box || pending.current) return;
      const scroller = scrollerOf(box);
      const win = winOf(box);
      if (atFrameReset(scroller ?? win, scroller?.scrollTop ?? win?.scrollY ?? 0)) return;
      const cards = cardsIn(box).map((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return { id: el.dataset.kapiCard ?? "", top, bottom };
      });
      if (cards.length === 0) return;
      const at = cardAtEdge(cards, edgeOf(box));
      if (at) positions.set(key, at);
      else positions.delete(key);
    });
  }, [boxRef, key]);
};
