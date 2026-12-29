import type { HTMLAttributes, Ref } from "react";

/** Atributos nativos (`id`, `data-*`…) van al `<span>`; `style` se combina con las medidas (gana `style`). */
export type KapiSkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` del esqueleto. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Ancho: número en px o cualquier medida CSS (`"60%"`). */
  width?: number | string | undefined;
  /** Alto: número en px o cualquier medida CSS. */
  height?: number | string | undefined;
  /** Radio del borde: número en px o cualquier medida CSS. */
  radius?: number | string | undefined;
  /**
   * Va dentro de un renglón, en el lugar del texto: el renglón conserva su alto y nada salta al llegar el dato.
   * @default false
   */
  inline?: boolean | undefined;
};

/** Placeholder con shimmer: `{cargando ? <KapiSkeleton width="60%" height={16} /> : <Contenido />}`. */
export const KapiSkeleton = ({
  width = "100%",
  height = 14,
  radius = 8,
  inline = false,
  className,
  style,
  ...rest
}: KapiSkeletonProps) => (
  <span
    {...rest}
    className={`kapi-sk${inline ? " kapi-sk--inline" : ""}${className ? ` ${className}` : ""}`}
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);
