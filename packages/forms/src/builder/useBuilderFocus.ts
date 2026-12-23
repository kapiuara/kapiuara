// El foco y los avisos del armador. El foco se pide antes de que exista adónde va (una pregunta
// nueva, una sección plegada): se guarda y se da cuando el elemento aparece.
import { useCallback, useEffect, useRef, useState } from "react";

export type FocusWish = {
  /** Si el foco ya está adentro de esta parte, se queda donde está. */
  stay?: string | undefined;
  /** Adónde va, por clave: el primero que exista y se pueda usar. */
  keys: readonly string[];
  /** Adónde va si no hay ninguno y el foco se perdió. */
  ifLost?: readonly string[] | undefined;
};

const usable = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && !element.matches(":disabled");

export const useBuilderFocus = (domId: (key: string) => string) => {
  const wish = useRef<FocusWish | null>(null);
  const [, redraw] = useState(0);

  // Sin dependencias: mira en cada render hasta que el lugar exista.
  useEffect(() => {
    const wanted = wish.current;
    if (wanted === null) return;
    const find = (key: string) => document.getElementById(domId(key));
    const active = document.activeElement;
    const inPlace = usable(active) && active !== document.body;
    if (wanted.stay !== undefined && inPlace && find(wanted.stay)?.contains(active) === true) {
      wish.current = null;
      return;
    }
    const lost = inPlace ? [] : (wanted.ifLost ?? []);
    const target = [...wanted.keys, ...lost].map(find).find(usable);
    if (target === undefined) return;
    wish.current = null;
    target.focus();
  });

  const request = useCallback((next: FocusWish) => {
    wish.current = next;
    redraw((n) => n + 1);
  }, []);
  /** La persona ya hizo otra cosa: un pedido sin dar no le saca el foco. */
  const forget = useCallback(() => {
    wish.current = null;
  }, []);
  return { request, forget };
};

/** Un aviso para lectores de pantalla. El mismo texto dos veces seguidas se vuelve a anunciar. */
export const useAnnouncement = () => {
  const [said, setSaid] = useState({ text: "", turn: 0 });
  const announce = useCallback((text: string) => setSaid(({ turn }) => ({ text, turn: turn + 1 })), []);
  return {
    announcement: said.text === "" || said.turn % 2 === 0 ? said.text : `${said.text}\u00a0`,
    announce
  };
};
