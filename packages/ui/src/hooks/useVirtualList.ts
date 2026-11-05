import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  anchoredScrollTop,
  computeWindow,
  DEFAULT_OVERSCAN,
  measuredLayout,
  mergeMeasured,
  nextVirtualScroll,
  resolveSizes,
  scrollTopToReveal,
  sizesFromBoxes,
  uniformLayout,
  type RenderedBox,
  type VirtualAlign,
  type VirtualKey,
  type VirtualLayout,
  type VirtualScroll,
  type VirtualWindow
} from "./virtualListLogic";

/** Reintentos de `scrollToIndex` mientras los altos medidos siguen cambiando (corta un ida y vuelta). */
const MAX_REVEAL_TRIES = 8;

/** Atributo que marca cada elemento dibujado de una fila virtual con su índice. */
export const VIRTUAL_INDEX_ATTR = "data-vindex";

export type UseVirtualListOptions = {
  /** Apagado: la ventana es la lista entera, sin relleno ni medición. */
  enabled: boolean;
  /** Cantidad de filas. */
  count: number;
  /** El contenedor que scrollea (y donde se buscan las filas dibujadas). */
  scrollRef: RefObject<HTMLElement | null>;
  /** Alto por fila en px: el fijo con `measure: false`, el estimado mientras no se midió con `measure`. */
  estimate: number;
  /** Mide cada fila dibujada (alto variable). Sin esto todas miden `estimate`. */
  measure?: boolean | undefined;
  /** Clave de cada fila (memoizada): el alto medido se guarda por clave. Sin esto, por índice. */
  keys?: ReadonlyArray<VirtualKey> | undefined;
  /** Filas extra de cada lado. */
  overscan?: number | undefined;
  /** Alto visible a usar mientras el contenedor no tiene alto (primer render, jsdom). */
  fallbackViewHeight: number;
};

export type VirtualList = VirtualWindow & {
  layout: VirtualLayout;
  /** Para el `onScroll` del contenedor. */
  onScroll: () => void;
  /** Scrollea lo necesario para que la fila `index` quede dibujada y visible. */
  scrollToIndex: (index: number, align?: VirtualAlign) => void;
};

/**
 * Ventana de una lista virtual sobre `virtualListLogic`. Cada elemento dibujado de la fila `i` lleva
 * `data-vindex={i}`; con `measure` se miden después de cada render (y con `ResizeObserver` si cambian), el
 * scroll se ancla a la fila de arriba cuando cambia un alto anterior, y `scrollToIndex` reintenta tras medir
 * para que la fila pedida quede a la vista aunque el estimado fuera otro.
 */
