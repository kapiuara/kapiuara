/** Lado del ancla donde se abre el popover. */
export type KapiPopoverSide = "top" | "bottom" | "left" | "right";
/** Alineación en el eje cruzado: inicio, centro o fin del ancla. */
export type KapiPopoverAlign = "start" | "center" | "end";

export type KapiPopoverRect = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
};
export type KapiPopoverSize = { width: number; height: number };
/** Lo visible de la ventana: `height` es el borde inferior y `top` el superior (con el teclado abierto). */
type PopoverViewport = KapiPopoverSize & { top?: number | undefined };
/** Ancla puntual (p. ej. la posición del click derecho). */
export type KapiPopoverPoint = { x: number; y: number };
/** Rect, punto o `null` (sin ancla: se usa `fallback`). */
export type KapiPopoverAnchor = KapiPopoverRect | KapiPopoverPoint | null;

/**
 * Cuándo da vuelta al lado opuesto en el eje principal:
 * - `"auto"`: si está medido, no entra y del otro lado hay más lugar (default).
 * - `"if-overflow"`: siempre que no entre, sin mirar el otro lado ni si está medido.
 * - `false`: nunca.
 */
export type KapiPopoverFlip = "auto" | "if-overflow" | false;

/**
 * Ancho del popover:
 * - `"content"`: el propio (medido o estimado), sin tocar (default).
 * - `"anchor"`: exactamente el del ancla (salida `width`).
 * - `"min-anchor"`: al menos el del ancla (salida `minWidth`).
 * - `{ max }`: fijo, `max` acotado al viewport menos los márgenes (salida `width`).
 */
export type KapiPopoverWidth = "content" | "anchor" | "min-anchor" | { max: number };

export type KapiPlacePopoverOptions = {
  /** Lado preferido. Default `"bottom"`. */
  side?: KapiPopoverSide | undefined;
  /** Default `"start"`. `"auto"` elige inicio o fin del ancla según el lugar (menús de acciones). */
  align?: KapiPopoverAlign | "auto" | undefined;
  /** Separación (px) entre ancla y popover. Default `6`. */
  offset?: number | undefined;
  /** Margen mínimo (px) al borde del viewport en el eje cruzado. Default `8`. */
  margin?: number | undefined;
  /** Default `"auto"`. */
  flip?: KapiPopoverFlip | undefined;
  /**
   * Acotar al viewport con `margin`: `true` sólo el eje cruzado (default), `"both"` también el
   * principal, `false` nada.
   */
  shift?: boolean | "both" | undefined;
  /** Piso (px) de la posición hacia arriba/izquierda en el eje principal. Default `0`. */
  mainMin?: number | undefined;
  /** Default `"content"`. */
  width?: KapiPopoverWidth | undefined;
  /** Dirección del texto: en `"rtl"` el inicio/fin horizontal se espeja. Default `"ltr"`. */
  dir?: "ltr" | "rtl" | undefined;
  /** Esquina donde va el popover sin ancla (`null`). Default `{ x: margin, y: margin }`. */
  fallback?: KapiPopoverPoint | undefined;
};

export type KapiPopoverPlacement = {
  top: number;
  left: number;
  side: KapiPopoverSide;
  align: KapiPopoverAlign;
  /** Centro horizontal del popover (para CSS que centra con `translateX(-50%)`). */
  centerX: number;
  /** Con `width: "anchor"` o `{ max }`. */
  width?: number | undefined;
  /** Con `width: "min-anchor"`. */
  minWidth?: number | undefined;
};

const OPPOSITE: Record<KapiPopoverSide, KapiPopoverSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left"
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/** Acota `value` a `[from + margin, viewport - size - margin]`; si no entra, queda en `from + margin`. */
export const shiftIntoView = (value: number, size: number, viewport: number, margin = 8, from = 0): number =>
  clamp(value, from + margin, Math.max(viewport - size - margin, from + margin));

/**
 * Normaliza un ancla a rect (un punto es un rect de 0×0). Se distingue por `top`: un `DOMRect`
 * también trae `x`/`y`, pero es un rect.
 */
