import type { ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";

export type CtxSlidingListProps = {
  /** Clave del ítem activo; `null` oculta el indicador. */
  active?: string | number | null;
  children: ReactNode;
  className?: string;
};

/**
 * Lista del panel contextual con indicador deslizante (misma mecánica que CapyRail).
 * Interno: el ítem activo se detecta por `aria-current="page"`.
 */
export const CtxSlidingList = ({ active = null, children, className }: CtxSlidingListProps) => {
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active,
    // `children` cambia en cada render de la lista: re-mide al cambiar la selección.
    deps: [active, children],
    findActive: (list) => list.querySelector<HTMLElement>('[aria-current="page"]')
  });

  return (
    <div ref={containerRef} className={["capy-ctxlist", className].filter(Boolean).join(" ")}>
      <span ref={indicatorRef} className="capy-ctxlist__indicator" aria-hidden="true" />
      {children}
    </div>
  );
};
