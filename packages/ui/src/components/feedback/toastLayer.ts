/**
 * Capa de los toasts sobre modales. `showModal()` pone el `<dialog>` en la top layer (le gana a
 * cualquier `z-index`) y deja `inert` todo lo que no está dentro del modal de arriba, aunque un
 * popover de afuera se pinte encima (verificado en Chrome: visible pero sin clic ni foco). Por eso
 * la región de toasts se muda adentro del modal de arriba (no inert, sigue en `.kapi`) y, como
 * `popover="manual"`, se vuelve a subir a la top layer para quedar encima de él.
 */

type MovableParent = HTMLElement & { moveBefore?: ((node: Node, child: Node | null) => void) | undefined };

/**
 * Mueve `node` al final de `target`. Con `moveBefore` (Chrome 133+) el nodo conserva su estado
 * (popover abierto, animaciones en curso, live region); sin él, `appendChild` lo re-inserta.
 */
export const moveNode = (node: HTMLElement, target: HTMLElement): void => {
  if (node.parentNode === target) return;
  const parent = target as MovableParent;
  if (typeof parent.moveBefore === "function" && node.isConnected && target.isConnected) {
    try {
      parent.moveBefore(node, null);
      return;
    } catch {
      // Documentos distintos u otro caso no soportado: se re-inserta.
    }
  }
  target.appendChild(node);
};

const isPopoverOpen = (el: Element): boolean => {
  try {
    return el.matches(":popover-open");
  } catch {
    return false;
  }
};

/**
 * Deja `el` (un `popover="manual"`) último en la top layer: arriba de todo lo abierto antes.
 * Ocultar y mostrar en la misma tarea no repinta ni corta las animaciones. Sin soporte de
 * popover no hace nada (la región queda `fixed` con su `z-index`).
 */
export const raisePopover = (el: HTMLElement): void => {
  if (typeof el.showPopover !== "function" || !el.isConnected) return;
  try {
    if (isPopoverOpen(el)) el.hidePopover();
    el.showPopover();
  } catch {
    // Popover inválido en este estado (p. ej. desconectado entre medio): queda como estaba.
  }
};
