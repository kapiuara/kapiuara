import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type CapyButtonVariant =
  | "default"
  | "primary"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "tonal"
  | "ghost"
  | "outline-primary"
  | "outline-success"
  | "outline-warning"
  | "outline-danger"
  | "tonal-primary"
  | "tonal-success"
  | "tonal-warning"
  | "tonal-danger";

export type CapyButtonSize = "sm" | "md" | "lg";

export type CapyButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Estilo del botón. `default` es el neutro (borde + card). */
  variant?: CapyButtonVariant;
  /** Escala de control compartida con inputs y selects (sm / md / lg). */
  size?: CapyButtonSize;
  /** Botón cuadrado sólo de ícono (pasa `aria-label`). */
  iconOnly?: boolean;
  /** Borde con el color del texto (`currentColor`). */
  bordered?: boolean;
  /** Ícono (lucide-react) a la izquierda del texto. */
  icon?: ReactNode;
  /** Texto del botón (va a la derecha del `icon`). */
  children?: ReactNode;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement>;
};

/** Clases de un botón. Pura y exportada: es lo que se testea (no el markup). */
export const buttonClasses = ({
  variant = "default",
  size = "md",
  iconOnly = false,
  bordered = false,
  className = ""
}: Pick<CapyButtonProps, "variant" | "size" | "iconOnly" | "bordered" | "className"> = {}): string =>
  [
    "capy-btn",
    variant !== "default" && `capy-btn--${variant}`,
    size !== "md" && `capy-btn--${size}`,
    iconOnly && "capy-btn--iconbtn",
    bordered && "capy-btn--bordered",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Botón base de Suave: variantes de color, tamaños, sólo ícono y borde. Acepta los atributos nativos de `<button>`. */
export const CapyButton = ({
  variant = "default",
  size = "md",
  iconOnly = false,
  bordered = false,
  icon,
  className,
  type = "button",
  children,
  ref,
  ...rest
}: CapyButtonProps) => {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses({ variant, size, iconOnly, bordered, className })}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
};
