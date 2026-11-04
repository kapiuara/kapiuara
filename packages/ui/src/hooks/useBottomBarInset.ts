import { useEffect } from "react";
import { rafThrottle } from "./rafThrottle";
import { bottomBarInset, VIEWPORT_INSET_BOTTOM_VAR } from "./viewportInsetLogic";

/**
 * Publica en `<html>` (`--kapi-viewport-inset-bottom`) cuánto ocupa `el` al pie de la ventana, para que
 * menús, popovers y el FAB queden por encima de una barra inferior (el rail del shell en el celular).
 * Mide con `ResizeObserver` y en cada resize de la ventana (un frame); al apagarse o desmontarse borra la
 * variable.
 */
export const useBottomBarInset = (el: HTMLElement | null, enabled: boolean): void => {
  useEffect(() => {
    if (!el || !enabled) return undefined;
    const root = document.documentElement;
    const measure = () => {
      const inset = bottomBarInset(el.getBoundingClientRect(), {
        width: window.innerWidth,
        height: window.innerHeight
      });
      if (inset > 0) root.style.setProperty(VIEWPORT_INSET_BOTTOM_VAR, `${inset}px`);
      else root.style.removeProperty(VIEWPORT_INSET_BOTTOM_VAR);
    };
    measure();
    const onResize = rafThrottle(measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    ro?.observe(el);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      onResize.cancel();
      root.style.removeProperty(VIEWPORT_INSET_BOTTOM_VAR);
    };
  }, [el, enabled]);
};
