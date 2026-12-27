import type { CSSProperties } from "react";
import { resolveHeight, resolveSpace, type KapiHeight, type KapiSpace } from "../scaleLogic";

/**
 * Gap y relleno: un nombre de la escala (`"xs"` … `"xl"`, `--kapi-space-*`), un número (px) o un
 * largo CSS con unidad (`"1rem"`, `"var(--x)"`).
 */
export type KapiGap = KapiSpace;

export type KapiAlign = "start" | "center" | "end" | "stretch";

/**
 * Densidad de una primitiva de layout: el mismo componente en otro contexto, con nombre y sin número.
 * `none` pega (dos renglones de un mismo dato: el nombre y su documento en una celda, una cifra y su
 * rótulo), `compact` junta (rótulo y valor, una fila de insignias), `relaxed` separa (secciones de una página,
 * una lista de tarjetas). Sin `density`, el gap que corresponde a su contexto.
 */
export type KapiLayoutDensity = "none" | "compact" | "relaxed";
export type KapiClusterAlign = KapiAlign | "baseline";
export type KapiClusterJustify = "start" | "center" | "end" | "between";

/**
 * Elementos que pueden dibujar `KapiStack` y `KapiCluster` con `as`: contenedores, secciones,
 * listas y formularios. No texto ni tablas: eso no se apila con un flex.
 */
export type KapiLayoutElement =
  | "div"
  | "section"
  | "article"
  | "aside"
  | "header"
  | "footer"
  | "main"
  | "nav"
  | "ul"
  | "ol"
  | "form"
  | "fieldset";

const ALIGN: Record<KapiClusterAlign, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  baseline: "baseline"
};

const JUSTIFY: Record<KapiClusterJustify, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between"
};

/**
 * Nombre -> su token (`var(--kapi-space-md)`); número -> `Npx`; otro string -> tal cual;
 * `undefined` -> `undefined` (gana el default del CSS).
 */
export const gapValue = (gap: KapiGap | undefined): string | undefined => resolveSpace(gap);

/**
 * Un largo que NO es un espacio (un alto, un ancho de panel): número -> `Npx`, string -> tal cual. Un
 * nombre de la escala de espacios no se traduce acá, porque `"md"` como alto no significa 16px.
 */
export const lengthValue = (length: number | string | undefined): string | undefined =>
  typeof length === "number" ? `${length}px` : length;

/**
 * Los gaps de una primitiva con dos ejes. `rowGap`/`columnGap` pisan a `gap` SÓLO en su eje, y un eje
 * sin valor propio ni `gap` queda sin escribir: gana el default del contexto o de `density`, no el
 * del otro eje. `split` dice si alguno de los dos se pidió; sin eso el estilo es el de siempre.
 */
const axisGaps = (
  gap: KapiGap | undefined,
  rowGap: KapiGap | undefined,
  columnGap: KapiGap | undefined
): { row: string | undefined; column: string | undefined; split: boolean } => ({
  row: gapValue(rowGap ?? gap),
  column: gapValue(columnGap ?? gap),
  split: rowGap !== undefined || columnGap !== undefined
});

const compact = (style: CSSProperties): CSSProperties =>
  Object.fromEntries(Object.entries(style).filter(([, v]) => v !== undefined)) as CSSProperties;

const join = (...parts: Array<string | false | undefined>): string => parts.filter(Boolean).join(" ");

/**
 * Retorno de los helpers de primitivas: clase + estilo resuelto.
 * Tipado explícito para que el emit de `.d.ts` no tenga que nombrar tipos internos de `csstype` (TS2883).
 */
type PrimitiveProps = { className: string; style: CSSProperties };

