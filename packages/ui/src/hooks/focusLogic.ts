import { activeElementOf } from "./ownerDocument";

// Foco dentro de overlays (diálogos no nativos, tour, sheets): qué es enfocable y la trampa de Tab.

/** Selector de elementos enfocables con Tab (sin `tabindex="-1"` ni deshabilitados). */
export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']"
].join(",");

/** Elementos enfocables con Tab dentro de `container`, en orden del DOM (ignora los de subárboles `inert`). */
export const focusableWithin = (container: Element | null): HTMLElement[] =>
  container
    ? Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.closest("[inert]") && el.tabIndex >= 0
      )
    : [];

/**
 * Índice a enfocar al apretar Tab dentro de una trampa de foco (con vuelta). `current` -1 = el foco
 * está en el contenedor u otro lado: Tab va al primero y Shift+Tab al último. -1 si no hay enfocables.
 */
export const nextTrapIndex = (count: number, current: number, shift: boolean): number => {
  if (count === 0) return -1;
  if (current < 0) return shift ? count - 1 : 0;
  return shift ? (current - 1 + count) % count : (current + 1) % count;
};

/**
 * Atrapa Tab dentro de `container`: mueve el foco al siguiente/anterior enfocable con vuelta. Sin
 * enfocables, deja el foco en el contenedor. Devuelve `true` si manejó la tecla.
 */
export const trapTabKey = (
  e: { key: string; shiftKey: boolean; preventDefault: () => void },
  container: HTMLElement | null
): boolean => {
  if (e.key !== "Tab" || !container) return false;
  e.preventDefault();
  const items = focusableWithin(container);
  const current = items.indexOf(activeElementOf(container) as HTMLElement);
  const next = nextTrapIndex(items.length, current, e.shiftKey);
  (next < 0 ? container : items[next])?.focus();
  return true;
};
