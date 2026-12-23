import { useLayoutEffect, useRef, type FocusEvent as ReactFocusEvent, type RefObject } from "react";
import { activeElementOf } from "../../hooks/ownerDocument";

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled)";

const rowsIn = (box: HTMLElement): HTMLElement[] =>
  Array.from(box.querySelectorAll<HTMLElement>("[data-menu-index]"), (el) => el.closest("li") ?? el);

/**
 * El control enfocado puede desaparecer al usarlo (una acción que ya no aplica, el ítem que sale de
 * «Sin leer», el «Cargar más» de la última página) y el foco caería en `<body>`. Pasa al ítem que ocupa
 * su lugar; un control de afuera va al primero o al último, según de qué lado estaba. Sin ítems, al
 * contenedor.
 */
export const useRemovedFocus = (boxRef: RefObject<HTMLElement | null>) => {
  const last = useRef<{ el: HTMLElement; index: number } | null>(null);

  const locate = (box: HTMLElement, el: HTMLElement): number => {
    const rows = rowsIn(box);
    const index = rows.findIndex((row) => row.contains(el));
    if (index >= 0) return index;
    const first = rows[0];
    const above = first && el.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING;
    return above ? 0 : rows.length;
  };

  // Sin dependencias: cualquier render puede haber quitado el control.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const at = last.current;
    if (!box || !at) return;
    if (box.contains(at.el)) {
      at.index = locate(box, at.el);
      return;
    }
    last.current = null;
    const active = activeElementOf(box);
    if (active && active !== box.ownerDocument.body) return;
    const rows = rowsIn(box);
    const row = rows[Math.min(at.index, rows.length - 1)];
    const target = row?.querySelector<HTMLElement>(`[data-menu-index]:is(${FOCUSABLE})`);
    (target ?? row?.querySelector<HTMLElement>(FOCUSABLE) ?? box).focus();
  });

  return {
    onFocus: (e: ReactFocusEvent<HTMLElement>) => {
      const box = boxRef.current;
      const el = e.target as HTMLElement;
      last.current = box && el !== box && box.contains(el) ? { el, index: locate(box, el) } : null;
    },
    onBlur: () => {
      last.current = null;
    }
  };
};
