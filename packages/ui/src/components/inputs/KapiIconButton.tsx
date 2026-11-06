import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type KapiIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** Nombre accesible (el botón no tiene texto visible). */
  "aria-label": string;
  /** Ícono (lucide-react). Si falta, muestra el glifo `⋯` (acciones de fila). */
  icon?: ReactNode;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/** Clases del botón. Pura y exportada para testear. */
export const iconButtonClasses = (className = ""): string =>
  ["kapi-btn", "kapi-btn--icon", className].filter(Boolean).join(" ");

/** Botón cuadrado de ícono (`.kapi-btn--icon`), p. ej. el `⋯` de acciones de una fila. */
export const KapiIconButton = ({ icon, className, type = "button", ref, ...rest }: KapiIconButtonProps) => {
  return (
    <button ref={ref} type={type} className={iconButtonClasses(className)} {...rest}>
      {icon ?? "⋯"}
    </button>
  );
};
