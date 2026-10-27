import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type KapiButtonVariant =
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

export type KapiButtonSize = "sm" | "md" | "lg";

export type KapiButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Estilo del botón. `default` es el neutro (borde + card). */
  variant?: KapiButtonVariant;
  /** Escala de control compartida con inputs y selects (sm / md / lg). */
  size?: KapiButtonSize;
  /** Botón cuadrado sólo de ícono (pasa `aria-label`). */
  iconOnly?: boolean;
  /** Borde con el color del texto (`currentColor`). */
  bordered?: boolean;
  /** Ícono (lucide-react) a la izquierda del texto. */
  icon?: ReactNode;
  /** Texto del botón (va a la derecha del `icon`). */
  children?: ReactNode;
  /**
   * Acción en curso: deshabilita el botón (`disabled` nativo, así que tampoco manda el formulario con Enter),
   * marca `aria-busy` y dibuja un spinner centrado sin cambiar el ancho. El botón pierde el foco al
   * deshabilitarse, por eso el anuncio del estado pertenece a una región viva de la app, no al botón.
   * @default false
   */
  loading?: boolean;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement>;
};

/** Clases de un botón. Pura y exportada: es lo que se testea (no el markup). */
export const buttonClasses = ({
  variant = "default",
  size = "md",
  iconOnly = false,
  bordered = false,
  loading = false,
  className = ""
}: Pick<
  KapiButtonProps,
  "variant" | "size" | "iconOnly" | "bordered" | "loading" | "className"
> = {}): string =>
  [
    "kapi-btn",
    variant !== "default" && `kapi-btn--${variant}`,
    size !== "md" && `kapi-btn--${size}`,
    iconOnly && "kapi-btn--iconbtn",
    bordered && "kapi-btn--bordered",
    loading && "is-loading",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Botón base: variantes de color, tamaños, sólo ícono y borde. Acepta los atributos nativos de `<button>`. */
export const KapiButton = ({
  variant = "default",
  size = "md",
  iconOnly = false,
  bordered = false,
  icon,
  loading = false,
  disabled,
  className,
  type = "button",
  children,
  ref,
  ...rest
}: KapiButtonProps) => {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses({ variant, size, iconOnly, bordered, loading, className })}
      {...rest}
      disabled={loading || disabled}
      {...(loading ? { "aria-busy": true } : {})}
    >
      {loading ? (
        // The content keeps its box (opacity 0) so the button never changes width; the spinner floats above.
        <>
          <span className="kapi-spinner kapi-btn__spinner" aria-hidden="true" />
          <span className="kapi-btn__content">
            {icon}
            {children}
          </span>
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
};
