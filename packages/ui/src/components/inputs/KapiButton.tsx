import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import {
  buttonLookModifier,
  resolveButtonLook,
  type KapiButtonAppearance,
  type KapiLegacyButtonVariant,
  type KapiTone
} from "../tone";

import "./KapiButton.css";

export type { KapiButtonAppearance } from "../tone";

/** Color de un botón: cualquier `KapiTone` (`neutral` es el botón por defecto, borde + card). */
export type KapiButtonTone = KapiTone;

/**
 * @deprecated Valores combinados de color y forma (`primary`, `outline-danger`, `tonal-success`…):
 * usar `tone` (`KapiButtonTone`) + `variant` (`KapiButtonAppearance`). Siguen andando hasta 1.0.
 */
export type KapiButtonVariant = KapiLegacyButtonVariant;

export type KapiButtonSize = "sm" | "md" | "lg";

export type KapiButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /**
   * Color del botón. `neutral` es el botón por defecto (borde + card). Sin `tone`, `neutral`, salvo
   * `variant="tonal"`, que sin color es `primary`.
   * @default "neutral"
   */
  tone?: KapiButtonTone | undefined;
  /**
   * Forma: `solid` (color pleno) · `outline` (borde de color) · `tonal` (fondo suave) · `ghost`
   * (sin fondo). Los valores viejos que mezclan color y forma (`primary`, `outline-danger`,
   * `tonal-success`…) siguen andando pero están deprecados: el color va en `tone`.
   * @default "solid"
   */
  variant?: KapiButtonAppearance | KapiLegacyButtonVariant | undefined;
  /** Escala de control compartida con inputs y selects (sm / md / lg). */
  size?: KapiButtonSize | undefined;
  /** Botón cuadrado sólo de ícono (pasa `aria-label`). */
  iconOnly?: boolean | undefined;
  /** Borde con el color del texto (`currentColor`). */
  bordered?: boolean | undefined;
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
  loading?: boolean | undefined;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/** Clases de un botón. Pura y exportada: es lo que se testea (no el markup). */
export const buttonClasses = ({
  tone,
  variant,
  size = "md",
  iconOnly = false,
  bordered = false,
  loading = false,
  className = ""
}: Pick<
  KapiButtonProps,
  "tone" | "variant" | "size" | "iconOnly" | "bordered" | "loading" | "className"
> = {}): string => {
  const modifier = buttonLookModifier(resolveButtonLook(tone, variant));
  return [
    "kapi-btn",
    modifier !== null && `kapi-btn--${modifier}`,
    size !== "md" && `kapi-btn--${size}`,
    iconOnly && "kapi-btn--iconbtn",
    bordered && "kapi-btn--bordered",
    loading && "is-loading",
    className
  ]
    .filter(Boolean)
    .join(" ");
};

/** Botón base: color (`tone`), forma (`variant`), tamaños, sólo ícono y borde. Acepta los atributos nativos de `<button>`. */
export const KapiButton = ({
  tone,
  variant,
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
      className={buttonClasses({ tone, variant, size, iconOnly, bordered, loading, className })}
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
