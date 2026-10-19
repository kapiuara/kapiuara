import type { HTMLAttributes } from "react";

/** Atributos nativos (`id`, `data-*`…) van al `<span>`; `style` se combina con las medidas (gana `style`). */
export type CapySkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  width?: number | string;
  height?: number | string;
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
