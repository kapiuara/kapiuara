import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { joinClasses } from "../rootProps";

export type CtxSlidingListProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Clave del ítem activo; `null` oculta el indicador. */
  active?: string | number | null | undefined;
  children: ReactNode;
  /** Ref al contenedor `.kapi-ctxlist`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Lista del panel contextual con indicador deslizante (misma mecánica que KapiRail).
 * Interno: el ítem activo se detecta por `aria-current="page"`.
 */
export const CtxSlidingList = ({ active = null, children, className, ref, ...rest }: CtxSlidingListProps) => {
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active,
    // `children` cambia en cada render de la lista: re-mide al cambiar la selección.
    deps: [active, children],
    findActive: (list) => list.querySelector<HTMLElement>('[aria-current="page"]')
  });
  const refs = useMergedRefs(containerRef, ref);

  return (
    <div {...rest} ref={refs} className={joinClasses("kapi-ctxlist", className)}>
      <span ref={indicatorRef} className="kapi-ctxlist__indicator" aria-hidden="true" />
      {children}
    </div>
  );
};
