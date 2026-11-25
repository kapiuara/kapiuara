import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import {
  buttonLookModifier,
  resolveButtonLook,
  type KapiButtonAppearance,
  type KapiLegacyButtonVariant,
  isFamilyTone,
  type KapiToneName
} from "../tone";

import "./KapiButton.css";

export type { KapiButtonAppearance } from "../tone";

/**
 * Color de un botón: cualquier `KapiTone` o una familia propia de la app (`neutral` es el botón por
 * defecto, borde + card).
 */
export type KapiButtonTone = KapiToneName;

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
  /**
   * Ícono a la DERECHA, después del contenido (`Ingresar →`). Se llama `endIcon` porque es el
   * nombre que ya usa `KapiInput` para lo mismo; `icon` se quedó como está para no romper a nadie.
   */
  endIcon?: ReactNode;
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
  /**
   * Dibuja OTRO elemento con el aspecto y el comportamiento del botón: el `<Link>` de tu router,
   * un `<a>`, lo que sea. Puede ser un elemento ya armado o una función que recibe las props.
   *
   * Existe porque copiar las clases a mano es lo único que había, y queda desincronizado al primer
   * cambio. Las clases se unen, los estilos se funden, los handlers corren los dos (primero el
   * tuyo; si frenás el evento, el interno no corre) — las mismas reglas del passthrough nativo.
   *
   * `type` no viaja: sólo tiene sentido en un `<button>` de verdad. Y si el botón está `disabled`
   * o `loading`, el elemento recibe `aria-disabled` en vez del atributo `disabled`, que no es
   * válido fuera de un control nativo.
   *
   *   <KapiButton render={<Link to="/altas" />}>Nueva persona</KapiButton>
   */
  render?: KapiRender | undefined;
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
  // Una familia propia no tiene una clase por forma y color: son cuatro formas que leen los slots
  // locales (`--kapi-tone*`) que el componente pone en `style`.
  const modifier = isFamilyTone(tone)
    ? `family-${resolveButtonLook(undefined, variant).appearance}`
    : buttonLookModifier(resolveButtonLook(tone, variant));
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
  endIcon,
  loading = false,
  disabled,
  className,
  style,
  type = "button",
  children,
  ref,
  render,
  ...rest
}: KapiButtonProps) => {
  // Una familia sin registrar vuelve como `undefined` (el neutral) y avisa en desarrollo.
  const family = useToneLook("KapiButton", tone);
  const apagado = loading || disabled;
  const contenido = loading ? (
    // The content keeps its box (opacity 0) so the button never changes width; the spinner floats above.
    <>
      <span className="kapi-spinner kapi-btn__spinner" aria-hidden="true" />
      <span className="kapi-btn__content">
        {icon}
        {children}
        {endIcon}
      </span>
    </>
  ) : (
    <>
      {icon}
      {children}
      {endIcon}
    </>
  );

  const propias: SlotProps = {
    className: buttonClasses({ tone: family.tone, variant, size, iconOnly, bordered, loading, className }),
    ...(family.style || style ? { style: { ...family.style, ...style } } : {}),
    ...rest
  };

  // `render` dibuja otro elemento (un `<Link>`, un `<a>`): ahí `disabled` no es un atributo válido
  // y `type` no significa nada, así que el estado apagado viaja por ARIA y el click se frena.
  if (render !== undefined) {
    return renderSlot(
      render,
      propias,
      {
        "aria-disabled": apagado || undefined,
        "aria-busy": loading || undefined,
        onClick: apagado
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
    <button ref={ref} type={type} {...propias} disabled={apagado} {...(loading ? { "aria-busy": true } : {})}>
      {contenido}
    </button>
  );
};
