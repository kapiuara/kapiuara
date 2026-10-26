import { useEffect, useRef } from "react";
import {
  exceedsDragThreshold,
  findScrollableAncestor,
  isDoubleRightClick,
  isInteractiveTarget,
  scrollableAxes,
  shouldInterceptContextMenu
} from "./rightClick";

export type UseGlobalRightClickOptions = {
  /** Doble click derecho (sin arrastrar) → posición para abrir el menú del sistema. */
  onMenu?: ((x: number, y: number) => void) | undefined;
  /** Desactivá la mecánica completa (incluida la supresión del menú nativo). */
  enabled?: boolean | undefined;
};

/**
 * Interacción GLOBAL con botón derecho (la usa KapiShell):
 *  - arrastrar con el derecho → scrollea el contenedor scrolleable bajo el cursor.
 *  - doble click derecho (sin arrastrar) → `onMenu(x, y)` (menú custom del sistema).
 *  - se suprime el menú nativo del navegador, salvo en táctil (long-press de Android).
 * Los contenedores con `useDragScroll` manejan su propio drag/menú (cortan la propagación).
 */
export const useGlobalRightClick = ({ onMenu, enabled = true }: UseGlobalRightClickOptions = {}): void => {
  const onMenuRef = useRef(onMenu);
  onMenuRef.current = onMenu;

  useEffect(() => {
    if (!enabled) return undefined;

    let last = 0;
    let down = false;
    let moved = false;
    let target: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let sl = 0;
    let st = 0;
    // Ejes que scrollean, medidos una vez al apretar (getComputedStyle es caro en cada mousemove).
    let axes = { x: false, y: false };
    let lastPointerType: string | null = null;

    const onPointerDown = (e: PointerEvent) => {
      lastPointerType = e.pointerType;
    };
    const onDown = (e: MouseEvent) => {
      if (e.button !== 2) return;
      if (isInteractiveTarget(e.target)) return;
      target = findScrollableAncestor(e.target);
      if (!target) return;
      down = true;
      moved = false;
      startX = e.pageX;
      startY = e.pageY;
      sl = target.scrollLeft;
      st = target.scrollTop;
      axes = scrollableAxes(target);
    };
    const onMove = (e: MouseEvent) => {
      if (!down || !target) return;
      const dx = e.pageX - startX;
      const dy = e.pageY - startY;
      if (!moved && exceedsDragThreshold(dx, dy)) {
        moved = true;
        document.body.style.userSelect = "none";
      }
      if (moved) {
        e.preventDefault();
        // Sólo los ejes que scrollean: `overflow-x: hidden` no impide asignar `scrollLeft`, y el autor dijo no.
        if (axes.x) target.scrollLeft = sl - dx;
        if (axes.y) target.scrollTop = st - dy;
      }
    };
    const onUp = () => {
      down = false;
      target = null;
      document.body.style.userSelect = "";
    };
    const onCtx = (e: MouseEvent) => {
      const pointerType = "pointerType" in e ? (e as PointerEvent).pointerType : undefined;
      if (!shouldInterceptContextMenu(pointerType, lastPointerType)) return; // menú nativo táctil
      e.preventDefault();
      if (moved) {
        moved = false;
        last = 0;
        return; // veníamos arrastrando: no es menú
      }
      const now = Date.now();
      if (isDoubleRightClick(now, last)) {
        onMenuRef.current?.(e.clientX, e.clientY);
        last = 0;
      } else {
        last = now;
      }
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("contextmenu", onCtx);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("contextmenu", onCtx);
    };
  }, [enabled]);
};