const toRect = (anchor: KapiPopoverRect | KapiPopoverPoint): KapiPopoverRect =>
  "top" in anchor
    ? anchor
    : { top: anchor.y, bottom: anchor.y, left: anchor.x, right: anchor.x, width: 0, height: 0 };

/** Ancho seguro: no finito o negativo → 0. */
const safeWidth = (w: number) => (Number.isFinite(w) && w > 0 ? w : 0);

/** Espacio libre del ancla al borde del viewport en ese lado. */
const roomOn = (side: KapiPopoverSide, a: KapiPopoverRect, vp: PopoverViewport) =>
  side === "bottom"
    ? vp.height - a.bottom
    : side === "top"
      ? a.top - (vp.top ?? 0)
      : side === "right"
        ? vp.width - a.right
        : a.left;

const shouldFlip = (flip: KapiPopoverFlip, main: number, offset: number, room: number, opposite: number) =>
  flip === "auto"
    ? main > 0 && main + offset > room && opposite > room
    : flip === "if-overflow"
      ? main + offset > room
      : false;

/**
 * Alineación `"auto"` (en coordenadas físicas: start = izquierda/arriba): al fin del ancla si al
 * inicio desborda o el ancla está en la segunda mitad del viewport, salvo que al fin desborde.
 */
const autoAlign = (start: number, length: number, size: number, viewport: number, margin: number) => {
  const overflowsEnd = size > 0 && start + size > viewport - margin;
  const inSecondHalf = start + length / 2 > viewport / 2;
  const overflowsStartWhenEnd = size > 0 && start + length - size < margin;
  return (overflowsEnd || inSecondHalf) && !overflowsStartWhenEnd ? "end" : "start";
};

const mirror = (a: KapiPopoverAlign): KapiPopoverAlign => (a === "start" ? "end" : a === "end" ? "start" : a);

/**
 * Motor único de posicionamiento (coordenadas de viewport, `position: fixed`) de un elemento
 * flotante anclado a un rect, un punto o nada. En el eje principal da vuelta según `flip`; hacia
 * arriba/izquierda nunca queda por debajo de `mainMin`. En el eje cruzado se acota al viewport con
 * `margin` (`shift`). Puro: el tamaño puede venir medido o estimado.
 */
