import { Children, isValidElement, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { gapValue, gridColumns, type KapiGap } from "./layoutPrimitives";
import { MASONRY_SLOTS } from "./masonrySlots";
import { MASONRY_ROW_UNIT } from "./masonryLogic";
import { useMasonrySpans } from "./useMasonrySpans";
import "./KapiMasonry.css";

/** Partes de `KapiMasonry` que acepta `classNames` (`root`, `item`). */
export type KapiMasonryClassNames = KapiClassNames<"masonry">;

export type KapiMasonryProps = HTMLAttributes<HTMLDivElement> & {
  /** Separación entre ítems, en los dos ejes: número = px, string = largo CSS. Default 12px. */
  gap?: KapiGap | undefined;
  /** Ancho mínimo de columna (número = px, string = largo CSS): `auto-fit` + `minmax`. Default 220px. */
  min?: number | string | undefined;
  /** Cantidad fija de columnas. Si se pasan `cols` y `min`, gana `cols`. */
  cols?: number | undefined;
  /**
   * Alto (px) de una fila de la grilla: el grano con el que se empaqueta. Más chico acomoda más
   * justo pero obliga al navegador a resolver más filas por ítem. Default `8`.
   */
  rowUnit?: number | undefined;
  /** Ref al contenedor de la grilla. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Clases por parte (`root`, `item`): `classNames={{ item: "mi-celda" }}`. Se suman a las propias,
   * sin reemplazarlas. Cada parte además lleva `data-slot="masonry-<parte>"`.
   */
  classNames?: KapiMasonryClassNames | undefined;
};

/**
 * Masonry: tarjetas de alto distinto que se acomodan en columnas sin dejar huecos verticales, con
 * el orden del DOM igual al orden visual por filas (1, 2, 3 / 4, 5, 6).
 *
 * Es UNA grilla CSS con los ítems en orden como hijos directos; el alto de cada ítem se mide y se
 * traduce en `grid-row-end: span N`. No hay contenedores de columna ni `columns` de CSS (que
 * ordenan por columna), así que el orden de tabulación y lo que anuncia un lector de pantalla
 * coinciden con el visual. Cada hijo de `children` queda envuelto en un `div` que es el ítem de la
 * grilla (un `Fragment` cuenta como un solo hijo). Antes de medir, o sin `ResizeObserver`, es una
 * grilla normal.
 */
export function KapiMasonry({
  gap,
  min,
  cols,
  rowUnit = MASONRY_ROW_UNIT,
  className,
  classNames,
  style,
  children,
  ref,
  ...rest
}: KapiMasonryProps) {
  const items = Children.toArray(children);
  const { spans, measured, register } = useMasonrySpans({ rowUnit, watch: [gap, items.length] });
  const gapCss = gapValue(gap);
  const columns = gridColumns(cols, min);
  const gridStyle = {
    ...(gapCss !== undefined && { "--kapi-masonry-gap": gapCss }),
    // Un grano inválido se omite: la variable queda sin definir y las filas vuelven a `auto`.
    ...(Number.isFinite(rowUnit) && rowUnit > 0 && { "--kapi-masonry-row": `${rowUnit}px` }),
    ...(columns !== undefined && { gridTemplateColumns: columns }),
    ...style
  } as CSSProperties;

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(MASONRY_SLOTS, "root", classNames, measured && "is-measured", className)}
      style={gridStyle}
    >
      {items.map((child, index) => (
        <div
          key={isValidElement(child) && child.key !== null ? child.key : index}
          ref={register(index)}
          {...slot(MASONRY_SLOTS, "item", classNames)}
          style={{ gridRowEnd: `span ${spans[index] ?? 1}` }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
