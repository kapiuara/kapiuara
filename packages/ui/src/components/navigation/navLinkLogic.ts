import type { SlotProps } from "../renderSlot";

/*
 * Cómo se arma el enlace de un ítem de navegación (rail, panel, grupo, migas, pestañas).
 *
 * Hay dos caminos y no se mezclan:
 *
 * - `href` (sin `render`): un `<a>` NATIVO. Navega con carga completa de página, que es lo correcto para un
 *   destino en otro sistema y lo que hacía desde siempre. No se cambió: apps que lo usan a propósito
 *   dependen de eso.
 * - `render`: el elemento es el del consumidor (el `<Link>` de su router) y navega sin recargar. La
 *   librería NO le pone `href`: el destino es el `to` de su router. Un `href` suelto sobre un `<Link>`
 *   sería, en el mejor caso, ignorado y, en el peor, una segunda fuente de verdad del destino.
 *
 * Qué se negocia y qué no sigue la regla de `renderSlot`: `propias` se pueden pisar desde el elemento del
 * consumidor; `fijas` no (estado ARIA que un lector de pantalla necesita).
 */

export type NavLinkArgs = {
  /** El elemento del consumidor, si lo hay. */
  render: unknown;
  /** Destino nativo. Con `render` no se usa. */
  href: string | undefined;
  /** El destino abre en otra pestaña. */
  newTab?: boolean | undefined;
  /** El ítem no se puede elegir. */
  disabled?: boolean | undefined;
  /** Es la página actual. */
  active?: boolean | undefined;
};

const frenar = (event: unknown) => (event as { preventDefault(): void }).preventDefault();

/** Reparte las props del enlace entre las que el consumidor puede pisar (`propias`) y las que no (`fijas`). */
export const navLinkProps = ({
  render,
  href,
  newTab = false,
  disabled = false,
  active = false
}: NavLinkArgs): { propias: SlotProps; fijas: SlotProps } => {
  const conRender = render !== undefined;
  const propias: SlotProps = conRender
    ? {}
    : {
        // Un enlace nativo apagado pierde el `href`: así no se puede activar ni enfocar.
        href: disabled ? undefined : href,
        rel: "noopener noreferrer",
        target: newTab ? "_blank" : undefined
      };
  const fijas: SlotProps = {
    "aria-current": active ? "page" : undefined,
    "aria-disabled": disabled || undefined,
    // El `<Link>` del consumidor no se puede dejar sin `href`: el apagado se frena en el clic. Al frenarlo
    // el router (que respeta `defaultPrevented`) no navega y el `onSelect` del ítem no corre.
    ...(conRender && disabled ? { onClick: frenar } : {}),
    ...(conRender && newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})
  };
  return { propias, fijas };
};
