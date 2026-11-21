import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiCollapse.css";

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor del colapsable. */
export type KapiCollapseProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Si el contenido se ve.
   *
   * CONTROLADO Y SIN `onOpenChange`, a diferencia del resto del estado controlado de la librería:
   * este componente no trae disparador, así que nada de adentro puede cambiarlo y un callback de
   * cambio sería una prop muerta. El botón lo pone la app, y es la app la que manda.
   * @default false
   */
  open?: boolean | undefined;
  /** Lo que se pliega. */
  children?: ReactNode;
};

/**
 * Muestra u oculta contenido con una animación de alto, sin cabecera propia.
 *
 * NO ES `KapiAccordion` NI `KapiCollapsiblePanel`: esos traen su disparador y su cabecera. Éste es
 * la pieza desnuda —el formulario de alta que aparece bajo un botón «Nueva aplicación», el detalle
 * de una fila— donde el disparador ya existe en la pantalla y sólo falta plegar algo.
 *
 * EL CONTENIDO NO SE DESMONTA, y es la decisión que define al componente: desmontarlo tiraría lo
 * escrito en un formulario a medio llenar cada vez que se pliega. El precio es que hay que sacarlo
 * del teclado y de los lectores a mano, y de eso se encarga `inert`.
 *
 * EL ALTO SE ANIMA SIN MEDIR, con `grid-template-rows: 0fr → 1fr`: no hace falta JS, ni un
 * `ResizeObserver`, ni un alto fijo, y el contenido puede cambiar de tamaño mientras está abierto.
 * Es el mismo motor que usan `KapiAccordion` y `KapiPanelGroup`.
 *
 * ATARLO AL BOTÓN ES DE LA APP: dale un `id` y poné `aria-expanded` y `aria-controls` en tu
 * disparador. La librería no lo hace sola porque no conoce al botón.
 *
 *   <KapiButton aria-expanded={abierto} aria-controls="alta" onClick={alternar}>Nueva</KapiButton>
 *   <KapiCollapse id="alta" open={abierto}>…</KapiCollapse>
 */
export function KapiCollapse({ open = false, children, className, ...rest }: KapiCollapseProps) {
  return (
    <div
      {...rest}
      className={joinClasses("kapi-collapse", className)}
      data-open={open ? "" : undefined}
      inert={!open}
    >
      {/* El recorte va aparte: `min-height: 0` es lo que deja que la fila del grid llegue a cero. */}
      <div className="kapi-collapse__clip">{children}</div>
    </div>
  );
}
