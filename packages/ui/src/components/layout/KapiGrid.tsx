import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { joinClasses } from "../rootProps";
import { gridSpanStyle, normalizeColumns, stacksOnNarrow, type KapiBreakpoint } from "./gridSpanLogic";
import {
  gridMin,
  gridProps,
  type KapiGap,
  type KapiGridMin,
  type KapiLayoutDensity
} from "./layoutPrimitives";
import { useGridBreakpoint } from "./useGridBreakpoint";
import "./layout-primitives.css";
import "./gridSpan.css";

export type KapiGridProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz de la grilla. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Densidad con nombre: `none` pega (dos renglones de un dato), `compact` junta, `relaxed` separa. Sin esto, el espacio lo decide el
   * contexto (la columna de la página, un formulario, un diálogo, una pila dentro de otra).
   */
  density?: KapiLayoutDensity | undefined;
  /**
   * Espacio entre celdas, en desuso: 16px por defecto (y en un formulario), `density` lo ajusta con
   * nombre (8px `compact`, 20px `relaxed`). Un nombre de la escala, número = px o largo CSS siguen andando.
   */
  gap?: KapiGap | undefined;
  /**
   * Espacio entre filas, para el caso en que los dos ejes no significan lo mismo (los renglones de un
   * mismo dato, las columnas de datos distintos). Pisa a `gap` sólo en las filas; las columnas siguen con
   * `gap`, `density` o el contexto. Mismos valores que `gap`. Un `gap` de dos valores (`"4px 8px"`) no se combina con esta prop.
   */
  rowGap?: KapiGap | undefined;
  /**
   * Espacio entre columnas. Pisa a `gap` sólo en las columnas; las filas siguen con `gap`, `density` o
   * el contexto. Mismos valores que `gap`. Las columnas entran al cálculo del ancho de `responsive` y
   * de los `offset` de `columns`, así que esto también mueve cuántas caben.
   */
  columnGap?: KapiGap | undefined;
  /**
   * Ancho mínimo de la tarjeta que se repite (`auto-fit` + `minmax`): `"xs"` 160px (cifras: cinco en
   * una fila de 960px), `"sm"` 220px (el default), `"md"` 280px, `"lg"` 340px. Número = px o largo
   * CSS siguen andando, en desuso.
   */
  min?: KapiGridMin | number | (string & {}) | undefined;
  /**
   * La última fila se reparte todo el ancho: con cinco tarjetas y lugar para cuatro, la quinta no queda
   * sola con el resto vacío. Las de esa fila son más anchas que las de arriba. Sólo cuando las columnas salen de `min`, no con `cols` ni `columns`.
   * @default false
   */
  fillLastRow?: boolean | undefined;
  /** Cantidad fija de columnas. Si se pasan `cols` y `min`, gana `cols`. */
  cols?: number | undefined;
  /**
   * Responde al ancho de su contenedor en vez del viewport: con `cols`, pone hasta `cols` columnas y
   * menos cuando cada una quedaría por debajo de `--kapi-grid-col-min` (20rem, una tarjeta legible;
   * la app lo cambia con esa variable). Envuelve la grilla en un `div.kapi-gridx-cq`
   * (`container: kapi-grid`), que también pueden consultar los hijos. Default `false`.
   */
  responsive?: boolean | undefined;
  /**
   * Grilla por columnas (12 es el valor de Bootstrap): los hijos son `KapiCol` con `span`, `offset` y
   * `order` por breakpoint. Gana sobre `cols`, `min` y `responsive`. Los breakpoints miden el ancho de
   * la propia grilla, no el de la ventana (salvo con `viewport`). Todo pasa por custom properties, no por `grid-template-columns`.
   */
  columns?: number | undefined;
  /**
   * Umbrales propios (px de ancho de la grilla) para los breakpoints de `columns`; los que falten
   * quedan en 0 / 576 / 768 / 992 / 1200 / 1400. Sólo cuentan con `columns`. Con esto la grilla se mide
   * con `ResizeObserver` y escribe `data-kapi-bp`; sin esto lo decide CSS y no hay JS.
   */
  breakpoints?: Partial<Record<KapiBreakpoint, number>> | undefined;
  /**
   * Los breakpoints de `columns` miden el ancho de la VENTANA y no el de la grilla, como el
   * `<Col md>` de Bootstrap. Es para código migrado que se escribió contra el viewport; el código
   * nuevo se queda con el default (el contenedor), que responde al espacio que de verdad tiene.
   * Con los umbrales por defecto lo decide `@media` (sin JS); con `breakpoints` propios se mide la
   * ventana con `onViewportChange` (un listener compartido). Sólo cuenta con `columns`: sin él avisa
   * en desarrollo. Se declara en la grilla, así sus columnas nunca mezclan los dos modos.
   * @default false
   */
  viewport?: boolean | undefined;
  /**
   * Con `cols` (sin `responsive`) o `columns` de 2 a 4: cuando la GRILLA mide menos de 576px (un
   * teléfono, una caja angosta), cada hijo ocupa la fila entera y queda una sola columna, así un
   * formulario en dos columnas no recorta sus campos. Un `KapiCol` conserva sus propios `span`.
   * `false` mantiene las columnas a cualquier ancho. La grilla pasa a ser contenedor
   * (`container-type: inline-size`): su ancho sale de su lugar, no de su contenido.
   * @default true
   */
  stackOnNarrow?: boolean | undefined;
  /**
   * Los controles de una misma fila quedan a la misma altura aunque sus etiquetas ocupen distinta
   * cantidad de renglones. Cada celda de la grilla es independiente, así que una etiqueta que corta
   * en dos renglones empuja su control hacia abajo y rompe la línea con sus vecinos; esto reserva
   * la misma altura de etiqueta para todos los campos de ESTA grilla. Cuántos renglones se reservan
   * sale de `--kapi-grid-label-lines` (default `2`): súbelo si tus etiquetas cortan en tres.
   * Es opt-in por su precio: cuando ninguna etiqueta corta, la fila queda un renglón más alta.
   * @default false
   */
  alignControls?: boolean | undefined;
  /**
   * Se está trayendo una versión nueva de lo que ya se ve (cambió un filtro, se recargó): las tarjetas quedan,
   * atenuadas, en vez de desaparecer, y la grilla se marca `aria-busy`. Lo mismo que `stale` en `KapiTable`.
   * @default false
   */
  stale?: boolean | undefined;
};

