import type { CSSProperties } from "react";

/** Gap: número = px; string = largo CSS crudo (`"1rem"`, `"var(--x)"`). */
export type CapyGap = number | string;

export type CapyAlign = "start" | "center" | "end" | "stretch";
export type CapyClusterAlign = CapyAlign | "baseline";
export type CapyClusterJustify = "start" | "center" | "end" | "between";

const ALIGN: Record<CapyClusterAlign, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  baseline: "baseline"
};

const JUSTIFY: Record<CapyClusterJustify, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between"
};

/** Número -> `Npx`; string -> tal cual; `undefined` -> `undefined` (gana el default del CSS). */
export const gapValue = (gap: CapyGap | undefined): string | undefined =>
  gap === undefined ? undefined : typeof gap === "number" ? `${gap}px` : gap;

const compact = (style: CSSProperties): CSSProperties =>
  Object.fromEntries(Object.entries(style).filter(([, v]) => v !== undefined)) as CSSProperties;

const join = (...parts: Array<string | false | undefined>): string => parts.filter(Boolean).join(" ");

/**
 * Retorno de los helpers de primitivas: clase + estilo resuelto.
 * Tipado explícito para que el emit de `.d.ts` no tenga que nombrar tipos internos de `csstype` (TS2883).
 */
type PrimitiveProps = { className: string; style: CSSProperties };

/** Clases + estilo de CapyStack. `style` del usuario pisa al resuelto. */
export const stackProps = ({
  gap,
  align,
  className,
  style
}: {
  gap?: CapyGap | undefined;
  align?: CapyAlign | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => ({
  className: join("capy-stackx", className),
  style: { ...compact({ gap: gapValue(gap), alignItems: align && ALIGN[align] }), ...style }
});

/** Clases + estilo de CapyCluster. `wrap` default true. */
export const clusterProps = ({
  gap,
  justify,
  align,
  wrap = true,
  className,
  style
}: {
  gap?: CapyGap | undefined;
  justify?: CapyClusterJustify | undefined;
  align?: CapyClusterAlign | undefined;
  wrap?: boolean | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => ({
  className: join("capy-clusterx", className),
  style: {
    ...compact({
      gap: gapValue(gap),
      justifyContent: justify && JUSTIFY[justify],
      alignItems: align && ALIGN[align],
      flexWrap: wrap ? undefined : "nowrap"
    }),
    ...style
  }
});

/**
 * `gridTemplateColumns` de CapyGrid. `cols` (entero >= 1) gana sobre `min`.
 * `min` usa `auto-fit` con `minmax(min(100%, Npx), 1fr)` para no desbordar en contenedores angostos.
 * Sin ninguno: `undefined` (el CSS aplica un `min` por defecto).
 */
export const gridColumns = (cols?: number, min?: number | string): string | undefined => {
  if (cols !== undefined && Number.isFinite(cols) && cols >= 1) {
    return `repeat(${Math.floor(cols)}, minmax(0, 1fr))`;
  }
  if (min === undefined) return undefined;
  const m = typeof min === "number" ? `${min}px` : min;
  return `repeat(auto-fit, minmax(min(100%, ${m}), 1fr))`;
};

export const gridProps = ({
  gap,
  cols,
  min,
  responsive = false,
  className,
  style
}: {
  gap?: CapyGap | undefined;
  cols?: number | undefined;
  min?: number | string | undefined;
  /**
   * Con `cols`: las columnas bajan con el ancho del contenedor (container queries): 2 bajo 768px,
   * 1 bajo 480px. Pasa por `--capy-grid-cols` / `--capy-grid-cols-md` en vez de `gridTemplateColumns`.
   */
  responsive?: boolean | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => {
  const fixed = cols !== undefined && Number.isFinite(cols) && cols >= 1 ? Math.floor(cols) : undefined;
  if (responsive && fixed !== undefined) {
    return {
      className: join("capy-gridx", "capy-gridx--cols", className),
      style: {
        ...compact({ gap: gapValue(gap) }),
        "--capy-grid-cols": fixed,
        "--capy-grid-cols-md": Math.min(fixed, 2),
        ...style
      } as CSSProperties
    };
  }
  return {
    className: join("capy-gridx", className),
    style: { ...compact({ gap: gapValue(gap), gridTemplateColumns: gridColumns(cols, min) }), ...style }
  };
};
