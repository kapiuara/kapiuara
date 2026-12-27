import { useRef, type HTMLAttributes, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { joinClasses } from "../rootProps";
import { useStickyEdge } from "./useStickyEdge";
import "./KapiToolbar.css";

/** Atributos nativos (`aria-label`, `id`, `data-*`…) van al `role="toolbar"`. */
export type KapiToolbarProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref a la barra. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Barra flotante: una píldora con borde y fondo de tarjeta, para ir encima de lo que controla (la
   * página de un visor de PDF, una imagen). Sin esto, sólo una fila de controles.
   */
  floating?: boolean | undefined;
  /**
   * Queda fija arriba del contenedor que scrollea, con el fondo de la página (con `floating`, el suyo). Si
   * hay algo fijo encima, baja con `--kapi-toolbar-top`.
   */
  sticky?: boolean | undefined;
};

/**
 * Una barra de controles (`role="toolbar"`): una fila de `KapiIconButton`/`KapiButton` con
 * `KapiToolbarSeparator` entre grupos. Nombrala con `aria-label`. Para la barra de una tabla está
 * `KapiTableToolbar`; esta es la de un visor o un editor.
 *
 * ```tsx
 * <KapiToolbar floating aria-label="Controles del documento">
 *   <KapiIconButton aria-label="Alejar" icon={<Minus />} />
 *   <KapiIconButton aria-label="Acercar" icon={<Plus />} />
 *   <KapiToolbarSeparator />
 *   <KapiIconButton aria-label="Descargar" icon={<Download />} />
 * </KapiToolbar>
 * ```
 */
export function KapiToolbar({ floating = false, sticky = false, className, ref, ...rest }: KapiToolbarProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const refs = useMergedRefs(own, ref);
  useStickyEdge(own, sticky);
  return (
    <div
      {...rest}
      ref={refs}
      role="toolbar"
      className={joinClasses(
        "kapi-toolbar",
        floating && "kapi-toolbar--floating",
        sticky && "kapi-toolbar--sticky",
        className
      )}
    />
  );
}

/** Atributos nativos van al separador. */
export type KapiToolbarSeparatorProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al separador. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Línea vertical entre grupos de una `KapiToolbar` (`role="separator"`, vertical). */
export function KapiToolbarSeparator({ className, ref, ...rest }: KapiToolbarSeparatorProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      className={joinClasses("kapi-toolbar__separator", className)}
    />
  );
}
