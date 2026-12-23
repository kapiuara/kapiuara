import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import { gapValue, lengthValue, type KapiGap } from "./layoutPrimitives";
import { useStickySide } from "./useStickySide";
import "./KapiSplit.css";

/** Lado donde va la columna lateral de `KapiSplit`. */
export type KapiSplitSide = "start" | "end";

/**
 * Ancho del CONTENEDOR bajo el que `KapiSplit` apila sus dos columnas: `sm` 576px, `md` 768px,
 * `lg` 992px, `xl` 1200px (los mismos umbrales que `KapiGrid columns`).
 */
export type KapiSplitBreakpoint = "sm" | "md" | "lg" | "xl";

/**
 * Anchos con nombre de la columna lateral: `narrow` (12.5rem, unos filtros), `normal` (240–280px, un
 * índice o una navegación; el de siempre) y `wide` (300–380px, un panel con contenido).
 */
export type KapiSplitSideWidth = "narrow" | "normal" | "wide";

/** Pistas de grilla de cada ancho con nombre de la columna lateral. */
const SIDE_WIDTHS: Readonly<Record<KapiSplitSideWidth, string>> = {
  narrow: "12.5rem",
  normal: "minmax(240px, 280px)",
  wide: "minmax(300px, 380px)"
};

const sideTrackOf = (width: KapiSplitSideWidth | number | string | undefined): string | undefined =>
  typeof width === "string" && width in SIDE_WIDTHS
    ? SIDE_WIDTHS[width as KapiSplitSideWidth]
    : lengthValue(width);

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van a la raíz. */
export type KapiSplitProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz (el contenedor de las container queries). */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Contenido de la columna lateral (una navegación de secciones, un panel de detalle).
   * `null`, `undefined` o `false`: no se dibuja y el contenido ocupa todo el ancho.
   */
  side?: ReactNode;
  /** Contenido principal: la columna fluida. */
  children?: ReactNode;
  /**
   * Dónde va la columna lateral. Con `"end"` el contenido va primero también en el DOM, así que al
   * apilarse el lado queda debajo (un detalle bajo la lista).
   * @default "start"
   */
  sidePosition?: KapiSplitSide | undefined;
  /**
   * Ancho de la columna lateral: un nombre (`"narrow"` unos filtros, `"normal"` un índice, `"wide"`
   * un panel). Un número (px) o una pista de grilla CSS (`"minmax(16rem, 1fr)"`) siguen andando,
   * pero están en desuso: el ancho lo decide la librería.
   * @default "normal"
   */
  sideWidth?: KapiSplitSideWidth | number | (string & {}) | undefined;
  /**
   * Pista de la columna principal. `"reading"` la acota a la medida de lectura
   * (`--kapi-width-reading`), para un texto largo al lado de unos filtros. Una pista CSS
   * (`"minmax(0, 2fr)"`) sigue andando para repartir proporciones.
   * @default "minmax(0, 1fr)"
   */
  mainWidth?: "reading" | (string & {}) | undefined;
  /**
   * Espacio entre las columnas (y entre ellas apiladas), en desuso: 24px por defecto, 16px apiladas.
   * Un nombre de la escala, número = px o largo CSS siguen andando.
   */
  gap?: KapiGap | undefined;
  /**
   * Bajo qué ancho del contenedor se apila en una sola columna. `false`: nunca se apila.
   * @default "md"
   */
  collapseBelow?: KapiSplitBreakpoint | false | undefined;
  /**
   * Qué hace bajo `collapseBelow`: `"stack"` apila las columnas (el lado arriba, o abajo con
   * `sidePosition="end"`); `"hide"` saca el lado y muestra `sideFallback` arriba del contenido (el
   * botón que abre los filtros en un panel, un índice plegado). Reemplaza el `useMediaQuery` de la
   * app que quitaba el lado en un teléfono.
   * @default "stack"
   */
  collapse?: "stack" | "hide" | undefined;
  /**
   * Con `collapse="hide"`: lo que reemplaza al lado cuando no entra, ARRIBA de todo el contenido. Para
   * ponerlo en otro lugar (debajo del título, al lado del conteo de resultados) usá
   * `KapiSplitFallback` dentro del contenido.
   */
  sideFallback?: ReactNode;
  /**
   * La columna lateral queda a la vista mientras scrollea el contenido, dentro del contenedor que
   * scrollee (la ventana o un panel) y con el alto visible de ese contenedor; lo que no entra
   * scrollea adentro suyo. Cuando cambia su ítem actual (`aria-current` o `aria-selected`), lo trae
   * a la vista sin mover la página. Para una navegación de secciones al lado de un contenido largo.
   * Apilada (`collapseBelow`) vuelve a su lugar. Espera UNA superficie en `side`.
   * @default false
   */
  stickySide?: boolean | undefined;
};

