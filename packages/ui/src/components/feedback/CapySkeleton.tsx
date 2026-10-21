import type { HTMLAttributes } from "react";

/** Atributos nativos (`id`, `data-*`…) van al `<span>`; `style` se combina con las medidas (gana `style`). */
export type CapySkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ancho: número en px o cualquier medida CSS (`"60%"`). */
  width?: number | string;
  /** Alto: número en px o cualquier medida CSS. */
  height?: number | string;
  /** Radio del borde: número en px o cualquier medida CSS. */
  radius?: number | string;
};

/** Placeholder con shimmer: `{cargando ? <CapySkeleton width="60%" height={16} /> : <Contenido />}`. */
export const CapySkeleton = ({
  width = "100%",
  height = 14,
  radius = 8,
  className,
  style,
  ...rest
}: CapySkeletonProps) => (
  <span
    {...rest}
    className={`capy-sk${className ? ` ${className}` : ""}`}
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);
