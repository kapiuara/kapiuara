/**
 * Motor de virtualización (lógica pura): qué filas de una lista larga se dibujan según el scroll, con alto
 * fijo o con altos medidos por fila. Lo usan `KapiTable` (`virtual`), el menú de `KapiSelect` (`virtual`) y
 * `KapiTree` (`virtual`) a través de `useVirtualList`.
 *
 * Modelo: un `VirtualLayout` sabe dónde empieza cada fila (`offsetOf`) y qué fila hay en una altura
 * (`indexAt`). Con alto fijo es aritmética; con altos variables son sumas prefijas + búsqueda binaria,
 * y cada fila usa su alto medido (cacheado por clave, así ordenar o filtrar no pierde lo medido) o el
 * estimado mientras no se dibujó.
 */

/** Clave estable de una fila (id del dato): el alto medido se guarda por clave, no por posición. */
export type VirtualKey = string | number;

export type VirtualLayout = {
  /** Cantidad de filas. */
  count: number;
  /** Alto total de la lista (= `offsetOf(count)`). */
  total: number;
  /** Borde superior de la fila `index` (`0..count`). */
  offsetOf: (index: number) => number;
  /** Índice de la fila que contiene la altura `y`: el mayor `i` con `offsetOf(i) <= y` (`y < 0` → 0). */
  indexAt: (y: number) => number;
};

/** Filas a dibujar `[start, end)` + el relleno arriba y abajo que conserva el alto total. */
export type VirtualWindow = { start: number; end: number; padTop: number; padBottom: number };

/** Posición del scroll y alto visible del contenedor. */
export type VirtualScroll = { scrollTop: number; viewHeight: number };

/** Dónde dejar la fila al revelarla: `auto` solo scrollea lo justo (como `block: "nearest"`). */
export type VirtualAlign = "auto" | "start" | "center" | "end";

/** Filas extra por defecto arriba y abajo de lo visible. */
export const DEFAULT_OVERSCAN = 6;

/** Diferencia de alto (px) que se ignora al medir: evita re-renders por subpíxeles. */
export const MEASURE_TOLERANCE = 0.5;

/** Layout de alto fijo: todas las filas miden `size`. */
export const uniformLayout = (count: number, size: number): VirtualLayout => ({
  count,
  total: count * size,
  offsetOf: (index) => index * size,
  indexAt: (y) => (y <= 0 ? 0 : Math.floor(y / size))
});

/** Layout de altos variables: `sizes[i]` es el alto de la fila `i` (sumas prefijas + búsqueda binaria). */
export const measuredLayout = (sizes: ArrayLike<number>): VirtualLayout => {
  const count = sizes.length;
  const prefix = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) prefix[i + 1] = (prefix[i] ?? 0) + (sizes[i] ?? 0);
  const total = prefix[count] ?? 0;
  return {
    count,
    total,
    offsetOf: (index) => prefix[Math.max(0, Math.min(count, index))] ?? 0,
    indexAt: (y) => {
      if (y <= 0) return 0;
      if (y >= total) return count;
      let lo = 0;
      let hi = count;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if ((prefix[mid] ?? 0) <= y) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    }
  };
};

/** Alto de cada fila: el medido de su clave o, si no se midió, el estimado. */
export const resolveSizes = (
  keys: ReadonlyArray<VirtualKey>,
  measured: ReadonlyMap<VirtualKey, number>,
  estimate: number
): Float64Array => {
  const sizes = new Float64Array(keys.length);
  keys.forEach((key, i) => {
    sizes[i] = measured.get(key) ?? estimate;
  });
  return sizes;
};

/**
 * Ventana a dibujar. Arranca en la fila que está en `scrollTop` menos `overscan`, y dibuja las filas que
 * cubren `viewHeight` desde ahí más `overscan` de cada lado. Con un layout uniforme da exactamente lo mismo
 * que el cálculo de alto fijo anterior de la tabla (incluido el extra de arriba cuando está en el tope).
 */
export const computeWindow = (
  layout: VirtualLayout,
  { scrollTop, viewHeight, overscan = DEFAULT_OVERSCAN }: VirtualScroll & { overscan?: number | undefined }
): VirtualWindow => {
  const { count } = layout;
  if (count <= 0) return { start: 0, end: 0, padTop: 0, padBottom: 0 };
  const first = layout.indexAt(scrollTop);
  const endY = layout.offsetOf(first) + viewHeight;
  const last = layout.indexAt(endY);
  const visible = layout.offsetOf(last) >= endY ? last - first : last - first + 1;
  const start = Math.min(count, Math.max(0, first - overscan));
  const end = Math.min(count, start + Math.max(0, visible) + overscan * 2);
  return {
    start,
    end,
    padTop: layout.offsetOf(start),
    padBottom: Math.max(0, layout.total - layout.offsetOf(end))
  };
};