export function useVirtualList({
  enabled,
  count,
  scrollRef,
  estimate,
  measure = false,
  keys,
  overscan = DEFAULT_OVERSCAN,
  fallbackViewHeight
}: UseVirtualListOptions): VirtualList {
  const [scroll, setScroll] = useState<VirtualScroll>({ scrollTop: 0, viewHeight: fallbackViewHeight });
  /* Altos medidos por clave; `version` avisa que cambiaron (el Map vive en un ref para comparar sin render). */
  const measured = useRef<ReadonlyMap<VirtualKey, number>>(new Map());
  const [version, setVersion] = useState(0);
  const measuring = enabled && measure;

  const layout = useMemo<VirtualLayout>(() => {
    if (!measuring || estimate <= 0) return uniformLayout(count, Math.max(estimate, 0));
    const list = keys ?? Array.from({ length: count }, (_, i) => i);
    return measuredLayout(resolveSizes(list.slice(0, count), measured.current, estimate));
    // `version` cambia cuando cambia `measured.current`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measuring, count, estimate, keys, version]);

  const win: VirtualWindow =
    enabled && estimate > 0
      ? computeWindow(layout, { ...scroll, overscan })
      : { start: 0, end: count, padTop: 0, padBottom: 0 };

  const latest = useRef({ layout, overscan, keys, fallbackViewHeight });
  latest.current = { layout, overscan, keys, fallbackViewHeight };
  const pending = useRef<{ index: number; align: VirtualAlign; tries: number } | null>(null);

  const read = useCallback(
    (el: HTMLElement): VirtualScroll => ({
      scrollTop: el.scrollTop,
      viewHeight: el.clientHeight || latest.current.fallbackViewHeight
    }),
    []
  );
  const commit = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const next = read(el);
    setScroll((prev) => nextVirtualScroll(prev, next, latest.current.layout, latest.current.overscan));
  }, [scrollRef, read]);

  const reveal = useCallback(
    (index: number, align: VirtualAlign) => {
      const el = scrollRef.current;
      if (!el) return;
      const target = scrollTopToReveal(latest.current.layout, index, read(el), align);
      if (target !== null && Math.abs(target - el.scrollTop) >= 1) el.scrollTop = target;
      commit();
    },
    [scrollRef, read, commit]
  );

  const scrollToIndex = useCallback(
    (index: number, align: VirtualAlign = "auto") => {
      if (!enabled) return;
      pending.current = { index, align, tries: MAX_REVEAL_TRIES };
      reveal(index, align);
    },
    [enabled, reveal]
  );

  /* Alto visible al montar y cuando cambia el contenedor. */
  useLayoutEffect(() => {
    if (enabled) commit();
  }, [enabled, commit, estimate]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!enabled || !el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => commit());
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled, scrollRef, commit]);

  /* Medición de lo dibujado: tras cada render y cuando una fila cambia de alto. */
  const measureNow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const boxes: RenderedBox[] = [];
    el.querySelectorAll<HTMLElement>(`[${VIRTUAL_INDEX_ATTR}]`).forEach((node) => {
      const index = Number(node.getAttribute(VIRTUAL_INDEX_ATTR));
      // Medidas de layout (`offset*`), no `getBoundingClientRect`: una animación de entrada con `scale`
      // (el menú del Select, el demo) achicaría las cajas y el alto guardado quedaría corto.
      if (Number.isFinite(index)) boxes.push({ index, top: node.offsetTop, height: node.offsetHeight });
    });
    const sizes = sizesFromBoxes(boxes);
    const { keys: list } = latest.current;
    const next = mergeMeasured(measured.current, sizes, (i) => (list ? list[i] : i));
    if (next === measured.current) {
      // Lo dibujado ya mide lo que dice el layout: una última pasada deja la fila pedida en su lugar (antes el
      // navegador pudo acotar el scroll al alto del DOM viejo) y se suelta el pedido.
      const job = pending.current;
      pending.current = null;
      if (job) reveal(job.index, job.align);
      return;
    }
    measured.current = next;
    setVersion((v) => v + 1);
  }, [scrollRef, reveal]);

  /*
   * Tras cada render, en este orden: (1) si cambió un alto medido, reintentar la fila pedida o, si no hay
   * pedido, anclar el scroll a la fila de arriba; (2) medir lo dibujado (si cambió algo, otro render repite).
   * El orden importa: anclar después de medir pisaría el reintento de la fila pedida.
   */
  const prevLayout = useRef(layout);
  const prevStart = useRef(win.start);
  const rowObserver = useRef<ResizeObserver | null>(null);
  const drawnStart = win.start;
  useLayoutEffect(() => {
    const before = prevLayout.current;
    const startBefore = prevStart.current;
    prevLayout.current = layout;
    prevStart.current = drawnStart;
    if (!measuring) return;
    const el = scrollRef.current;
    if (!el) return;
    if (before !== layout && before.count === layout.count) {
      const job = pending.current;
      if (job && job.tries > 0) {
        job.tries -= 1;
        reveal(job.index, job.align);
      } else {
        pending.current = null;
        // Sólo con la misma primera fila: si la ventana se movió, el relleno nuevo ya sale del layout nuevo.
        if (startBefore === drawnStart) {
          const top = anchoredScrollTop(before, layout, el.scrollTop, drawnStart);
          if (Math.abs(top - el.scrollTop) >= 1) el.scrollTop = top;
        }
        commit();
      }
    }
    measureNow();
    if (typeof ResizeObserver === "undefined") return;
    rowObserver.current ??= new ResizeObserver(() => measureNow());
    const ro = rowObserver.current;
    ro.disconnect();
    el.querySelectorAll(`[${VIRTUAL_INDEX_ATTR}]`).forEach((node) => ro.observe(node));
  });
  useEffect(() => () => rowObserver.current?.disconnect(), []);

  return { ...win, layout, onScroll: commit, scrollToIndex };
}