/** Clases + estilo de KapiStack. `style` del usuario pisa al resuelto. */
export const stackProps = ({
  gap,
  align,
  fill,
  minHeight,
  className,
  style
}: {
  gap?: KapiGap | undefined;
  align?: KapiAlign | undefined;
  fill?: boolean | undefined;
  minHeight?: KapiHeight | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => {
  // The gap also goes to `--kapi-stackx-gap`, the inherited mirror that the end marker of `fill`
  // reads to give back exactly the gap before it (see `layout-primitives.css`). A `gap` in the
  // consumer's `style` wins, so it is mirrored too.
  const resolved = gapValue(gap);
  const own = style?.gap;
  const mirror = own === undefined ? resolved : lengthValue(own);
  return {
    className: join("kapi-stackx", fill === true && "kapi-stackx--fill", className),
    style: {
      ...compact({
        gap: resolved,
        alignItems: align && ALIGN[align],
        minHeight: resolveHeight(minHeight),
        ...(mirror === undefined ? {} : { "--kapi-stackx-gap": mirror })
      } as CSSProperties),
      ...style
    }
  };
};

/** Clases + estilo de KapiCluster. `wrap` default true. */
export const clusterProps = ({
  gap,
  rowGap,
  columnGap,
  justify,
  align,
  wrap = true,
  minHeight,
  className,
  style
}: {
  gap?: KapiGap | undefined;
  rowGap?: KapiGap | undefined;
  columnGap?: KapiGap | undefined;
  justify?: KapiClusterJustify | undefined;
  align?: KapiClusterAlign | undefined;
  wrap?: boolean | undefined;
  minHeight?: KapiHeight | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => {
  const axes = axisGaps(gap, rowGap, columnGap);
  return {
    // Sin wrap y entre extremos es un renglón título/detalle: el CSS deja que ceda el título.
    className: join(
      "kapi-clusterx",
      !wrap && "kapi-clusterx--nowrap",
      justify === "between" && "kapi-clusterx--between",
      className
    ),
    style: {
      ...compact({
        // Por eje se escriben las dos longhands y nunca `gap`: mezclar atajo y lados hace que React
        // avise al re-renderizar. Con `split`, el `gap` ya está repartido en `row`/`column`.
        ...(axes.split ? { rowGap: axes.row, columnGap: axes.column } : { gap: axes.row }),
        justifyContent: justify && JUSTIFY[justify],
        alignItems: align && ALIGN[align],
        flexWrap: wrap ? undefined : "nowrap",
        minHeight: resolveHeight(minHeight)
      }),
      ...style
    }
  };
};

/**
 * `gridTemplateColumns` de KapiGrid. `cols` (entero >= 1) gana sobre `min`.
 * `min` usa `auto-fit` con `minmax(min(100%, Npx), 1fr)` para no desbordar en contenedores angostos.
 * Sin ninguno: `undefined` (el CSS aplica un `min` por defecto).
 */
/**
 * Ancho mínimo con nombre de la tarjeta que se repite en un `KapiGrid`: `xs` 160px (una cifra con
 * su rótulo: cinco entran en una fila de 960px), `sm` 220px (una tarjeta chica, el default), `md`
 * 280px (una tarjeta con texto), `lg` 340px (una tarjeta con contenido). Cada paso suma 60px.
 */
export type KapiGridMin = "xs" | "sm" | "md" | "lg";

const GRID_MIN: Readonly<Record<KapiGridMin, string>> = {
  xs: "160px",
  sm: "220px",
  md: "280px",
  lg: "340px"
};

/** `min` de `KapiGrid` como largo CSS. */
export const gridMin = (min: KapiGridMin | number | (string & {})): string =>
  typeof min === "number" ? `${min}px` : (GRID_MIN[min as KapiGridMin] ?? min);

export const gridColumns = (
  cols?: number,
  min?: KapiGridMin | number | (string & {})
): string | undefined => {
  if (cols !== undefined && Number.isFinite(cols) && cols >= 1) {
    return `repeat(${Math.floor(cols)}, minmax(0, 1fr))`;
  }
  if (min === undefined) return undefined;
  return `repeat(auto-fit, minmax(min(100%, ${gridMin(min)}), 1fr))`;
};

export const gridProps = ({
  gap,
  rowGap,
  columnGap,
  cols,
  min,
  responsive = false,
  className,
  style
}: {
  gap?: KapiGap | undefined;
  rowGap?: KapiGap | undefined;
  columnGap?: KapiGap | undefined;
  cols?: number | undefined;
  min?: KapiGridMin | number | (string & {}) | undefined;
  /**
   * Con `cols`: hasta `cols` columnas, y menos cuando cada una quedaría por debajo de
   * `--kapi-grid-col-min` (20rem). Pasa por `--kapi-grid-cols` / `--kapi-grid-gap` en vez de
   * `gridTemplateColumns`.
   */
  responsive?: boolean | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
} = {}): PrimitiveProps => {
  const fixed = cols !== undefined && Number.isFinite(cols) && cols >= 1 ? Math.floor(cols) : undefined;
  const axes = axisGaps(gap, rowGap, columnGap);
  if (responsive && fixed !== undefined) {
    return {
      className: join("kapi-gridx", "kapi-gridx--cols", className),
      // El gap va por variable: el CSS lo usa para el gap y para calcular cuántas columnas entran.
      style: {
        "--kapi-grid-cols": fixed,
        // `--kapi-grid-gap` es el de las columnas (el CSS lo usa para calcular cuántas entran); el de
        // las filas va aparte y sólo si se pidió, así el default no cambia ni una línea del `style`.
        ...compact({
          "--kapi-grid-gap": axes.column,
          "--kapi-grid-row-gap": axes.split ? (axes.row ?? "var(--kapi-grid-gap-ctx)") : undefined
        } as CSSProperties),
        ...style
      } as CSSProperties
    };
  }
  return {
    className: join("kapi-gridx", className),
    style: {
      ...compact({
        ...(axes.split ? { rowGap: axes.row, columnGap: axes.column } : { gap: axes.row }),
        gridTemplateColumns: gridColumns(cols, min)
      }),
      ...style
    }
  };
};

/**
 * Estilo de `KapiBox`: relleno por eje. `padX`/`padY` pisan a `pad` en su eje y `padTop`/`padBottom`
 * pisan a `padY` en su lado. Escribe los cuatro lados
 * y nunca el atajo `padding`: mezclar atajo y lados hace que React avise al re-renderizar. El `style`
 * del usuario pisa al resuelto.
 */
export const boxStyle = ({
  pad,
  padX,
  padY,
  padTop,
  padBottom,
  minHeight,
  style
}: {
  pad?: KapiGap | undefined;
  padX?: KapiGap | undefined;
  padY?: KapiGap | undefined;
  padTop?: KapiGap | undefined;
  padBottom?: KapiGap | undefined;
  minHeight?: KapiHeight | undefined;
  style?: CSSProperties | undefined;
} = {}): CSSProperties => {
  const x = gapValue(padX ?? pad);
  return {
    ...compact({
      paddingTop: gapValue(padTop ?? padY ?? pad),
      paddingBottom: gapValue(padBottom ?? padY ?? pad),
      paddingLeft: x,
      paddingRight: x,
      minHeight: resolveHeight(minHeight)
    }),
    ...style
  };
};
