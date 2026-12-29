import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { masonrySpan } from "./masonryLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";
import { layoutSizeOf } from "../../hooks/layoutSize";

type Options = {
  /** Alto (px) de una fila de la grilla: el grano del empaque. */
  rowUnit: number;
  /** Cosas que no cambian el tamaño de un ítem pero sí su cuenta (la separación, la cantidad): fuerzan a medir de nuevo. */
  watch: readonly unknown[];
};

type Result = {
  /** Filas que ocupa cada ítem, por índice. Un índice que todavía no se midió vale 1 (`spans[i] ?? 1`). */
  spans: readonly number[];
  /** Si se midió al menos un ítem con alto real. Antes de eso la grilla se comporta como una normal. */
  measured: boolean;
  /** Ref (estable por índice) que registra el elemento de un ítem para medirlo y observarlo. */
  register: (index: number) => (element: HTMLElement | null) => void;
};

type Snapshot = { spans: readonly number[]; measured: boolean };

const INITIAL: Snapshot = { spans: [], measured: false };

const same = (a: Snapshot, b: Snapshot): boolean =>
  a.measured === b.measured && a.spans.length === b.spans.length && a.spans.every((s, i) => s === b.spans[i]);

/**
 * Cuántas filas de la grilla ocupa cada ítem del masonry, medido en el DOM (la cuenta es
 * `masonrySpan`). Mide en el layout effect, antes de pintar, y de nuevo cuando CUALQUIER ítem cambia
 * de tamaño.
 *
 * Se observa cada ítem y no el contenedor, y no es un detalle: cuando entra la webfont o carga una
 * imagen cambia el alto de ESE ítem, pero el contenedor no cambia de tamaño (su ancho lo fija la
 * columna), así que un observer en el contenedor no se entera y el ítem queda mal empacado para
 * siempre. Es una sola instancia de `ResizeObserver` con todos los ítems adentro.
 *
 * La separación vertical es el `margin-bottom` USADO del ítem (el CSS lo iguala al `gap` de la
 * grilla), leído del DOM: así vale cualquier largo CSS (`"1rem"`, `var(--x)`) sin parsearlo acá.
 *
 * Sin `ResizeObserver` se mide una vez y no se reacciona a cambios; sin layout (alto 0) `measured`
 * queda en `false` y cada ítem en `span 1`.
 */
export const useMasonrySpans = ({ rowUnit, watch }: Options): Result => {
  const [snapshot, setSnapshot] = useState<Snapshot>(INITIAL);
  const items = useRef(new Map<number, HTMLElement>());
  const observer = useRef<ResizeObserver | null>(null);
  const callbacks = useRef(new Map<number, (element: HTMLElement | null) => void>());

  const measure = useCallback(() => {
    const entries = [...items.current.entries()];
    const first = entries[0]?.[1];
    // Todos los ítems llevan el mismo margin-bottom: se lee una vez en vez de una por ítem.
    const gap = first ? Number.parseFloat(computedStyleOf(first).marginBottom) : Number.NaN;
    const spans: number[] = [];
    let measured = false;
    for (const [index, element] of entries) {
      const { height } = layoutSizeOf(element);
      if (height > 0) measured = true;
      spans[index] = masonrySpan({ height, rowUnit, gap });
    }
    // Un índice sin ítem (hueco) no puede quedar `undefined` en el array: se rellena con 1.
    const next: Snapshot = { spans: Array.from(spans, (s) => s ?? 1), measured };
    setSnapshot((prev) => (same(prev, next) ? prev : next));
  }, [rowUnit]);

  const register = useCallback((index: number) => {
    let callback = callbacks.current.get(index);
    if (!callback) {
      callback = (element) => {
        const previous = items.current.get(index);
        if (previous && previous !== element) observer.current?.unobserve(previous);
        if (element) {
          items.current.set(index, element);
          observer.current?.observe(element);
        } else {
          items.current.delete(index);
        }
      };
      callbacks.current.set(index, callback);
    }
    return callback;
  }, []);

  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    observer.current = ro;
    items.current.forEach((element) => ro.observe(element));
    return () => {
      ro.disconnect();
      observer.current = null;
    };
  }, [measure]);

  useLayoutEffect(measure, [measure, ...watch]);

  return { spans: snapshot.spans, measured: snapshot.measured, register };
};
