/** Lado del ancla donde se abre el popover. */
export type PopoverSide = "top" | "bottom" | "left" | "right";
/** Alineación en el eje cruzado: inicio, centro o fin del ancla. */
export type PopoverAlign = "start" | "center" | "end";

export type PopoverRect = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
};
export type PopoverSize = { width: number; height: number };

export type PlacePopoverOptions = {
  /** Lado preferido. Default `"bottom"`. */
  side?: PopoverSide;
  /** Default `"start"`. */
  align?: PopoverAlign;
  /** Separación (px) entre ancla y popover. Default `6`. */
  offset?: number;
  /** Margen mínimo (px) al borde del viewport en el eje cruzado. Default `8`. */
  margin?: number;
};

export type PopoverPlacement = { top: number; left: number; side: PopoverSide; align: PopoverAlign };

const OPPOSITE: Record<PopoverSide, PopoverSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left"
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/** Espacio libre del ancla al borde del viewport en ese lado. */
const roomOn = (side: PopoverSide, a: PopoverRect, vp: PopoverSize) =>
  side === "bottom"
    ? vp.height - a.bottom
    : side === "top"
      ? a.top
      : side === "right"
        ? vp.width - a.right
        : a.left;

/**
 * Posición (coordenadas de viewport, `position: fixed`) de un popover anclado. En el eje principal
 * da vuelta al lado opuesto si no entra y del otro lado hay más lugar (sin medir, no da vuelta);
 * hacia arriba/izquierda nunca queda negativo. En el eje cruzado se acota al viewport con `margin`.
 */
export function placePopover(
  anchor: PopoverRect,
  popover: PopoverSize,
  viewport: PopoverSize,
  { side = "bottom", align = "start", offset = 6, margin = 8 }: PlacePopoverOptions = {}
): PopoverPlacement {
  const vertical = side === "top" || side === "bottom";
  const main = vertical ? popover.height : popover.width;
  const room = roomOn(side, anchor, viewport);
  const flip = main > 0 && main + offset > room && roomOn(OPPOSITE[side], anchor, viewport) > room;
  const final = flip ? OPPOSITE[side] : side;

  const mainPos =
    final === "bottom"
      ? anchor.bottom + offset
      : final === "right"
        ? anchor.right + offset
        : final === "top"
          ? Math.max(0, anchor.top - offset - popover.height)
          : Math.max(0, anchor.left - offset - popover.width);

  const start = vertical ? anchor.left : anchor.top;
  const length = vertical ? anchor.width : anchor.height;
  const size = vertical ? popover.width : popover.height;
  const cross =
    align === "start" ? start : align === "end" ? start + length - size : start + (length - size) / 2;
  const limit = (vertical ? viewport.width : viewport.height) - size - margin;
  const crossPos = clamp(cross, margin, Math.max(limit, margin));

  return vertical
    ? { top: mainPos, left: crossPos, side: final, align }
    : { top: crossPos, left: mainPos, side: final, align };
}

type Containing = { contains: (node: never) => boolean } | null | undefined;

/** ¿El evento cayó fuera del popover y de su ancla? (target nulo: no se considera afuera). */
export const isOutsidePopover = (target: unknown, nodes: ReadonlyArray<Containing>): boolean =>
  target != null && !nodes.some((n) => n?.contains(target as never));
