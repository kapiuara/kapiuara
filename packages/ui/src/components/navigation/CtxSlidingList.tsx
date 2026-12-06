import { createContext, useContext, useEffect, type HTMLAttributes, type ReactNode, type Ref } from "react";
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
  /**
   * Lista exterior que aloja UN indicador para todas las listas de adentro (`KapiNavPanel`): las
   * internas no dibujan el suyo y esta sigue al activo de cualquiera, también al plegar un grupo.
   */
  host?: boolean | undefined;
};

/** `true` adentro de una lista `host`: el indicador lo dibuja ella, no cada lista interna. */
const HostedIndicator = createContext(false);

/** El activo visible: uno adentro de un grupo plegado (`inert`) no cuenta. */
const findVisibleActive = (list: HTMLElement) =>
  Array.from(list.querySelectorAll<HTMLElement>('[aria-current="page"]')).find(
    (el) => el.closest("[inert]") === null
  ) ?? null;

/**
 * Lista del panel contextual con indicador deslizante (misma mecánica que KapiRail).
 * Interno: el ítem activo se detecta por `aria-current="page"`.
 */
export const CtxSlidingList = ({
  active = null,
  children,
  slots,
  ref,
  host = false,
  ...rest
}: CtxSlidingListProps) => {
  const hosted = useContext(HostedIndicator);
  const { containerRef, indicatorRef, remeasure } = useSlidingIndicator<HTMLDivElement>({
    active,
    // `children` cambia en cada render de la lista: re-mide al cambiar la selección.
    deps: [active, children],
    keepPositionWhenHidden: host,
    findActive: host ? findVisibleActive : (list) => list.querySelector<HTMLElement>('[aria-current="page"]')
  });
  const refs = useMergedRefs(containerRef, ref);

  // El host no se entera por props de lo que pasa en las listas de adentro (un grupo que se pliega
  // o cambia de activo con su propio estado): lo mira en el DOM.
  useEffect(() => {
    const list = containerRef.current;
    if (!host || !list || typeof MutationObserver === "undefined") return;
    const mo = new MutationObserver(remeasure);
    mo.observe(list, { subtree: true, attributes: true, attributeFilter: ["inert", "aria-current"] });
    return () => mo.disconnect();
  }, [host, containerRef, remeasure]);

  return (
    <div {...rest} ref={refs} {...slots.list}>
      {!hosted && <span ref={indicatorRef} {...slots.indicator} aria-hidden="true" />}
      {host ? <HostedIndicator value={true}>{children}</HostedIndicator> : children}
    </div>
  );
};
