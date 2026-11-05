import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { railOverflowCounts } from "./railLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";

type Options = {
  /** Sólo en la barra inferior móvil; en el rail vertical no se esconde nada. */
  enabled: boolean;
  /** Ítems (sin divisores) de la zona del medio. */
  count: number;
  /** Divisores de la zona del medio. */
  separators: number;
};

const px = (value: string): number => Number.parseFloat(value);

/**
 * Cuántos ítems de la zona del medio entran en la barra inferior, medido en el DOM (la decisión es
 * `railOverflowCounts`). Mide en el layout effect, antes de pintar, y de nuevo cuando la zona cambia de
 * tamaño. `null`: no se midió (o no aplica) y se muestra todo. El ancho de un ítem es su `min-width` (el
 * piso táctil): su ancho real crece para repartir el sobrante y no sirve de medida.
 */
export const useRailOverflow = (
  zoneRef: RefObject<HTMLElement | null>,
  { enabled, count, separators }: Options
): number | null => {
  const [visible, setVisible] = useState<number | null>(null);
  // Costo de un divisor, recordado de cuando se vio uno: al esconder ítems puede no haber ninguno en pantalla.
  const separatorCost = useRef(0);

  const measure = useCallback(() => {
    const zone = zoneRef.current;
    if (!zone || !enabled) return;
    const zoneStyle = computedStyleOf(zone);
    const gap = px(zoneStyle.columnGap);
    const safeGap = Number.isFinite(gap) ? gap : 0;
    const sep = zone.querySelector<HTMLElement>(".kapi-rail__sep");
    if (sep) {
      const sepStyle = computedStyleOf(sep);
      const margins = (px(sepStyle.marginLeft) || 0) + (px(sepStyle.marginRight) || 0);
      separatorCost.current = sep.offsetWidth + margins + safeGap;
    }
    const item = zone.querySelector<HTMLElement>(".kapi-rail__item");
    const { visible: next } = railOverflowCounts({
      available: zone.clientWidth - (px(zoneStyle.paddingLeft) || 0) - (px(zoneStyle.paddingRight) || 0),
      itemWidth: item ? px(computedStyleOf(item).minWidth) : Number.NaN,
      gap: safeGap,
      count,
      reserved: separators * separatorCost.current
    });
    setVisible((prev) => (prev === next ? prev : next));
  }, [zoneRef, enabled, count, separators]);

  useLayoutEffect(() => {
    measure();
    const zone = zoneRef.current;
    if (!enabled || !zone || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(zone);
    return () => observer.disconnect();
  }, [measure, zoneRef, enabled]);

  return enabled ? visible : null;
};
