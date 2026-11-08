import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";

export type KapiIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** Nombre accesible (el botón no tiene texto visible). */
  "aria-label": string;
  /** Ícono (lucide-react). Si falta, muestra el glifo `⋯` (acciones de fila). */
  icon?: ReactNode;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /**
   * Dibuja OTRO elemento con el aspecto del botón de ícono: el `<Link>` de tu router, un `<a>`.
   * Mismas reglas que `KapiButton`: clases unidas, estilos fundidos, handlers encadenados con el
   * tuyo primero. `type` no viaja —sólo tiene sentido en un `<button>`— y `disabled` va como
   * `aria-disabled`, que es lo válido fuera de un control nativo.
   */
  render?: KapiRender | undefined;
};

/** Clases del botón. Pura y exportada para testear. */
export const iconButtonClasses = (className = ""): string =>
  ["kapi-btn", "kapi-btn--icon", className].filter(Boolean).join(" ");

/** Botón cuadrado de ícono (`.kapi-btn--icon`), p. ej. el `⋯` de acciones de una fila. */
export const KapiIconButton = ({
  icon,
  className,
  type = "button",
  disabled,
  ref,
  render,
  ...rest
}: KapiIconButtonProps) => {
  const contenido = icon ?? "⋯";
  const propias: SlotProps = { className: iconButtonClasses(className), ...rest };

  if (render !== undefined) {
    return renderSlot(
      render,
      propias,
      {
        "aria-disabled": disabled || undefined,
        onClick: disabled
          ? (event: unknown) => (event as { preventDefault(): void }).preventDefault()
          : undefined,
        ref,
        children: contenido
      },
      (props) => (
        <button {...props} type={type}>
          {contenido}
        </button>
      )
    );
  }

  return (
    <button ref={ref} type={type} disabled={disabled} className={iconButtonClasses(className)} {...rest}>
      {contenido}
    </button>
  );
};
