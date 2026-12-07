import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { resolveHeight, type KapiHeight } from "../scaleLogic";
import { BRAND_LOADER_SLOTS } from "./brandLoaderSlots";
import "./KapiBrandLoader.css";

/** Textos de `KapiBrandLoader`. */
export type KapiBrandLoaderLabels = {
  /** Texto oculto que anuncia la espera (el logo es decorativo). */
  label: string;
};

export const DEFAULT_BRAND_LOADER_LABELS: KapiBrandLoaderLabels = {
  label: "Cargando…"
};

/** Partes de `KapiBrandLoader` que acepta `classNames`: `root` y `logo`. */
export type KapiBrandLoaderClassNames = {
  [P in keyof typeof BRAND_LOADER_SLOTS.parts]?: string | undefined;
};

/** Fondo de la espera: la banda de marca o la superficie de la página. */
export type KapiBrandLoaderSurface = "brand" | "plain";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<div role="status">`. */
export type KapiBrandLoaderProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div role="status">`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte: `classNames={{ logo: "mi-logo" }}`. Se suman a las propias. */
  classNames?: KapiBrandLoaderClassNames | undefined;
  /**
   * Logo de la marca. Es decorativo (va con `aria-hidden`): lo que se anuncia es `labels.label`,
   * así que un `<img>` puede ir con `alt=""`. Su tamaño lo decide el logo.
   */
  logo: ReactNode;
  /** Cubre la ventana entera (`100dvh`): arranque de la app, comprobación de sesión. Ignora `minHeight`. */
  fullScreen?: boolean | undefined;
  /**
   * Alto mínimo cuando no es `fullScreen`: un alto con nombre (`"card"` 160px, la espera dentro de una
   * tarjeta; `"panel"`, `"viewer"`). Número = px o largo CSS siguen andando, en desuso.
   * @default "60vh"
   */
  minHeight?: KapiHeight | undefined;
  /**
   * `"brand"`: sobre la misma banda que `KapiPageHeader variant="hero"` (degradé del primario,
   * se pisa con `--kapi-pageheader-hero-bg`/`-fg`). `"plain"`: sin fondo propio, para dentro de
   * una tarjeta o un formulario.
   * @default "brand"
   */
  surface?: KapiBrandLoaderSurface | undefined;
  /** Textos propios (`label`); pisan a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiBrandLoaderLabels> | undefined;
};

/**
 * Espera «sin forma» con la marca: el logo centrado que respira (escala y opacidad, en loop)
 * sobre la banda de marca. Es para cuando todavía no se sabe qué se va a dibujar —el arranque,
 * la comprobación de sesión, el cambio de página—; lo que tiene forma conocida (una tabla, una
 * tarjeta) usa `KapiSkeleton`.
 *
 * Es un `role="status"` con el texto oculto «Cargando…». Como todo loop de carga, con movimiento
 * reducido NO se congela (parecería colgado): sigue, más lento.
 */
export function KapiBrandLoader({
  ref,
  classNames,
  className,
  style,
  logo,
  fullScreen = false,
  minHeight,
  surface = "brand",
  labels,
  ...rest
}: KapiBrandLoaderProps) {
  const tx = useLabels("brandLoader", DEFAULT_BRAND_LOADER_LABELS, labels);
  const alto = fullScreen ? undefined : resolveHeight(minHeight);
  const rootStyle =
    alto === undefined ? style : ({ "--kapi-brandloader-min": alto, ...style } as CSSProperties);
  return (
    <div
      aria-live="polite"
      {...rest}
      ref={ref}
      role="status"
      {...slot(
        BRAND_LOADER_SLOTS,
        "root",
        classNames,
        `kapi-brandloader--${surface}`,
        fullScreen && "kapi-brandloader--full",
        className
      )}
      style={rootStyle}
    >
      <span className="kapi-sr-only">{tx.label}</span>
      <span {...slot(BRAND_LOADER_SLOTS, "logo", classNames)} aria-hidden="true">
        {logo}
      </span>
    </div>
  );
}
