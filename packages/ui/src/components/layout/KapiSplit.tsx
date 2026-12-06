import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import { gapValue, lengthValue, type KapiGap } from "./layoutPrimitives";
import "./KapiSplit.css";

/** Lado donde va la columna lateral de `KapiSplit`. */
export type KapiSplitSide = "start" | "end";

/**
 * Ancho del CONTENEDOR bajo el que `KapiSplit` apila sus dos columnas: `sm` 576px, `md` 768px,
 * `lg` 992px, `xl` 1200px (los mismos umbrales que `KapiGrid columns`).
 */
export type KapiSplitBreakpoint = "sm" | "md" | "lg" | "xl";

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
   * Ancho de la columna lateral: número = px fijos; string = una pista de grilla CSS
   * (`"minmax(16rem, 1fr)"`, `"20rem"`).
   * @default "minmax(240px, 280px)"
   */
  sideWidth?: number | string | undefined;
  /**
   * Pista de la columna principal. Cambiala para repartir proporciones con un lado flexible
   * (`mainWidth="minmax(0, 2fr)"` + `sideWidth="minmax(16rem, 1fr)"`).
   * @default "minmax(0, 1fr)"
   */
  mainWidth?: string | undefined;
  /** Espacio entre las columnas (y entre ellas apiladas): un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
  /**
   * Bajo qué ancho del contenedor se apila en una sola columna. `false`: nunca se apila.
   * @default "md"
   */
  collapseBelow?: KapiSplitBreakpoint | false | undefined;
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
  className,
  style,
  ref,
  ...rest
}: KapiSplitProps) {
  const solo = side === null || side === undefined || side === false;
  const vars: Record<string, string> = {};
  const sideTrack = lengthValue(sideWidth);
  const gapTrack = gapValue(gap);
  if (sideTrack !== undefined) vars["--kapi-split-side"] = sideTrack;
  if (mainWidth !== undefined) vars["--kapi-split-main"] = mainWidth;
  if (gapTrack !== undefined) vars["--kapi-split-gap"] = gapTrack;
  const sideCol = solo ? null : <div className="kapi-splitx-side">{side}</div>;
  const mainCol = <div className="kapi-splitx-main">{children}</div>;
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses(
        "kapi-splitx-cq",
        sidePosition === "end" && "kapi-splitx--end",
        solo && "kapi-splitx--solo",
        collapseBelow !== false && `kapi-splitx--below-${collapseBelow}`,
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
