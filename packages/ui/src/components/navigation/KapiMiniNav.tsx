import { Children, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiMiniNav.css";

/** Atributos nativos (`aria-label`, `id`, `data-*`…) van a la `<ul>`. */
export type KapiMiniNavProps = HTMLAttributes<HTMLUListElement> & {
  /** Ref a la `<ul>`. */
  ref?: Ref<HTMLUListElement> | undefined;
  /** Los `KapiMiniNavItem` de la tira: cada uno va en su `<li>`. */
  children?: ReactNode;
};

/**
 * La tira de un panel plegado que dibuja la app (`useKapiPanelMini`): una columna centrada de
 * `KapiMiniNavItem`, sin viñetas, que el panel plegado deja a la vista (lleva `kapi-mini-keep`).
 * Nombrala con `aria-label`.
 *
 * ```tsx
 * <KapiMiniNav aria-label="Secciones">
 *   {secciones.map((s) => <KapiMiniNavItem key={s.id} label={s.label} icon={s.icon} />)}
 * </KapiMiniNav>
 * ```
 */
export function KapiMiniNav({ className, children, ref, ...rest }: KapiMiniNavProps) {
  return (
    <ul {...rest} ref={ref} className={joinClasses("kapi-mini-keep", "kapi-mininav", className)}>
      {Children.map(children, (child) => (child == null || child === false ? null : <li>{child}</li>))}
    </ul>
  );
}
