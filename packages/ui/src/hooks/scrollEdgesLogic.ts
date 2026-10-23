/** Eje de scroll. */
export type KapiuaraScrollAxis = "x" | "y";

/** Geometría de scroll de un eje (los valores del navegador: pueden ser fraccionarios). */
export type ScrollMetrics = {
  /** `scrollLeft` / `scrollTop`. */
  position: number;
  /** `clientWidth` / `clientHeight`. */
  clientSize: number;
  /** `scrollWidth` / `scrollHeight`. */
  scrollSize: number;
};

/** Qué bordes tienen más contenido fuera de vista. */
export type ScrollEdges = { start: boolean; end: boolean };

/**
 * Tolerancia en px. Los navegadores devuelven `scrollLeft` fraccionario con zoom o densidad no
 * entera, mientras `scrollWidth`/`clientWidth` van redondeados: comparar con `===` fallaría.
 */
export const DEFAULT_SCROLL_EDGE_TOLERANCE = 1;

/** Fracción del alto/ancho visible que avanza un "page" (el resto queda como solape de contexto). */
export const DEFAULT_PAGE_FRACTION = 0.85;

/** Máximo desplazamiento posible (nunca negativo). */
export const maxScroll = ({ clientSize, scrollSize }: Pick<ScrollMetrics, "clientSize" | "scrollSize">) =>
  Math.max(0, scrollSize - clientSize);

/**
 * ¿Hay más contenido antes (`start`) y/o después (`end`)? Sin desborde, ninguno. Un `position`
 * fuera de rango (rebote elástico de iOS/macOS) cuenta como en el borde. Sólo LTR: en RTL el
 * `scrollLeft` es negativo y su convención depende del navegador, así que no se interpreta acá.
 */
export const scrollEdges = (m: ScrollMetrics, tolerance = DEFAULT_SCROLL_EDGE_TOLERANCE): ScrollEdges => {
  const max = maxScroll(m);
  if (max <= tolerance) return { start: false, end: false };
  return { start: m.position > tolerance, end: m.position < max - tolerance };
};

/** Igualdad estructural de bordes (guarda para no re-renderizar con el mismo resultado). */
export const sameScrollEdges = (a: ScrollEdges, b: ScrollEdges) => a.start === b.start && a.end === b.end;

/** Cuánto avanza un "page" (px, al menos 1). */
export const pageSize = (clientSize: number, fraction = DEFAULT_PAGE_FRACTION): number =>
  Math.max(1, Math.round(clientSize * fraction));

/**
 * Posición destino de un "page" hacia atrás (`-1`) o adelante (`1`), acotada a `[0, max]`.
 */
export const pageTarget = (m: ScrollMetrics, direction: -1 | 1, fraction = DEFAULT_PAGE_FRACTION): number => {
  const next = m.position + direction * pageSize(m.clientSize, fraction);
  return Math.min(maxScroll(m), Math.max(0, next));
};

/**
 * Posición destino para dejar un ítem completamente visible con un margen, moviendo lo mínimo.
 * `itemStart`/`itemEnd` son los bordes del ítem relativos al borde inicial de la zona visible
 * (negativo = fuera por atrás; mayor a `clientSize` = fuera por adelante). Si ya está visible
 * devuelve la posición actual; si es más grande que la zona visible, alinea su inicio.
 */
export const revealTarget = (m: ScrollMetrics, item: { start: number; end: number }, padding = 0): number => {
  const max = maxScroll(m);
  let delta = 0;
  if (item.start < padding) {
    delta = item.start - padding;
  } else if (item.end > m.clientSize - padding) {
    // Sin pasarse: el inicio del ítem nunca debe quedar antes del margen.
    delta = Math.min(item.end - (m.clientSize - padding), item.start - padding);
  }
  return Math.min(max, Math.max(0, m.position + delta));
};