/**
 * Columna lateral de ancho acotado + contenido fluido, alineados arriba. Se apila en una columna
 * cuando su contenedor (no la ventana) queda angosto.
 */
export function KapiSplit({
  side,
  children,
  sidePosition = "start",
  sideWidth,
  mainWidth,
  gap,
  collapseBelow = "md",
  collapse = "stack",
  sideFallback,
  stickySide = false,
  className,
  style,
  ref,
  ...rest
}: KapiSplitProps) {
  const solo = side === null || side === undefined || side === false;
  const sideRef = useStickySide(stickySide);
  const vars: Record<string, string> = {};
  const sideTrack = sideTrackOf(sideWidth);
  const gapTrack = gapValue(gap);
  if (sideTrack !== undefined) vars["--kapi-split-side"] = sideTrack;
  if (mainWidth !== undefined)
    vars["--kapi-split-main"] = mainWidth === "reading" ? "minmax(0, var(--kapi-width-reading))" : mainWidth;
  if (gapTrack !== undefined) vars["--kapi-split-gap"] = gapTrack;
  const sideCol = solo ? null : (
    <div ref={sideRef} className="kapi-splitx-side">
      {side}
    </div>
  );
  const fallback =
    collapse === "hide" && sideFallback != null ? (
      <div className="kapi-splitx-fallback kapi-splitx-fallback--top">{sideFallback}</div>
    ) : null;
  const mainCol = (
    <div className="kapi-splitx-main">
      {fallback}
      {children}
    </div>
  );
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses(
        "kapi-splitx-cq",
        sidePosition === "end" && "kapi-splitx--end",
        solo && "kapi-splitx--solo",
        collapseBelow !== false && `kapi-splitx--below-${collapseBelow}`,
        collapse === "hide" && "kapi-splitx--hide",
        stickySide && "kapi-splitx--sticky",
        className
      )}
      style={{ ...(vars as CSSProperties), ...style }}
    >
      <div className="kapi-splitx">
        {sidePosition === "end" ? (
          <>
            {mainCol}
            {sideCol}
          </>
        ) : (
          <>
            {sideCol}
            {mainCol}
          </>
        )}
      </div>
    </div>
  );
}

/** Atributos nativos (`id`, `data-*`, `aria-*`…) van al envoltorio. */
export type KapiSplitFallbackProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al envoltorio. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Lo que reemplaza al lado cuando no entra: el botón que abre los filtros, un índice plegado. */
  children?: ReactNode;
};

/**
 * El reemplazo del lado de un `KapiSplit collapse="hide"`, en el lugar del contenido donde la app lo
 * pone (debajo del título, junto al conteo de resultados). Aparece sólo cuando el lado no entra, por
 * container query: sin `useMediaQuery`. No agrega caja (`display: contents`), así que se acomoda en la
 * fila o la pila donde esté. Fuera de un `KapiSplit collapse="hide"` no se ve nunca.
 *
 * ```tsx
 * <KapiSplit side={filtros} collapse="hide">
 *   <KapiCluster justify="between">
 *     <KapiText>{total} resultados</KapiText>
 *     <KapiSplitFallback><KapiButton onClick={abrir}>Filtros</KapiButton></KapiSplitFallback>
 *   </KapiCluster>
 * </KapiSplit>
 * ```
 */
export function KapiSplitFallback({ children, className, ref, ...rest }: KapiSplitFallbackProps) {
  return (
    <div {...rest} ref={ref} className={joinClasses("kapi-splitx-fallback", className)}>
      {children}
    </div>
  );
}