export const sameWindow = (a: VirtualWindow, b: VirtualWindow): boolean =>
  a.start === b.start && a.end === b.end;

/**
 * Próximo estado de scroll: `prev` (misma referencia) mientras la ventana no cambie, así el `setState`
 * funcional se saltea y scrollear dentro de una fila no re-renderiza.
 */
export const nextVirtualScroll = (
  prev: VirtualScroll,
  next: VirtualScroll,
  layout: VirtualLayout,
  overscan?: number
): VirtualScroll =>
  sameWindow(computeWindow(layout, { ...prev, overscan }), computeWindow(layout, { ...next, overscan }))
    ? prev
    : next;

/**
 * `scrollTop` que deja visible la fila `index`, o `null` si ya se ve entera (con `align: "auto"`). Se
 * acota al rango scrolleable.
 */
export const scrollTopToReveal = (
  layout: VirtualLayout,
  index: number,
  { scrollTop, viewHeight }: VirtualScroll,
  align: VirtualAlign = "auto"
): number | null => {
  if (index < 0 || index >= layout.count) return null;
  const top = layout.offsetOf(index);
  const bottom = layout.offsetOf(index + 1);
  const max = Math.max(0, layout.total - viewHeight);
  const clamp = (v: number) => Math.max(0, Math.min(max, v));
  switch (align) {
    case "start":
      return clamp(top);
    case "end":
      return clamp(bottom - viewHeight);
    case "center":
      return clamp(top - (viewHeight - (bottom - top)) / 2);
    default:
      if (top < scrollTop) return clamp(top);
      if (bottom > scrollTop + viewHeight) return clamp(bottom - viewHeight);
      return null;
  }
};

/** Un elemento dibujado de una fila (una fila puede tener varios: la de la tabla y su subfila). */
export type RenderedBox = { index: number; top: number; height: number };

/**
 * Alto de cada fila dibujada a partir de sus cajas en orden de DOM. Si la fila siguiente también está
 * dibujada, el alto es la distancia entre sus bordes superiores (incluye `gap`, márgenes y subfilas); si
 * no, la suma de sus cajas. Las medidas no positivas (fila oculta, jsdom sin layout) se descartan.
 */
export const sizesFromBoxes = (boxes: ReadonlyArray<RenderedBox>): Map<number, number> => {
  const firstTop = new Map<number, number>();
  const summed = new Map<number, number>();
  boxes.forEach(({ index, top, height }) => {
    if (!firstTop.has(index)) firstTop.set(index, top);
    summed.set(index, (summed.get(index) ?? 0) + height);
  });
  const out = new Map<number, number>();
  firstTop.forEach((top, index) => {
    const nextTop = firstTop.get(index + 1);
    const size = nextTop !== undefined && nextTop > top ? nextTop - top : (summed.get(index) ?? 0);
    if (size > 0) out.set(index, size);
  });
  return out;
};

/**
 * Guarda los altos medidos por clave. Devuelve el mismo `Map` si nada cambió más que la tolerancia, o uno
 * nuevo con los cambios.
 */
export const mergeMeasured = (
  measured: ReadonlyMap<VirtualKey, number>,
  sizes: ReadonlyMap<number, number>,
  keyOf: (index: number) => VirtualKey | undefined
): ReadonlyMap<VirtualKey, number> => {
  let next: Map<VirtualKey, number> | null = null;
  sizes.forEach((size, index) => {
    const key = keyOf(index);
    if (key === undefined) return;
    const old = measured.get(key);
    if (old !== undefined && Math.abs(old - size) <= MEASURE_TOLERANCE) return;
    next ??= new Map(measured);
    next.set(key, size);
  });
  return next ?? measured;
};

/**
 * `scrollTop` que mantiene quieto lo que se ve cuando cambian altos medidos. Las filas dibujadas ya ocupan su
 * alto real en el DOM; lo único que se mueve es el relleno de arriba, que mide `offsetOf(start)`. Se corrige
 * esa diferencia, con `start` = la primera fila dibujada (la misma antes y después).
 */
export const anchoredScrollTop = (
  before: VirtualLayout,
  after: VirtualLayout,
  scrollTop: number,
  start: number
): number => {
  if (scrollTop <= 0) return scrollTop;
  return Math.max(0, scrollTop + after.offsetOf(start) - before.offsetOf(start));
};
