import { useEffect, useRef, type RefObject } from "react";
import { exceedsDragThreshold, isDoubleRightClick, isInteractiveTarget, scrollableAxes } from "./rightClick";

export type UseDragScrollOptions = {
  /** Se dispara con DOBLE click derecho (sin arrastrar): abrir un menú custom ahí. */
  onMenu?: ((x: number, y: number) => void) | undefined;
};

/**
 * Drag-to-scroll con CLICK SECUNDARIO (derecho): mantené el botón derecho y
 * arrastrá para mover el scroll del elemento. El click izquierdo queda libre.
 * El menú nativo se suprime en el área; con doble click derecho se llama `onMenu`.
 * Devolvé el ref al contenedor scrolleable (`<div ref={ref} />`).
 */
export const useDragScroll = <T extends HTMLElement = HTMLDivElement>(
  options: UseDragScrollOptions = {}
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let down = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let sl = 0;
    let st = 0;
    // Ejes que scrollean, medidos una vez al apretar (getComputedStyle es caro en cada mousemove).
    let axes = { x: false, y: false };
    let lastMenu = 0;

    const onDown = (e: MouseEvent) => {
      if (e.button !== 2) return;
      if (isInteractiveTarget(e.target)) return;
      e.stopPropagation(); // el global (useGlobalRightClick) no debe duplicar este drag
      down = true;
      moved = false;
      startX = e.pageX;
      startY = e.pageY;
      sl = el.scrollLeft;
      st = el.scrollTop;
      axes = scrollableAxes(el);
    };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const dx = e.pageX - startX;
      const dy = e.pageY - startY;
      if (!moved && exceedsDragThreshold(dx, dy)) {
        moved = true;
        el.classList.add("kapi-grabbing");
      }
      if (moved) {
        e.preventDefault();
        // Sólo los ejes que scrollean: `overflow-x: hidden` no impide asignar `scrollLeft`, y el autor dijo no.
        if (axes.x) el.scrollLeft = sl - dx;
        if (axes.y) el.scrollTop = st - dy;
      }
    };
    const onUp = () => {
      down = false;
      el.classList.remove("kapi-grabbing");
    };
    const onContext = (e: MouseEvent) => {
      e.preventDefault(); // siempre suprimimos el menú nativo acá
      e.stopPropagation();
      if (moved) {
        moved = false;
        lastMenu = 0;
        return;
      }
      const now = Date.now();
      if (isDoubleRightClick(now, lastMenu)) {
        optsRef.current.onMenu?.(e.clientX, e.clientY);
        lastMenu = 0;
      } else {
        lastMenu = now;
      }
    };

    el.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    el.addEventListener("contextmenu", onContext);
    return () => {
      el.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      el.removeEventListener("contextmenu", onContext);
    };
  }, []);

  return ref;
};
