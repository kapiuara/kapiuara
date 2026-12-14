import { useRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { useExitPresence } from "../overlays/useExitPresence";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import {
  buttonLookModifier,
  resolveButtonLook,
  type KapiButtonAppearance,
  isFamilyTone,
  type KapiToneName
} from "../tone";

import { controlSizeName, withControlSize, type KapiControlSize } from "../scaleLogic";
import { slot } from "../slotsLogic";
import { BUTTON_SLOTS } from "./buttonSlots";
import type { KapiClassNames } from "../slotCatalog";

import "./KapiButton.css";

export type { KapiButtonAppearance } from "../tone";

/**
 * Color de un botón: cualquier `KapiTone` o una familia propia de la app (`neutral` es el botón por
 * defecto, borde + card).
 */
export type KapiButtonTone = KapiToneName;

/** Un paso de la escala compartida (`xs` … `xl`) o el alto en px. */
export type KapiButtonSize = KapiControlSize;

/** Alineación del contenido de un `KapiButton` más ancho que él. */
export type KapiButtonJustify = "center" | "start" | "between";

/** Partes de `KapiButton` que acepta `classNames` (las dos sólo existen con `loading`). */
export type KapiButtonClassNames = KapiClassNames<"button">;

export type KapiButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /**
   * Color del botón. `neutral` es el botón por defecto (borde + card). Sin `tone`, `neutral`, salvo
   * `variant="tonal"`, que sin color es `primary`.
   * @default "neutral"
   */
  tone?: KapiButtonTone | undefined;
  /**
   * Forma: `solid` (color pleno) · `outline` (borde de color) · `tonal` (fondo suave) · `ghost`
   * (sin fondo) · `link` (texto subrayado, sin la caja del control: una acción dentro de un texto;
   * sin `tone` es primary). Si navega, va `KapiLink` o un `<a>` con `render`.
   * @default "solid"
   */
  variant?: KapiButtonAppearance | undefined;
  /** Ocupa todo el ancho de su contenedor (el botón de un login, las acciones en el celular). @default false */
  fullWidth?: boolean | undefined;
  /**
   * Dónde va el contenido dentro del botón cuando el botón es más ancho que él (`fullWidth`, una
   * columna): `start` alinea ícono y texto al inicio (una lista vertical de accesos, todos del mismo
   * ancho y con los bordes alineados), `between` manda el `endIcon` al final.
   * @default "center"
   */
  justify?: KapiButtonJustify | undefined;
  /** El texto se parte en renglones si no entra. Sin esto el botón es un renglón: nunca parte su texto. @default false */
  wrap?: boolean | undefined;
  /**
   * Escala de control compartida con inputs y selects: `xs` · `sm` · `md` · `lg` · `xl`. Un número es
   * el alto en px (escape: relleno y letra quedan los de `md`).
   * @default "md"
   */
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
   * Acción en curso: el botón no responde (ni `onClick`, ni Enter/Espacio, ni el envío del formulario),
   * marca `aria-busy` y `aria-disabled`, y dibuja un spinner centrado sin cambiar el ancho. NO usa
   * `disabled` nativo a propósito: un botón deshabilitado pierde el foco y el teclado vuelve al
   * principio de la página; así el foco se queda donde estaba. El texto baja y se desvanece mientras
   * el spinner entra desde arriba, y al terminar hace el camino inverso; con movimiento reducido el
   * cambio es instantáneo.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Clases por parte: `classNames={{ spinner: "mi-spinner" }}`. Se suman a las propias, no las
   * reemplazan. Las dos partes (`spinner`, `content`) sólo se dibujan con `loading`.
   */
  classNames?: KapiButtonClassNames | undefined;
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
  fullWidth = false,
  justify = "center",
  wrap = false,
  className = ""
}: Pick<
  KapiButtonProps,
  | "tone"
  | "variant"
  | "size"
  | "iconOnly"
  | "bordered"
  | "loading"
  | "fullWidth"
  | "justify"
  | "wrap"
  | "className"
> = {}): string => {
  // Una familia propia no tiene una clase por forma y color: son cuatro formas que leen los slots
  // locales (`--kapi-tone*`) que el componente pone en `style`.
  const modifier = isFamilyTone(tone)
    ? `family-${resolveButtonLook(undefined, variant).appearance}`
    : buttonLookModifier(resolveButtonLook(tone, variant));
  return [
    "kapi-btn",
    modifier !== null && `kapi-btn--${modifier}`,
    variant === "link" && "kapi-btn--link",
    `kapi-btn--${controlSizeName(size)}`,
    iconOnly && "kapi-btn--iconbtn",
    bordered && "kapi-btn--bordered",
    fullWidth && "kapi-btn--full",
    justify !== "center" && `kapi-btn--justify-${justify}`,
    wrap && "kapi-btn--wrap",
    loading && "is-loading",
    className
  ]
    .filter(Boolean)
    .join(" ");
};

/** Botón base: color (`tone`), forma (`variant`), tamaños, sólo ícono y borde. Acepta los atributos nativos de `<button>`. */
// While loading the button keeps native focus (no `disabled`), so the click is stopped here: it
// cancels the activation, the consumer's `onClick` and the implicit submit of a `type="submit"`
// (Enter in a field clicks the form's default button, and a cancelled click submits nothing).
const frenarClick = (event: { preventDefault(): void }) => event.preventDefault();

export const KapiButton = ({
  tone,
  variant,
  size = "md",
  iconOnly = false,
  bordered = false,
  fullWidth = false,
  justify,
  wrap,
  icon,
  endIcon,
  loading = false,
  disabled,
  className,
  classNames,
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
  // After `loading` turns false the two parts stay mounted (`is-unloading`) until the content finishes
  // sliding back in; the wait comes from its computed transition, and reduced motion skips it.
  const contentRef = useRef<HTMLSpanElement>(null);
  const { present: conPartes, closing: saliendo } = useExitPresence(loading, contentRef);
  const contenido = conPartes ? (
    // The content keeps its box (opacity 0) so the button never changes width; the spinner floats above.
    <>
      <span {...slot(BUTTON_SLOTS, "spinner", classNames, "kapi-spinner")} aria-hidden="true" />
      <span ref={contentRef} {...slot(BUTTON_SLOTS, "content", classNames)}>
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
    className: buttonClasses({
      tone: family.tone,
      variant,
      size,
      iconOnly,
      bordered,
      loading,
      fullWidth,
      justify,
      wrap,
      className: saliendo ? `is-unloading${className ? ` ${className}` : ""}` : className
    }),
    ...(family.style || style || typeof size === "number"
      ? { style: withControlSize(size, { ...family.style, ...style }) }
      : {}),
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
    <button
      ref={ref}
      type={type}
      {...propias}
      disabled={disabled}
      {...(loading ? { "aria-busy": true } : {})}
      {...(loading && !disabled ? { "aria-disabled": true, onClick: frenarClick } : {})}
    >
      {contenido}
    </button>
  );
};
