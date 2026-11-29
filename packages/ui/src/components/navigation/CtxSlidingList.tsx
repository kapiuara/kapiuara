import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import type { KapiSlotAttrs } from "../slotsLogic";

/**
 * Partes que le presta el componente público que dibuja la lista, ya resueltas con `slot()`.
 *
 * Es obligatorio y no tiene default a propósito: esta lista es interna y la comparten tres dueños
 * públicos (`KapiPanelList`, `KapiContextSections` y `KapiPanelGroup`). Si el `data-slot` saliera
 * de acá, los tres dirían lo mismo y el consumidor no sabría cuál componente dibujó el elemento;
 * si tuviera un default, un dueño nuevo se olvidaría de pasarlo y perdería `classNames` en
 * silencio. Sin default, el compilador lo reclama.
 */
export type CtxSlidingListSlots = {
  /** El contenedor de la lista (`.kapi-ctxlist`), con la `className` del consumidor ya unida. */
  list: KapiSlotAttrs;
  /** La píldora que se desliza detrás del ítem activo. */
  indicator: KapiSlotAttrs;
};

export type CtxSlidingListProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "className"> & {
  /** Clave del ítem activo; `null` oculta el indicador. */
  active?: string | number | null | undefined;
  children: ReactNode;
  /** Partes del componente público dueño de la lista. */
  slots: CtxSlidingListSlots;
  /** Ref al contenedor `.kapi-ctxlist`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Lista del panel contextual con indicador deslizante (misma mecánica que KapiRail).
 * Interno: el ítem activo se detecta por `aria-current="page"`.
 */
export const CtxSlidingList = ({ active = null, children, slots, ref, ...rest }: CtxSlidingListProps) => {
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active,
    // `children` cambia en cada render de la lista: re-mide al cambiar la selección.
    deps: [active, children],
    findActive: (list) => list.querySelector<HTMLElement>('[aria-current="page"]')
  });
  const refs = useMergedRefs(containerRef, ref);

  return (
    <div {...rest} ref={refs} {...slots.list}>
      <span ref={indicatorRef} {...slots.indicator} aria-hidden="true" />
      {children}
    </div>
  );
};
