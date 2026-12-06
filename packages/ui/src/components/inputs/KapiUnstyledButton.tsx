import type { ButtonHTMLAttributes, Ref } from "react";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import { joinClasses } from "../rootProps";
import "./KapiUnstyledButton.css";

/** Atributos nativos (`onClick`, `aria-*`, `role`, `data-*`…) van al `<button>`. */
export type KapiUnstyledButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Ocupa todo el ancho de su contenedor (un ítem de una lista para elegir). @default false */
  fullWidth?: boolean | undefined;
  /** Ref al `<button>` nativo (con `render`, al elemento que se dibuja). */
  ref?: Ref<HTMLButtonElement> | undefined;
  /**
   * Dibuja OTRO elemento con el mismo aspecto (ninguno), como en `KapiButton`: una fila entera que es
   * un enlace del router (`render={<Link to="/normas/12" />}`). El enlace no toma el color ni el
   * subrayado de los links; al pasar, subraya lo que lleve `kapi-unstyled-btn__title` (el título de
   * la fila). Sin `type` en ese caso.
   */
  render?: KapiRender | undefined;
};

/**
 * Un `<button>` sin aspecto propio: sin fondo, borde ni relleno, con la letra, el color y la
 * alineación de donde está. Es la parte accionable de algo que se dibuja con otros componentes
 * adentro (un ítem de una lista maestro-detalle, una tarjeta entera que abre algo). `type="button"`
 * por defecto, y el anillo de foco es el del sistema.
 *
 * ```tsx
 * <KapiUnstyledButton fullWidth aria-current={activa} onClick={() => elegir(n.id)}>
 *   <KapiText weight="semibold">{n.titulo}</KapiText>
 * </KapiUnstyledButton>
 * ```
 */
export function KapiUnstyledButton({
  fullWidth = false,
  type = "button",
  render,
  className,
  ref,
  children,
  ...rest
}: KapiUnstyledButtonProps) {
  const propias: SlotProps = {
    className: joinClasses("kapi-unstyled-btn", fullWidth && "kapi-unstyled-btn--full", className),
    ...(render === undefined ? { type } : {}),
    ...rest
  };
  return renderSlot(render, propias, { ref, children }, (props) => <button {...props} />);
}
