import { navKeyOf, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import { isFamilyTone, type KapiToneName } from "../tone";
import type { KapiSize } from "../scaleLogic";

/**
 * Aspecto de `KapiNav`, el mismo vocabulario que el `nav` de Bootstrap:
 * - `underline`: el activo se marca con una barra debajo (al costado, en vertical).
 * - `pills`: el activo es una píldora llena del color del `tone`.
 * - `tabs`: pestañas con borde que se apoyan sobre el contenido de abajo.
 */
export type KapiNavVariant = "underline" | "pills" | "tabs";

/** Dirección de la lista: `horizontal` (barra superior) o `vertical` (menú lateral). */
export type KapiNavOrientation = "horizontal" | "vertical";

/** Escala de los enlaces (`xs` … `xl`); el alto sale de `--kapi-ctl-h*`, así que acompaña a `density`. */
export type KapiNavSize = KapiSize;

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
    `kapi-nav--${size}`,
    justify !== "start" && `kapi-nav--${justify}`,
    tone !== undefined &&
      tone !== "primary" &&
      (isFamilyTone(tone) ? "kapi-nav--family" : `kapi-nav--${tone}`)
  ].filter((c): c is string => typeof c === "string");

/** `underline` y `pills` marcan el activo con el indicador deslizante; `tabs` lo pinta en el enlace. */
export const navHasIndicator = (variant: KapiNavVariant = "underline"): boolean => variant !== "tabs";

/**
 * Pestaña a la que mueve el foco una tecla en un `KapiNav role="tablist"`: las flechas del eje de la
 * orientación (con vuelta, salteando las apagadas) y Home/End a los extremos. `current` es el índice
 * enfocado (`-1` si ninguno); `disabled[i]` marca las apagadas. `null` si la tecla no navega o no hay
 * pestañas elegibles. La tecla llega ya invertida en RTL (`logicalKeyOf`).
 */
export const navTabTarget = (
  key: string,
  current: number,
  disabled: readonly boolean[],
  orientation: KapiNavOrientation = "horizontal"
): number | null => {
  const dir = navKeyOf(key, orientation);
  if (!dir) return null;
  const enabled = disabled.flatMap((off, i) => (off ? [] : [i]));
  const next = nextEnabledIndex(current, dir, enabled);
  return next < 0 ? null : next;
};
