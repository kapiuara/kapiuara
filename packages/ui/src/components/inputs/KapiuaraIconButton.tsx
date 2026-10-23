import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type KapiuaraIconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "aria-label"
> & {
  /** Nombre accesible (el botón no tiene texto visible). */
  "aria-label": string;
  /** Ícono (lucide-react). Si falta, muestra el glifo `⋯` (acciones de fila). */
  icon?: ReactNode;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement>;
};

/** Clases del botón. Pura y exportada para testear. */
export const iconButtonClasses = (className = ""): string =>
  ["kapiuara-btn", "kapiuara-btn--icon", className].filter(Boolean).join(" ");

/** Botón cuadrado de ícono (`.kapiuara-btn--icon`), p. ej. el `⋯` de acciones de una fila. */
export const KapiuaraIconButton = ({
  icon,
  className,
  type = "button",
  ref,
  ...rest
}: KapiuaraIconButtonProps) => {
  return (
    <button ref={ref} type={type} className={iconButtonClasses(className)} {...rest}>
      {icon ?? "⋯"}
    </button>
  );
};