export function placePopover(
  anchor: KapiPopoverAnchor,
  popover: KapiPopoverSize,
  viewport: PopoverViewport,
  {
    side = "bottom",
    align = "start",
    offset = 6,
    margin = 8,
    flip = "auto",
    shift = true,
    mainMin = 0,
    width: widthMode = "content",
    dir = "ltr",
    fallback = { x: margin, y: margin }
  }: KapiPlacePopoverOptions = {}
): KapiPopoverPlacement {
  const rect = anchor ? toRect(anchor) : null;
  const vertical = side === "top" || side === "bottom";
  const from = viewport.top ?? 0;

  // Ancho efectivo y lo que se informa como width/minWidth.
  let boxWidth = popover.width;
  let width: number | undefined;
  let minWidth: number | undefined;
  if (widthMode === "anchor") {
    width = safeWidth(rect?.width ?? 0);
    boxWidth = width;
  } else if (widthMode === "min-anchor") {
    minWidth = rect?.width ?? 0;
    boxWidth = Math.max(popover.width, minWidth);
  } else if (typeof widthMode === "object") {
    width = Math.max(0, Math.min(widthMode.max, viewport.width - margin * 2));
    boxWidth = width;
  }
  const box = { width: boxWidth, height: popover.height };

  let final = side;
  let mainPos: number;
  let cross: number;
  let resolved: KapiPopoverAlign;
  if (!rect) {
    // Sin ancla: en la esquina `fallback`, sin offset ni vuelta.
    mainPos = vertical ? fallback.y : fallback.x;
    cross = vertical ? fallback.x : fallback.y;
    resolved = align === "auto" ? "start" : align;
  } else {
    const main = vertical ? box.height : box.width;
    const room = roomOn(side, rect, viewport);
    if (shouldFlip(flip, main, offset, room, roomOn(OPPOSITE[side], rect, viewport))) final = OPPOSITE[side];

    mainPos =
      final === "bottom"
        ? rect.bottom + offset
        : final === "right"
          ? rect.right + offset
          : final === "top"
            ? Math.max(mainMin, rect.top - offset - box.height)
            : Math.max(mainMin, rect.left - offset - box.width);

    const start = vertical ? rect.left : rect.top;
    const length = vertical ? rect.width : rect.height;
    const size = vertical ? box.width : box.height;
    const crossViewport = vertical ? viewport.width : viewport.height;
    const rtl = dir === "rtl" && vertical;
    // `physical` se calcula en coordenadas físicas; `resolved` vuelve a ser lógico (respeta `dir`).
    const physical =
      align === "auto" ? autoAlign(start, length, size, crossViewport, margin) : rtl ? mirror(align) : align;
    resolved = rtl ? mirror(physical) : physical;
    cross =
      physical === "start" ? start : physical === "end" ? start + length - size : start + (length - size) / 2;
  }

  const crossSize = vertical ? box.width : box.height;
  const mainSize = vertical ? box.height : box.width;
  const crossPos = shift
    ? shiftIntoView(
        cross,
        crossSize,
        vertical ? viewport.width : viewport.height,
        margin,
        vertical ? 0 : from
      )
    : cross;
  // Con el teclado abierto el ancla puede quedar tapada: el popover no se va con ella.
  if (shift === "both" || (vertical && viewport.top !== undefined))
    mainPos = shiftIntoView(
      mainPos,
      mainSize,
      vertical ? viewport.height : viewport.width,
      margin,
      vertical ? from : 0
    );

  const top = vertical ? mainPos : crossPos;
  const left = vertical ? crossPos : mainPos;
  const out: KapiPopoverPlacement = {
    top,
    left,
    side: final,
    align: resolved,
    centerX: left + box.width / 2
  };
  if (width !== undefined) out.width = width;
  if (minWidth !== undefined) out.minWidth = minWidth;
  return out;
}

/** Piso del alto máximo: dos opciones de una lista. Con menos no se puede elegir nada. */
const MIN_MAX_HEIGHT = 96;

/**
 * Alto máximo del popover para no salirse de lo visible, en el lado que eligió `placePopover`: el lugar que
 * deja el ancla en ese lado o, si puede taparla (`shift: "both"`, a los costados o sin ancla), todo el alto.
 */
export const popoverMaxHeight = (
  anchor: KapiPopoverAnchor,
  side: KapiPopoverSide,
  viewport: PopoverViewport,
  { offset = 6, margin = 8, shift = true }: Pick<KapiPlacePopoverOptions, "offset" | "margin" | "shift"> = {}
): number => {
  const from = viewport.top ?? 0;
  let room = viewport.height - from - margin * 2;
  if (anchor && shift !== "both" && (side === "top" || side === "bottom")) {
    const rect = toRect(anchor);
    const beside =
      side === "bottom"
        ? viewport.height - Math.max(rect.bottom, from)
        : Math.min(rect.top, viewport.height) - from;
    room = Math.min(room, beside - offset - margin);
  }
  return Math.max(MIN_MAX_HEIGHT, Math.floor(room));
};

/** ¿Dos ubicaciones son iguales? (guarda de igualdad para no re-renderizar en loop). */
export const samePlacement = (a: KapiPopoverPlacement | null, b: KapiPopoverPlacement | null): boolean =>
  a === b ||
  (!!a &&
    !!b &&
    a.top === b.top &&
    a.left === b.left &&
    a.side === b.side &&
    a.align === b.align &&
    a.width === b.width &&
    a.minWidth === b.minWidth &&
    a.centerX === b.centerX);

type Containing = { contains: (node: never) => boolean } | null | undefined;

/** ¿El evento cayó fuera del popover y de su ancla? (target nulo: no se considera afuera). */
export const isOutsidePopover = (target: unknown, nodes: ReadonlyArray<Containing>): boolean =>
  target != null && !nodes.some((n) => n?.contains(target as never));
