import type { HTMLAttributes, ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { joinClasses } from "../rootProps";

export type CtxSlidingListProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Clave del ítem activo; `null` oculta el indicador. */
  active?: string | number | null;
  children: ReactNode;
};

/**
 * Lista del panel contextual con indicador deslizante (misma mecánica que KapiuaraRail).
 * Interno: el ítem activo se detecta por `aria-current="page"`.
 */
export const CtxSlidingList = ({ active = null, children, className, ...rest }: CtxSlidingListProps) => {
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active,
    // `children` cambia en cada render de la lista: re-mide al cambiar la selección.
    deps: [active, children],
    findActive: (list) => list.querySelector<HTMLElement>('[aria-current="page"]')
  });

  return (
    <div {...rest} ref={containerRef} className={joinClasses("kapiuara-ctxlist", className)}>
      <span ref={indicatorRef} className="kapiuara-ctxlist__indicator" aria-hidden="true" />
      {children}
    </div>
  );
};
