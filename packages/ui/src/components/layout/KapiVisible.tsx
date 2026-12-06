import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import type { KapiBreakpoint } from "./gridSpanLogic";
import "./KapiVisible.css";

/** Umbral de `KapiVisible`: un breakpoint de `DEFAULT_BREAKPOINTS` salvo `xs`, que empieza en 0. */
export type KapiVisibleBreakpoint = Exclude<KapiBreakpoint, "xs">;

/** Qué hace `KapiVisible` en papel: `only` se ve sólo al imprimir, `hide` no se imprime. */
export type KapiVisiblePrint = "only" | "hide";

/** Atributos nativos (`id`, `data-*`, `aria-*`…) van al envoltorio. */
export type KapiVisibleProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Lo que se muestra u oculta. */
  children?: ReactNode;
  /**
   * Visible desde este ancho de ventana (inclusive): `from="md"` se ve desde 768px. Los umbrales son
   * los de `DEFAULT_BREAKPOINTS` (`sm` 576 · `md` 768 · `lg` 992 · `xl` 1200 · `xxl` 1400).
   */
  from?: KapiVisibleBreakpoint | undefined;
  /** Visible sólo por debajo de este ancho de ventana: `below="lg"` se ve hasta 991px. Se combina con `from`. */
  below?: KapiVisibleBreakpoint | undefined;
  /**
   * En papel: `only` lo muestra sólo al imprimir (la línea de origen de una copia, el título de cada
   * pestaña), `hide` lo saca de la impresión (botones, filtros). Son las clases `.kapi-printonly` y
   * `.kapi-noprint`, que también sirven sueltas (en el HTML de un Markdown, por ejemplo).
   */
  print?: KapiVisiblePrint | undefined;
  /**
   * Elemento del envoltorio. `span` para usarlo dentro de un texto o de un botón (contenido de frase).
   * @default "div"
   */
  as?: "div" | "span" | undefined;
  /** Ref al envoltorio. */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * Muestra su contenido sólo en un rango de anchos de ventana, con CSS (sin JS, sin parpadeo al
 * hidratar). El envoltorio no arma caja (`display: contents`), así que no rompe la fila o la grilla
 * del padre. Para decidir en JS, `useMediaQuery`.
 *
 * ```tsx
 * <KapiVisible from="md"><BarraDeBusqueda /></KapiVisible>
 * <KapiVisible below="lg" as="span">Buscar</KapiVisible>
 * <KapiVisible print="only">Copia impresa de {url}, {fecha}</KapiVisible>
 * ```
 */
export function KapiVisible({
  from,
  below,
  print,
  as: Tag = "div",
  className,
  ref,
  ...rest
}: KapiVisibleProps) {
  return (
    <Tag
      {...rest}
      ref={ref as Ref<HTMLDivElement & HTMLSpanElement>}
      className={joinClasses(
        "kapi-visible",
        from !== undefined && `kapi-visible--from-${from}`,
        below !== undefined && `kapi-visible--below-${below}`,
        print === "only" && "kapi-printonly",
        print === "hide" && "kapi-noprint",
        className
      )}
    />
  );
}
