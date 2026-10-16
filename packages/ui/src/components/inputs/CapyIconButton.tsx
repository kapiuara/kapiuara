import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export type CapyIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** Nombre accesible (el botón no tiene texto visible). */
  "aria-label": string;
  /** Ícono (lucide-react). Si falta, muestra el glifo `⋯` (acciones de fila). */
  icon?: ReactNode;
};

/** Clases del botón. Pura y exportada para testear. */
export const iconButtonClasses = (className = ""): string =>
  ["capy-btn", "capy-btn--icon", className].filter(Boolean).join(" ");

/** Botón cuadrado de ícono (`.capy-btn--icon`), p. ej. el `⋯` de acciones de una fila. */
export const CapyIconButton = forwardRef<HTMLButtonElement, CapyIconButtonProps>(function CapyIconButton(
  { icon, className, type = "button", ...rest },
  ref
) {
  return (
    <button ref={ref} type={type} className={iconButtonClasses(className)} {...rest}>
      {icon ?? "⋯"}
    </button>
  );
});

export default CapyIconButton;
