import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { focusableWithin } from "../../hooks/focusLogic";
import { activeElementOf, docOf } from "../../hooks/ownerDocument";
import type { KapiBlock } from "./blockEditorLogic";

/** Una parte de un bloque: sus campos, su título, una flecha o el menú; o el «Deshacer» del último quitado. */
export type BlockPart = "field" | "title" | "up" | "down" | "menu";

export type BlockWish = {
  /** El bloque adonde va, y a qué partes, en orden; sin él, a «Deshacer». */
  block?: string | undefined;
  parts?: readonly BlockPart[] | undefined;
  /** Abrirlo antes. */
  open?: boolean | undefined;
  /** Lo que se anuncia. */
  say: string;
};

type Pending = BlockWish & {
  /** Los ids, en orden, de la lista que lo cumple; sin ellos no hay nada que esperar. */
  ids?: string | undefined;
  /** Dónde estaba el foco al pedirlo. */
  from: Element | null;
  /** La persona ya estaba en otro lado cuando la app contestó. Se mira una vez: abrir lleva otro dibujo. */
  left?: boolean;
};

const keyOf = (blocks: readonly KapiBlock[]): string => JSON.stringify(blocks.map(({ id }) => id));

const partOf = (item: HTMLElement, part: BlockPart): (HTMLElement | undefined)[] => {
  const slotOf = (name: string) => item.querySelector<HTMLElement>(`[data-slot="blockEditor-${name}"]`);
  if (part === "title")
    return [item.querySelector<HTMLElement>('button[data-slot="blockEditor-title"]') ?? undefined];
  if (part === "field") {
    const body = slotOf("body");
    const invalid = body?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? null;
    return [invalid ?? undefined, ...focusableWithin(invalid), ...focusableWithin(body)];
  }
  if (part === "menu") return [Array.from(slotOf("actions")?.querySelectorAll("button") ?? []).at(-1)];
  return [slotOf("moves")?.querySelectorAll("button")[part === "up" ? 0 : 1]];
};

/** Da el foco al primero que lo tome: uno deshabilitado u oculto por CSS no lo toma. */
const focusFirst = (candidates: readonly (HTMLElement | undefined)[]): void => {
  for (const element of candidates) {
    if (!element || element.matches(":disabled")) continue;
    element.focus();
    if (activeElementOf(element) === element) return;
  }
};

/**
 * Los cambios de la lista, y el foco y el aviso que siguen a cada uno. La lista es de la app: el foco y el
 * aviso esperan a que muestre ESE cambio. Se lo reconoce por los ids en orden, así la respuesta a algo
 * escrito antes no se confunde con él, y una app que copia los bloques también contesta. Si no lo aplica
 * nunca, no se mueve ni se dice nada.
 */
export const useBlockFocus = <B extends KapiBlock>({
  rootRef,
  value,
  onChange,
  openId,
  setOpenId
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  value: readonly B[];
  onChange: (value: B[]) => void;
  openId: string | null;
  setOpenId: (id: string | null) => void;
}) => {
  const wish = useRef<Pending | null>(null);
  // Lo que muestra la app, o lo que se le acaba de mandar en este mismo evento.
  const current = useRef(value);
  const [said, setSaid] = useState({ text: "", turn: 0 });
  const [, redraw] = useState(0);

  const itemOf = (id: string): HTMLElement | undefined =>
    Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-block]") ?? []).find(
      (item) => item.dataset.block === id
    );

  // Sin dependencias: cualquier dibujo puede ser la respuesta de la app. No se encadena: el aviso se
  // escribe una vez por pedido, después de sacarlo.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    current.current = value;
    const wanted = wish.current;
    if (!wanted || (wanted.ids !== undefined && wanted.ids !== keyOf(value))) return;
    const root = rootRef.current;
    if (wanted.left === undefined) {
      const active = activeElementOf(root);
      wanted.left = !!active && active !== docOf(root)?.body && active !== wanted.from;
      if (wanted.open && openId !== wanted.block) {
        setOpenId(wanted.block ?? null);
        redraw((n) => n + 1);
        return;
      }
    }
    wish.current = null;
    setSaid(({ turn }) => ({ text: wanted.say, turn: turn + 1 }));
    if (!root || wanted.left) return;
    if (wanted.block === undefined) {
      focusFirst([root.querySelector<HTMLElement>('[data-slot="blockEditor-removed"] button') ?? undefined]);
      return;
    }
    const item = itemOf(wanted.block);
    if (!item) return;
    focusFirst([...(wanted.parts ?? []).flatMap((part) => partOf(item, part)), item]);
    item.scrollIntoView?.({ block: "nearest" });
  });

  const request = (next: BlockWish, ids?: string) => {
    wish.current = { ...next, ids, from: activeElementOf(rootRef.current) };
    redraw((n) => n + 1);
  };

  /** Manda la lista a la app. `next` pide el foco y el aviso para cuando la muestre. */
  const send = (blocks: readonly B[], next?: BlockWish) => {
    if (blocks === current.current) return;
    current.current = blocks;
    if (next) request(next, keyOf(blocks));
    onChange([...blocks]);
    // Una app que rechaza el cambio no vuelve a dibujar: se dibuja igual, y `current` vuelve a lo que muestra.
    redraw((n) => n + 1);
  };

  return {
    current,
    send,
    request,
    itemOf,
    /** Un pedido para este bloque, que la app ya aplicó, se está por dar. */
    waitsFor: (id: string) =>
      wish.current?.block === id &&
      (wish.current.ids === undefined || wish.current.ids === keyOf(current.current)),
    say: (text: string) => setSaid(({ turn }) => ({ text, turn: turn + 1 })),
    // El mismo texto dos veces seguidas se vuelve a anunciar.
    announcement: said.turn % 2 === 0 || said.text === "" ? said.text : `${said.text}\u00a0`
  };
};