/**
 * Grilla responsive: columnas fijas (`cols`), fluidas por ancho mínimo (`min`) o por columnas con
 * `span` por breakpoint (`columns` + `KapiCol`).
 */
export function KapiGrid({
  gap,
  rowGap,
  columnGap,
  density,
  min,
  fillLastRow = false,
  cols,
  responsive = false,
  columns,
  breakpoints,
  viewport = false,
  stackOnNarrow = true,
  alignControls = false,
  stale = false,
  className,
  style,
  ref,
  children,
  ...rest
}: KapiGridProps) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const refs = useMergedRefs<HTMLDivElement>(innerRef, ref);
  const tracks = normalizeColumns(columns);
  const active = useGridBreakpoint(innerRef, tracks === undefined ? undefined : breakpoints, viewport);
  const ignored = viewport && tracks === undefined;
  useEffect(() => {
    if (ignored && process.env.NODE_ENV !== "production") {
      console.warn("KapiGrid: `viewport` sólo funciona con `columns`; sin `columns` no hace nada.");
    }
  }, [ignored]);

  if (tracks !== undefined) {
    return (
      <div
        aria-busy={stale || undefined}
        {...rest}
        ref={refs}
        className={joinClasses(
          "kapi-gridx",
          "kapi-gridx--span",
          viewport && "kapi-gridx--viewport",
          stacksOnNarrow(tracks, stackOnNarrow) && "kapi-gridx--stack",
          alignControls && "kapi-gridx--align-controls",
          stale && "kapi-gridx--stale",
          density && `kapi-gridx--${density}`,
          className
        )}
        data-kapi-bp={active}
        style={{ ...gridSpanStyle(tracks, gap, rowGap, columnGap), ...style }}
      >
        {children}
      </div>
    );
  }
  const fixedCols = cols !== undefined && Number.isFinite(cols) ? Math.floor(cols) : undefined;
  const stack = !responsive && stacksOnNarrow(fixedCols, stackOnNarrow);
  const fluid = fillLastRow && fixedCols === undefined;
  const grid = (
    <div
      ref={refs}
      aria-busy={stale || undefined}
      {...rest}
      {...gridProps({
        gap,
        rowGap,
        columnGap,
        min: fluid ? undefined : min,
        cols,
        responsive,
        className: joinClasses(
          fluid && "kapi-gridx--fill-last",
          stack && "kapi-gridx--stack",
          alignControls && "kapi-gridx--align-controls",
          stale && "kapi-gridx--stale",
          density && `kapi-gridx--${density}`,
          className
        ),
        style:
          fluid && min !== undefined
            ? ({ "--kapi-grid-min": gridMin(min), ...style } as CSSProperties)
            : style
      })}
    >
      {children}
    </div>
  );
  return responsive ? <div className="kapi-gridx-cq">{grid}</div> : grid;
}
