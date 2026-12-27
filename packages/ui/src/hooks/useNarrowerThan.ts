import { useLayoutEffect, useState, type RefObject } from "react";
import { computedStyleOf } from "./ownerDocument";

/**
 * Si la caja de contenido del elemento mide menos de `width` px, igual que una container query. Sin layout
 * (jsdom, SSR) o con `enabled` en `false` es `false`.
 */
export function useNarrowerThan(
  ref: RefObject<HTMLElement | null>,
  width: number,
  enabled: boolean
): boolean {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    const update = () => {
      const style = computedStyleOf(el);
      const inner =
        el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      setNarrow(inner > 0 && inner < width);
    };
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, width, enabled]);
  return enabled && narrow;
}
