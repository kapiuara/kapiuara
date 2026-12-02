import type { LiHTMLAttributes, Ref } from "react";
import { slot } from "../slotsLogic";
import { useNavContext } from "./navContext";
import { NAV_SLOTS } from "./navSlots";
import "./KapiNav.css";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<li>`. */
export type KapiNavItemProps = LiHTMLAttributes<HTMLLIElement> & {
  /** Ref al `<li>`. */
  ref?: Ref<HTMLLIElement> | undefined;
};

/**
 * Un renglón de la lista de `KapiNav`, como el `NavItem` de reactstrap: un `<li>` que envuelve un
 * `KapiNavLink` (o lo que haga falta, p. ej. un `KapiMenuButton` para un desplegable). Dentro de un
 * `KapiNav role="tablist"` sale del árbol de accesibilidad (`role="none"`), así las pestañas quedan
 * como hijas directas de la lista.
 */
export function KapiNavItem({ className, role, ref, ...rest }: KapiNavItemProps) {
  const nav = useNavContext();
  return (
    <li
      {...rest}
      ref={ref}
      role={role ?? (nav?.tablist ? "none" : undefined)}
      {...slot(NAV_SLOTS, "item", nav?.classNames, className)}
    />
  );
}
