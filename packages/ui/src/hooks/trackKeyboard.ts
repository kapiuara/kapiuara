import { activeElementOf, winOf } from "./ownerDocument";
import { onViewportChange } from "./rafThrottle";
import { keyboardInsets } from "./viewportInsetLogic";

/** Variables CSS (en `<html>`) con lo que el teclado del celular deja fuera de la vista, arriba y abajo. */
const TOP_VAR = "--kapi-keyboard-top";
const BOTTOM_VAR = "--kapi-keyboard-bottom";

const holders = new WeakMap<HTMLElement, number>();

/**
 * Mientras esté activo, publica en `<html>` cuánto tapa el teclado del celular: `dvh` no se entera de él, así
 * que un diálogo a pantalla completa lo descuenta con `var()`. Sin teclado las variables no existen. Al abrirse,
 * trae a la vista el campo con foco de `container`, que recién ahí cambió de alto. Devuelve el cleanup; con
 * varios a la vez, las variables se borran con el último.
 */
export const trackKeyboard = (container: HTMLElement): (() => void) => {
  const view = winOf(container);
  if (!view) return () => {};
  const root = container.ownerDocument.documentElement;
  let covered = 0;
  const write = (name: string, px: number) => {
    if (px > 0) root.style.setProperty(name, `${px}px`);
    else root.style.removeProperty(name);
  };
  const measure = () => {
    const insets = keyboardInsets(view.innerHeight, view.visualViewport);
    const top = insets?.top ?? 0;
    const bottom = insets?.bottom ?? 0;
    write(TOP_VAR, top);
    write(BOTTOM_VAR, bottom);
    const grew = top + bottom > covered;
    covered = top + bottom;
    if (!grew) return;
    const focused = activeElementOf(container);
    if (focused && focused !== container && container.contains(focused))
      focused.scrollIntoView?.({ block: "nearest" });
  };
  holders.set(root, (holders.get(root) ?? 0) + 1);
  measure();
  const stop = onViewportChange(measure, { target: view });
  return () => {
    stop();
    const left = (holders.get(root) ?? 1) - 1;
    holders.set(root, left);
    if (left > 0) return;
    write(TOP_VAR, 0);
    write(BOTTOM_VAR, 0);
  };
};
