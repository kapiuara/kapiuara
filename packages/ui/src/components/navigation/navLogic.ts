import { isFamilyTone, type KapiToneName } from "../tone";

/**
 * Aspecto de `KapiNav`, el mismo vocabulario que el `nav` de Bootstrap:
 * - `underline`: el activo se marca con una barra debajo (al costado, en vertical).
 * - `pills`: el activo es una píldora llena del color del `tone`.
 * - `tabs`: pestañas con borde que se apoyan sobre el contenido de abajo.
 */
export type KapiNavVariant = "underline" | "pills" | "tabs";

/** Dirección de la lista: `horizontal` (barra superior) o `vertical` (menú lateral). */
export type KapiNavOrientation = "horizontal" | "vertical";

/** Escala de los enlaces; el alto sale de `--kapi-ctl-h*`, así que acompaña a `density`. */
export type KapiNavSize = "sm" | "md" | "lg";

/**
 * Reparto del espacio en horizontal: `start` · `center` · `end` alinean; `fill` estira cada enlace
 * según su texto hasta ocupar el ancho (`nav-fill`); `justified` les da a todos el mismo ancho
 * (`nav-justified`).
 */
export type KapiNavJustify = "start" | "center" | "end" | "fill" | "justified";

export type NavClassesInput = {
  variant?: KapiNavVariant | undefined;
  orientation?: KapiNavOrientation | undefined;
  size?: KapiNavSize | undefined;
  justify?: KapiNavJustify | undefined;
  tone?: KapiToneName | undefined;
};

/**
 * Modificadores de la raíz de `KapiNav`. Pura y exportada: es lo que se testea (no el markup).
 * Los defaults no escriben clase (`md`, `start`, `primary`), así el markup corto es el común. Una
 * familia propia de la app lleva `--family`: su color llega por los slots locales `--kapi-tone*`
 * que el componente pone en `style`.
 */
export const navModifiers = ({
  variant = "underline",
  orientation = "horizontal",
  size = "md",
  justify = "start",
  tone
}: NavClassesInput = {}): string[] =>
  [
    `kapi-nav--${variant}`,
    orientation === "vertical" && "kapi-nav--vertical",
    size !== "md" && `kapi-nav--${size}`,
    justify !== "start" && `kapi-nav--${justify}`,
    tone !== undefined &&
      tone !== "primary" &&
      (isFamilyTone(tone) ? "kapi-nav--family" : `kapi-nav--${tone}`)
  ].filter((c): c is string => typeof c === "string");

/** `underline` y `pills` marcan el activo con el indicador deslizante; `tabs` lo pinta en el enlace. */
export const navHasIndicator = (variant: KapiNavVariant = "underline"): boolean => variant !== "tabs";
