// El foco y los avisos del armador. El foco se pide antes de que exista adónde va (una pregunta
// nueva, una sección plegada): se guarda y se da cuando el elemento aparece.
import { useCallback, useEffect, useRef, useState } from "react";
import type { BuilderAnswer } from "./useBuilderHistory";

export type FocusWish = {
  /** Si el foco ya está adentro de esta parte, se queda donde está. */
  stay?: string | undefined;
  /** Adónde va, por clave: el primero que exista y se pueda usar. */
  keys: readonly string[];
  /** Adónde va si no hay ninguno y el foco se perdió. */
  ifLost?: readonly string[] | undefined;
  /** Es el foco de un cambio del cuestionario: se da cuando la app contesta, no antes. */
  edit?: boolean | undefined;
};

type Pending = FocusWish & {
  /** El dibujo que lo pidió. */
  turn: number;
  /** Dónde estaba el foco mientras la app no contestaba. */
  from?: Element | undefined;
};

const usable = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && !element.matches(":disabled");

/** Da el foco a un campo o, si es un grupo que no lo toma, a su parte que sí. */
const focusOn = (element: HTMLElement): void => {
  element.focus();
  if (document.activeElement !== element)
    (
      element.querySelector<HTMLElement>("[tabindex='0']") ??
      element.querySelector<HTMLElement>("input:enabled, button:enabled")
    )?.focus();
};

/** `answer` dice qué contestó la app al último cambio. */
export const useBuilderFocus = (domId: (key: string) => string, answer: () => BuilderAnswer) => {
  const wish = useRef<Pending | null>(null);
  const turns = useRef(0);
  const [turn, setTurn] = useState(0);

  // Sin dependencias: mira en cada render hasta que el lugar exista.
  useEffect(() => {
    const wanted = wish.current;
    // Antes de dibujar un pedido nuevo, React corre los efectos pendientes del dibujo anterior (el del
    // índice, que va un paso atrás): ése todavía no tiene el lugar, y el pedido no es suyo.
    if (wanted === null || turn < wanted.turn) return;
    const find = (key: string) => document.getElementById(domId(key));
    const active = document.activeElement;
    const inPlace = usable(active) && active !== document.body;
    const answered = wanted.edit === true ? answer() : "applied";
    if (answered === "none") {
      if (inPlace) wanted.from ??= active;
      return;
    }
    wish.current = null;
    // Mientras la app contestaba, la persona se fue a otro lado.
    if (wanted.from !== undefined && inPlace && active !== wanted.from) return;
    if (wanted.stay !== undefined && inPlace && find(wanted.stay)?.contains(active) === true) return;
    // La app trajo otra cosa. Si el lugar pedido no está, el foco sigue donde la persona escribe: ir al
    // título de la tarjeta haría que la próxima barra espaciadora la cierre.
    if (answered === "other" && inPlace && !usable(find(wanted.keys[0] ?? ""))) return;
    const lost = inPlace ? [] : (wanted.ifLost ?? []);
    const target = [...wanted.keys, ...lost].map(find).find(usable);
    if (target !== undefined) focusOn(target);
    else if (wanted.edit !== true) wish.current = wanted;
  });

  const request = useCallback((next: FocusWish) => {
    turns.current += 1;
    wish.current = { ...next, turn: turns.current };
    setTurn(turns.current);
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
