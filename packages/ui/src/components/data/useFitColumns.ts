import { useEffect, useState, type RefObject } from "react";

/**
 * ¿La tabla desborda su área en horizontal? 1px de tolerancia: los anchos de columna son
 * fraccionarios y `scrollWidth` redondea para arriba.
 */
export const overflowsInline = (scrollWidth: number, boxWidth: number): boolean =>
  boxWidth > 0 && scrollWidth > boxWidth + 1;

/**
 * Ajustar columnas al ancho: las celdas de la base no parten líneas (cada columna abraza su
 * contenido), así que una tabla con texto largo desbordaba su área y la columna de acciones fija
 * se pintaba encima de la de al lado, que quedaba cortada a cuchillo («Facultad de Human»), o la
 * última columna salía de cuadro («Ver detalle» → «Ver»). Cuando eso pasa, la tabla deja partir
 * líneas a las celdas de datos y el reparto automático de la tabla achica las columnas hasta que
 * entren; sólo si ni así entran queda el scroll.
 *
 * No se apaga al dejar de desbordar (se apagaría justo por haberse prendido, y oscilaría): con
 * lugar de sobra, partir líneas no cambia nada, porque cada columna ya recibe su ancho natural.
 * Se vuelve a evaluar cuando cambian las columnas (`deps`).
 */
export const useFitColumns = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  deps: unknown
): boolean => {
  const [fit, setFit] = useState(false);
  useEffect(() => {
    setFit(false);
    const el = ref.current;
    if (!el || !enabled) return undefined;
    const check = () => {
      if (overflowsInline(el.scrollWidth, el.clientWidth)) setFit(true);
    };
    check();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    const table = el.querySelector("table");
    if (table) ro.observe(table);
    return () => ro.disconnect();
  }, [ref, enabled, deps]);
  return fit;
};
