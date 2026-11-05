/* Fila clickeable de KapiTable y KapiDataTable (`onRowClick`, `getRowProps`): cuándo un clic o una tecla
   abre la fila y cómo se mezclan los atributos del consumidor con los propios. Pura: no toca el DOM real,
   recibe sólo lo que necesita (`closest`, `contains`, la selección), así se testea sin jsdom. */
import type { CSSProperties, HTMLAttributes, SyntheticEvent } from "react";
import { joinClasses } from "../rootProps";

/**
 * Lo que dentro de una fila tiene su propio comportamiento al hacer clic: un clic ahí NO abre la fila.
 * Cubre el checkbox de selección, el expansor, el botón ⋯, las acciones, enlaces y editores en la celda.
 */
export const ROW_INTERACTIVE_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "[role=checkbox]",
  "[role=button]",
  "[role=link]",
  "[role=menuitem]",
  "[role=switch]",
  "[contenteditable]:not([contenteditable=false])"
].join(", ");

/** Lo mínimo de la fila: saber si un nodo es suyo. */
export type RowClickContainer = { contains: (node: never) => boolean };

/** Lo mínimo de `window.getSelection()`. */
export type RowClickSelection = {
  isCollapsed: boolean;
  anchorNode: Node | null;
  focusNode: Node | null;
  toString: () => string;
};

const hasClosest = (target: unknown): target is { closest: (selector: string) => unknown } =>
  typeof target === "object" &&
  target !== null &&
  typeof (target as { closest?: unknown }).closest === "function";

/**
 * ¿El clic en `target` abre la fila? No, si cae en (o dentro de) un control de la fila, ni si la
 * persona está seleccionando texto de esa fila (arrastrar para copiar no es "abrir").
 */
export function shouldFireRowClick(
  target: unknown,
  row: RowClickContainer,
  selection: RowClickSelection | null
): boolean {
  if (target === null || target === undefined) return false;
  const contains = row.contains as (node: unknown) => boolean;
  if (hasClosest(target)) {
    const interactive = target.closest(ROW_INTERACTIVE_SELECTOR);
    if (interactive && contains.call(row, interactive)) return false;
  }
  if (selection && !selection.isCollapsed && selection.toString().trim() !== "") {
    if (contains.call(row, selection.anchorNode) || contains.call(row, selection.focusNode)) return false;
  }
  return true;
}

/** Enter sobre la fila enfocada (no sobre un control de adentro, que ya maneja su Enter). */
export function isRowActivationKey(event: {
  key: string;
  target: unknown;
  currentTarget: unknown;
  isComposing?: boolean | undefined;
}): boolean {
  return event.key === "Enter" && event.target === event.currentTarget && !event.isComposing;
}

/**
 * Atributos que `getRowProps` puede poner en el `<tr>` de una fila (también es la tarjeta en modo
 * `mobileCards`): los nativos de la fila más `data-*`.
 */
export type KapiTableRowAttributes = Omit<
  HTMLAttributes<HTMLTableRowElement>,
  "children" | "dangerouslySetInnerHTML"
> & {
  [dataAttribute: `data-${string}`]: string | number | boolean | undefined;
};

/** Lo propio de la fila que no se negocia con el consumidor. */
export type RowOwnProps = {
  className?: string | undefined;
  style?: CSSProperties | undefined;
  tabIndex?: number | undefined;
  onClick?: ((event: never) => void) | undefined;
  onMouseDown?: ((event: never) => void) | undefined;
  onKeyDown?: ((event: never) => void) | undefined;
};

type AnyHandler = (event: SyntheticEvent) => void;

/** Primero el del consumidor; si hizo `preventDefault`, el propio no corre. */
function chain(consumer: AnyHandler | undefined, own: AnyHandler | undefined): AnyHandler | undefined {
  if (!own) return consumer;
  if (!consumer) return own;
  return (event) => {
    consumer(event);
    if (!event.defaultPrevented) own(event);
  };
}

/**
 * Mezcla `getRowProps` con lo propio de la fila: clases unidas (las propias primero), estilos
 * mezclados con los propios ganando (el alto fijo de la fila virtual), `tabIndex` propio si lo hay,
 * y handlers encadenados con el del consumidor antes.
 */
export function mergeRowProps(
  consumer: KapiTableRowAttributes | undefined,
  own: RowOwnProps
): KapiTableRowAttributes {
  const c = consumer ?? {};
  const className = joinClasses(own.className, c.className) || undefined;
  const style = c.style || own.style ? { ...c.style, ...own.style } : undefined;
  const merged: KapiTableRowAttributes = { ...c, className, style };
  const tabIndex = own.tabIndex ?? c.tabIndex;
  if (tabIndex === undefined) delete merged.tabIndex;
  else merged.tabIndex = tabIndex;
  for (const key of ["onClick", "onMouseDown", "onKeyDown"] as const) {
    const handler = chain(c[key] as AnyHandler | undefined, own[key] as AnyHandler | undefined);
    if (handler) (merged as Record<string, unknown>)[key] = handler;
  }
  return merged;
}
