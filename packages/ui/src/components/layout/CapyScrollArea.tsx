import { useCallback, type HTMLAttributes, type ReactNode, type Ref } from "react";
import "./CapyScrollArea.css";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import type { CapyScrollAxis } from "../../hooks/scrollEdgesLogic";
import { useLabels } from "../locale/CapyLocaleProvider";
import { joinClasses } from "../rootProps";
import type { CapyLabelsOverride } from "../labelsLogic";

/** Textos de los controles de paginado (nombre accesible de las zonas de borde). */
export type CapyScrollAreaLabels = {
  /** Zona del borde inicial: scrollea un page hacia atrás. */
  previous: string;
  /** Zona del borde final: scrollea un page hacia adelante. */
  next: string;
};

export const DEFAULT_SCROLL_AREA_LABELS: CapyScrollAreaLabels = {
  previous: "Ver contenido anterior",
  next: "Ver contenido siguiente"
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al contenedor; el contenido
 * scrollea en una zona interior enfocable (`viewportRef`).
 */
export type CapyScrollAreaProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Contenido que puede desbordar. */
  children?: ReactNode;
  /** Eje que scrollea; el otro eje no scrollea. */
  axis?: CapyScrollAxis | undefined;
  /** Desvanece (con `mask-image`) sólo el borde que tiene más contenido. */
  fade?: boolean | undefined;
  /** Click sobre la zona de un borde con más contenido para scrollear un page hacia ese lado. */
  paging?: boolean | undefined;
  /** Clase del contenedor. */
  className?: string | undefined;
  /** Ref de la zona interior que scrollea (para `scrollTo`, `scrollIntoView`…). */
  viewportRef?: Ref<HTMLDivElement> | undefined;
  /** Ref del contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Textos de los controles de paginado. */
  labels?: CapyLabelsOverride<CapyScrollAreaLabels> | undefined;
};

/**
 * Contenedor que scrollea en un eje y desvanece sólo el borde con más contenido (`mask-image`, sin
 * chevrons). Con `paging`, un click en la zona del borde avanza un page (instantáneo con movimiento
 * reducido). La zona que scrollea es enfocable para scrollear con el teclado. Sólo LTR.
 */
export function CapyScrollArea({
  children,
  axis = "x",
  fade = true,
  paging = true,
  className,
  viewportRef,
  ref,
  labels,
  ...rest
}: CapyScrollAreaProps) {
  const tx = useLabels("scrollArea", DEFAULT_SCROLL_AREA_LABELS, labels);
  const { ref: scrollerRef, edges, scrollByPage } = useScrollEdges<HTMLDivElement>({ axis });

  const setViewport = useCallback(
    (node: HTMLDivElement | null) => {
      scrollerRef.current = node;
      if (typeof viewportRef === "function") viewportRef(node);
      else if (viewportRef) viewportRef.current = node;
    },
    [scrollerRef, viewportRef]
  );

  return (
    <div {...rest} ref={ref} className={joinClasses("capy-scroll-area", className)} data-axis={axis}>
      <div
        ref={setViewport}
        className={joinClasses("capy-scroll-area__viewport", fade && `capy-fade-${axis}`)}
        data-edge-start={edges.start ? "" : undefined}
        data-edge-end={edges.end ? "" : undefined}
        tabIndex={0}
      >
        {children}
      </div>
      {paging && edges.start && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={tx.previous}
          className="capy-scroll-area__edge capy-scroll-area__edge--start"
          onClick={() => scrollByPage(-1)}
        />
      )}
      {paging && edges.end && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={tx.next}
          className="capy-scroll-area__edge capy-scroll-area__edge--end"
          onClick={() => scrollByPage(1)}
        />
      )}
    </div>
  );
}
