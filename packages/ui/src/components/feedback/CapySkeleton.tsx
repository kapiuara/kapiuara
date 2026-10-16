import type { CSSProperties } from "react";

export type CapySkeletonProps = {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
  style?: CSSProperties;
};

/** Placeholder con shimmer: `{cargando ? <CapySkeleton width="60%" height={16} /> : <Contenido />}`. */
export const CapySkeleton = ({
  width = "100%",
  height = 14,
  radius = 8,
  className,
  style
}: CapySkeletonProps) => (
  <span
    className={`capy-sk${className ? ` ${className}` : ""}`}
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);
