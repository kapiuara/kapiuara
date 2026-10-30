/** Medidas (px) con las que se decide cuántas filas de la grilla ocupa un ítem del masonry. */
export type MasonryFit = {
  /** Alto del contenido del ítem, medido en el DOM, SIN la separación de abajo. */
  height: number;
  /** Alto de una fila de la grilla (`grid-auto-rows`). Es el grano del empaque. */
  rowUnit: number;
  /** Separación vertical entre ítems. La lleva el ítem abajo, no `row-gap` (ver abajo por qué). */
  gap: number;
};

/**
 * Cuántas filas de la grilla ocupa un ítem de alto `height`.
 *
 *     N = ceil((height + gap) / rowUnit)
 *
 * **La grilla tiene que llevar `row-gap: 0`, y la separación vertical la pone cada ítem abajo.**
 * No es un detalle de estilo: es lo que hace que `rowUnit` sirva para algo. Si `row-gap` no es
 * cero, cada una de las N filas que el ítem abarca suma su propia separación, el alto que recibe
 * pasa a ser `N·rowUnit + (N−1)·gap`, y el grano del empaque se vuelve `rowUnit + gap` en vez de
 * `rowUnit`. Con `rowUnit` 8 y `gap` 12 eso es un grano de 20px: el gap domina y achicar `rowUnit`
 * deja de mejorar nada. Con `row-gap: 0` el grano es `rowUnit` y el hueco máximo bajo un ítem es
 * `rowUnit − 1` px.
 *
 * Una medida que todavía no existe o no es un número válido devuelve **1**, no 0 ni `NaN`: con
 * `span 1` el ítem se ve como en una grilla normal, que es exactamente lo que tiene que pasar
 * antes de medir, sin `ResizeObserver`, o si alguien renderiza esto en un entorno sin layout. Un
 * `span 0` es inválido en CSS y un `NaN` tira el layout entero.
 */
export const masonrySpan = ({ height, rowUnit, gap }: MasonryFit): number => {
  const medido = [height, rowUnit, gap].every(Number.isFinite) && height > 0 && rowUnit > 0 && gap >= 0;
  if (!medido) return 1;
  return Math.max(1, Math.ceil((height + gap) / rowUnit));
};

/**
 * El alto de fila que se usa cuando el consumidor no fija uno.
 *
 * Es un compromiso entre dos extremos malos: una fila de 1px empaqueta perfecto pero obliga al
 * motor de grilla a resolver cientos de filas por ítem, y una fila grande deja huecos visibles
 * porque el alto de cada ítem se redondea para arriba hasta el múltiplo siguiente. Con 8 el hueco
 * máximo es 7px, por debajo del espaciado más chico del sistema.
 *
 * No es un token `--kapi-*` a propósito: no es una decisión de diseño visible, es el grano de una
 * cuenta interna. Lo que sí sale de tokens es el `gap`.
 */
export const MASONRY_ROW_UNIT = 8;
