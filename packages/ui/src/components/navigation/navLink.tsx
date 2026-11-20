import type { ReactElement, ReactNode, Ref } from "react";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import { navLinkProps } from "./navLinkLogic";

export type RenderNavLinkArgs = {
  render: KapiRender | undefined;
  href: string | undefined;
  newTab?: boolean | undefined;
  disabled?: boolean | undefined;
  active?: boolean | undefined;
  className: string;
  /** Handler propio del ítem. Con `render` corre DESPUÉS del handler del consumidor. */
  onClick?: ((event: never) => void) | undefined;
  /** Atributos propios extra (`aria-label`…); el consumidor los puede pisar. */
  extra?: SlotProps | undefined;
  ref?: Ref<HTMLElement> | undefined;
  children: ReactNode;
};

/**
 * Dibuja el enlace de un ítem de navegación: un `<a href>` nativo, o el elemento que trajo el consumidor en
 * `render`. Un solo camino para rail, panel, grupo y menú plegado, así los cuatro se comportan igual.
 */
export const renderNavLink = ({
  render,
  href,
  newTab,
  disabled,
  active,
  className,
  onClick,
  extra,
  ref,
  children
}: RenderNavLinkArgs): ReactElement => {
  const { propias, fijas } = navLinkProps({ render, href, newTab, disabled, active });
  return renderSlot(
    render,
    { className, ...(onClick ? { onClick } : {}), ...extra, ...propias },
    { ...fijas, ref, children },
    (props) => <a {...props} />
  );
};
