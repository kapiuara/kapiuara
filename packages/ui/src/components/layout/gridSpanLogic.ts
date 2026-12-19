import type { CSSProperties } from "react";
import { gapValue, type KapiGap } from "./layoutPrimitives";

/** Breakpoints de la grilla por columnas, de menor a mayor. `xs` empieza en 0. */
export const KAPI_BREAKPOINTS = ["xs", "sm", "md", "lg", "xl", "xxl"] as const;

export type KapiBreakpoint = (typeof KAPI_BREAKPOINTS)[number];

/** Un valor suelto (vale desde `xs`) o uno por breakpoint (`{ xs: 6, md: 4 }`, mobile-first). */
export type KapiResponsive<T> = T | Partial<Record<KapiBreakpoint, T>>;

/** Ancho mínimo del contenedor (px) desde el que rige cada breakpoint. */
export type KapiBreakpoints = Record<KapiBreakpoint, number>;

/**
 * Umbrales por defecto. Son los mismos números que Bootstrap 5, pero se miden contra el ancho de la
 * grilla y no contra el de la ventana. Tienen que coincidir con los `@container` de `gridSpan.css`
 * (lo ata `gridSpanLogic.test.ts`): CSS no deja leer una variable dentro de una condición.
 */
export const DEFAULT_BREAKPOINTS: KapiBreakpoints = {
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1400
};

/** Orden de un item: número, o los extremos de la fila. */
export type KapiColOrder = number | "first" | "last";

/** Estilo que sólo lleva custom properties (`--…`): se puede indexar por nombre y pasar a `style`. */
export type KapiCustomPropsStyle = CSSProperties & { [name: `--${string}`]: string | number };

type CustomProps = Record<string, string | number>;

const isValid = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** Un valor suelto -> `{ xs: valor }`; un objeto pasa; `undefined` -> `{}`. */
export const toBreakpointMap = <T>(
  value: KapiResponsive<T> | undefined
): Partial<Record<KapiBreakpoint, T>> => {
  if (value === undefined) return {};
  if (typeof value === "object" && value !== null) return value as Partial<Record<KapiBreakpoint, T>>;
  return { xs: value as T };
};

/**
 * Umbrales efectivos: defaults + overrides. Ignora lo inválido, fuerza `xs: 0` y mantiene el orden
 * creciente (un breakpoint nunca queda por debajo del anterior).
 */
export const resolveBreakpoints = (overrides?: Partial<Record<KapiBreakpoint, number>>): KapiBreakpoints => {
  const out = { ...DEFAULT_BREAKPOINTS };
  let previous = 0;
  for (const bp of KAPI_BREAKPOINTS) {
    const wanted = overrides?.[bp];
    const value = bp === "xs" ? 0 : isValid(wanted) && wanted >= 0 ? wanted : DEFAULT_BREAKPOINTS[bp];
    out[bp] = Math.max(value, previous);
    previous = out[bp];
  }
  return out;
};

/** El mayor breakpoint cuyo umbral entra en `width` (semántica `min-width`). */
export const activeBreakpoint = (width: number, breakpoints: KapiBreakpoints): KapiBreakpoint => {
  let active: KapiBreakpoint = "xs";
  for (const bp of KAPI_BREAKPOINTS) if (width >= breakpoints[bp]) active = bp;
  return active;
};

/** Cantidad de pistas: entero >= 1 o `undefined`. */
export const normalizeColumns = (columns: number | undefined): number | undefined =>
  isValid(columns) && columns >= 1 ? Math.floor(columns) : undefined;

/**
 * Estilo inline de una grilla por columnas. Escribe custom properties y NUNCA `gridTemplateColumns`
 * ni `gap`: un inline le gana a cualquier regla de la app, y las custom properties no.
 */
export const gridSpanStyle = (
  columns: number,
  gap: KapiGap | undefined,
  rowGap?: KapiGap | undefined,
  columnGap?: KapiGap | undefined
): KapiCustomPropsStyle => {
  const style: CustomProps = { "--kapi-grid-tracks": columns };
  // `--kapi-grid-gap` es el de las columnas: los desplazamientos de `KapiCol` se calculan con él.
  const g = gapValue(columnGap ?? gap);
  if (g !== undefined) style["--kapi-grid-gap"] = g;
  // El de las filas va aparte y sólo si se pidió un eje, para que el default no cambie.
  // Con sólo `columnGap`, las filas vuelven al contexto y no siguen a las columnas.
  if (rowGap !== undefined || columnGap !== undefined)
    style["--kapi-grid-row-gap"] = gapValue(rowGap ?? gap) ?? "var(--kapi-grid-gap-ctx)";
  return style as KapiCustomPropsStyle;
};

const ORDER_LAST = "calc(var(--kapi-grid-tracks) + 1)";

/**
 * Custom properties de un `KapiCol`: `--kapi-col-{span|offset|order}-{breakpoint}`, sólo las que se
 * pasaron. La cascada mobile-first (un breakpoint hereda del menor) la resuelve el CSS.
 */
export const colStyle = ({
  span,
  offset,
  order
}: {
  span?: KapiResponsive<number> | undefined;
  offset?: KapiResponsive<number> | undefined;
  order?: KapiResponsive<KapiColOrder> | undefined;
}): KapiCustomPropsStyle => {
  const style: CustomProps = {};
  for (const [bp, v] of Object.entries(toBreakpointMap(span))) {
    if (isValid(v) && v >= 1) style[`--kapi-col-span-${bp}`] = Math.floor(v);
  }
  for (const [bp, v] of Object.entries(toBreakpointMap(offset))) {
    if (isValid(v) && v >= 0) style[`--kapi-col-offset-${bp}`] = Math.floor(v);
  }
  for (const [bp, v] of Object.entries(toBreakpointMap(order))) {
    if (v === "first") style[`--kapi-col-order-${bp}`] = -1;
    else if (v === "last") style[`--kapi-col-order-${bp}`] = ORDER_LAST;
    else if (isValid(v)) style[`--kapi-col-order-${bp}`] = Math.trunc(v);
  }
  return style as KapiCustomPropsStyle;
};

/**
 * Si una grilla de `tracks` columnas pasa a una sola cuando mide menos de 576px (ver
 * `stackOnNarrow` de `KapiGrid`): sólo las de 2 a 4 columnas, que son las de un formulario o una
 * fila de datos; una de 12 pistas reparte por `KapiCol` y cada columna ya decide su `span`.
 */
export const stacksOnNarrow = (tracks: number | undefined, enabled: boolean): boolean =>
  enabled && tracks !== undefined && tracks >= 2 && tracks <= 4;
