import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { railVisibleByWidths } from "./railLogic";
import { computedStyleOf, docOf } from "../../hooks/ownerDocument";

type Options = {
  /** Sólo en la barra inferior móvil; en el rail vertical no se esconde nada. */
  enabled: boolean;
  /** Ids de los ítems (sin divisores) de la zona del medio, en orden. */
  ids: readonly string[];
  /** Ids de los ítems que están dibujados ahora en la zona, en el orden del DOM. */
  shownIds: RefObject<readonly string[]>;
  /** Id del ítem activo, si está en la zona del medio. */
  activeId: string | undefined;
  /** Divisores de la zona del medio. */
  separators: number;
  /** Tope de ítems a la vista antes del «Más» (ver `railVisibleByWidths`). */
  max?: number | undefined;
};

const px = (value: string): number => Number.parseFloat(value) || 0;

/** Ancho natural de una caja: el contenido sin cortar (`scrollWidth` de la etiqueta) más el relleno, nunca menos que su piso. */
const naturalWidth = (box: HTMLElement, label: HTMLElement | null): number => {
  const style = computedStyleOf(box);
  const floor = px(style.minWidth);
  if (!label) return floor;
  return Math.max(floor, label.scrollWidth + px(style.paddingLeft) + px(style.paddingRight));
};

/**
 * Cuántos ítems de la zona del medio entran en la barra inferior con su etiqueta entera en una línea, medido en
 * el DOM (la decisión es `railVisibleByWidths`). El ancho de un ítem es el NATURAL —el `scrollWidth` de su
 * etiqueta, que no se parte (`white-space: nowrap`), más el relleno— y nunca menos que su `min-width` (el
 * piso táctil): el ancho real crece para repartir el sobrante y no sirve de medida.
 *
 * Un ítem que está en el «Más» no está en el DOM, así que su ancho se recuerda de la última vez que se vio
 * (por id); uno que nunca se vio cuenta como el piso táctil hasta que se dibuje. Por eso mide en
 * cada render (antes de pintar) y converge: un cambio de cuenta dibuja otros ítems, que se miden y se
 * recuerdan. `null`: no se midió (o no aplica) y se muestra todo.
 */
export const useRailOverflow = (
  zoneRef: RefObject<HTMLElement | null>,
  { enabled, ids, shownIds, activeId, separators, max }: Options
): number | null => {
  const [visible, setVisible] = useState<number | null>(null);
  // Anchos recordados por id: un ítem que pasó al «Más» ya no está en el DOM para medirlo.
  const widths = useRef(new Map<string, number>());
  // Costo de un divisor y ancho del «Más», recordados de cuando se vieron: pueden no estar en pantalla.
  const separatorCost = useRef(0);
  const moreWidth = useRef(Number.NaN);
  const idsKey = ids.join("\u0000");

  const measure = useCallback(() => {
    const zone = zoneRef.current;
    if (!zone || !enabled) return;
    const zoneStyle = computedStyleOf(zone);
    const gap = px(zoneStyle.columnGap);
    const sep = zone.querySelector<HTMLElement>(".kapi-rail__sep");
    if (sep) {
      const sepStyle = computedStyleOf(sep);
      separatorCost.current = sep.offsetWidth + px(sepStyle.marginLeft) + px(sepStyle.marginRight) + gap;
    }
    const items = Array.from(zone.querySelectorAll<HTMLElement>(".kapi-rail__item"));
    const drawn = shownIds.current;
    let floor = Number.NaN;
    items.forEach((item, i) => {
      const id = drawn[i];
      floor = px(computedStyleOf(item).minWidth);
      if (id === undefined) return;
      const label = item.querySelector<HTMLElement>(".kapi-rail__label");
      widths.current.set(id, naturalWidth(item, label));
    });
    const fallback = Number.isFinite(floor) ? floor : Number.NaN;
    // El «Más» es un ítem más: nunca menos que el piso táctil de los ítems.
    const moreBtn = zone.querySelector<HTMLElement>(".kapi-rail__more > .kapi-btn");
    if (moreBtn) {
      const natural = naturalWidth(moreBtn, moreBtn.querySelector(".kapi-rail__label"));
      moreWidth.current = Number.isFinite(fallback) ? Math.max(fallback, natural) : natural;
    }
    const order = idsKey === "" ? [] : idsKey.split("\u0000");
    const next = railVisibleByWidths({
      available: zone.clientWidth - px(zoneStyle.paddingLeft) - px(zoneStyle.paddingRight),
      gap,
      widths: order.map((id) => widths.current.get(id) ?? fallback),
      moreWidth: Number.isFinite(moreWidth.current) ? moreWidth.current : fallback,
      reserved: separators * separatorCost.current,
      max,
      activeIndex: activeId === undefined ? undefined : order.indexOf(activeId)
    });
    setVisible((prev) => (prev === next ? prev : next));
  }, [zoneRef, enabled, idsKey, shownIds, activeId, separators, max]);

  // Sin deps a propósito: mide en cada render para recordar los anchos de los ítems recién dibujados. El
  // `setVisible` con guarda de igualdad corta el ciclo.
  useLayoutEffect(() => {
    measure();
  });

  useLayoutEffect(() => {
    const zone = zoneRef.current;
    if (!enabled || !zone || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(zone);
    // Una fuente que termina de cargar cambia el ancho natural de las etiquetas sin cambiar el de la zona (las
    // etiquetas están recortadas a su ítem), así que el observer no se entera: se vuelve a medir.
    const fonts = docOf(zone)?.fonts;
    let live = true;
    const onFonts = () => {
      if (live) measure();
    };
    fonts?.ready.then(onFonts, () => {});
    fonts?.addEventListener?.("loadingdone", onFonts);
    return () => {
      live = false;
      observer.disconnect();
      fonts?.removeEventListener?.("loadingdone", onFonts);
    };
  }, [measure, zoneRef, enabled]);

  return enabled ? visible : null;
};
