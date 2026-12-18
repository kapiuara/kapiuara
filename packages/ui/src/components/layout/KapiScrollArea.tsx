import { useCallback, type HTMLAttributes, type ReactNode, type Ref } from "react";
import "./KapiScrollArea.css";
import { useDragScroll } from "../../hooks/useDragScroll";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import type { KapiScrollAxis } from "../../hooks/scrollEdgesLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { SCROLL_AREA_SLOTS } from "./scrollAreaSlots";
import type { KapiLabelsOverride } from "../labelsLogic";

/** Textos de los controles de paginado (nombre accesible de las zonas de borde). */
export type KapiScrollAreaLabels = {
  /** Zona del borde inicial: scrollea un page hacia atrás. */
  previous: string;
  /** Zona del borde final: scrollea un page hacia adelante. */
  next: string;
};

/** Partes de `KapiScrollArea` que acepta `classNames` (`root`, `viewport`, `edge`). */
export type KapiScrollAreaClassNames = KapiClassNames<"scrollArea">;

export const DEFAULT_SCROLL_AREA_LABELS: KapiScrollAreaLabels = {
  previous: "Ver contenido anterior",
  next: "Ver contenido siguiente"
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al contenedor; el contenido
 * scrollea en una zona interior enfocable (`viewportRef`).
 */
export type KapiScrollAreaProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Contenido que puede desbordar. */
  children?: ReactNode;
  /** Eje que scrollea; el otro eje no scrollea. */
  axis?: KapiScrollAxis | undefined;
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
  labels?: KapiLabelsOverride<KapiScrollAreaLabels> | undefined;
  /**
   * Clases por parte (`root`, `viewport`, `edge`): `classNames={{ viewport: "mi-zona" }}`. Se suman
   * a las propias, sin reemplazarlas. Cada parte además lleva `data-slot="scrollArea-<parte>"`.
   */
  classNames?: KapiScrollAreaClassNames | undefined;
};

/**
 * Contenedor que scrollea en un eje y desvanece sólo el borde con más contenido (`mask-image`, sin
 * chevrons). Con `paging`, un click en la zona del borde avanza un page (instantáneo con movimiento
 * reducido). La zona que scrollea es enfocable para scrollear con el teclado. Sólo LTR.
 */
export function KapiScrollArea({
  children,
  axis = "x",
  fade = true,
  paging = true,
  className,
  classNames,
  viewportRef,
  ref,
  labels,
  ...rest
}: KapiScrollAreaProps) {
  const tx = useLabels("scrollArea", DEFAULT_SCROLL_AREA_LABELS, labels);
  const { ref: scrollerRef, edges, scrollByPage } = useScrollEdges<HTMLDivElement>({ axis });

  // Arrastrar para scrollear: de adhesión, sólo si la raíz (`dragScrollTrigger`) lo pide.
  const dragRef = useDragScroll<HTMLDivElement>({ optIn: true });

  const setViewport = useCallback(
    (node: HTMLDivElement | null) => {
      scrollerRef.current = node;
      dragRef.current = node;
      if (typeof viewportRef === "function") viewportRef(node);
      else if (viewportRef) viewportRef.current = node;
    },
    [scrollerRef, dragRef, viewportRef]
  );

  return (
    <div {...rest} ref={ref} {...slot(SCROLL_AREA_SLOTS, "root", classNames, className)} data-axis={axis}>
      <div
        ref={setViewport}
        {...slot(SCROLL_AREA_SLOTS, "viewport", classNames, fade && `kapi-fade-${axis}`)}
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
          {...slot(SCROLL_AREA_SLOTS, "edge", classNames, "kapi-scroll-area__edge--start")}
          onClick={() => scrollByPage(-1)}
        />
      )}
      {paging && edges.end && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={tx.next}
          {...slot(SCROLL_AREA_SLOTS, "edge", classNames, "kapi-scroll-area__edge--end")}
          onClick={() => scrollByPage(1)}
        />
      )}
    </div>
  );
}
