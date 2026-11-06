// Lógica pura del redimensionado por arrastre de KapiTable (sin React ni DOM).
// Durante el arrastre el ancho "borrador" se pinta por frame sin tocar el estado;
// el mapa de anchos se confirma UNA vez al soltar (o se descarta al cancelar).
import {
  clampColumnWidth,
  computeStickyOffsets,
  computeStickyRightOffsets,
  effectiveColumnWidth,
  resizeColumn,
  type KapiTableColumnWidths,
  type KapiTableSticky
} from "./tableLogic";

/** Arrastre en curso: dónde empezó y el ancho borrador actual (px enteros, ya acotado). */
export type ResizeDrag = {
  key: string;
  startX: number;
  startWidth: number;
  min: number;
  width: number;
  /** En RTL el borde de arrastre queda a la izquierda: mover el puntero a la izquierda agranda. */
  rtl?: boolean | undefined;
};

export const startResizeDrag = (
  key: string,
  startX: number,
  startWidth: number,
  min: number,
  rtl = false
): ResizeDrag => ({
  key,
  startX,
  startWidth,
  min,
  width: clampColumnWidth(startWidth, min),
  ...(rtl ? { rtl: true } : {})
});

/** Nuevo borrador para la posición del puntero, o `null` si el ancho no cambió (no hay que pintar). */
export const moveResizeDrag = (drag: ResizeDrag, clientX: number): ResizeDrag | null => {
  const moved = (clientX - drag.startX) * (drag.rtl ? -1 : 1);
  const width = clampColumnWidth(drag.startWidth + moved, drag.min);
  return width === drag.width ? null : { ...drag, width };
};

/**
 * Qué confirmar al terminar: el mapa de anchos con el ancho final al soltar, o `null` si no hay
 * nada que confirmar (se canceló, o se soltó sin cambiar el ancho de partida).
 */
export const endResizeDrag = (
  drag: ResizeDrag,
  widths: Readonly<KapiTableColumnWidths>,
  reason: "commit" | "cancel"
): KapiTableColumnWidths | null => {
  if (reason === "cancel") return null;
  if (drag.width === clampColumnWidth(drag.startWidth, drag.min)) return null;
  return resizeColumn(widths, drag.key, drag.width, 0, drag.min);
};

/**
 * ¿Hay que repintar el `left` borrador de una columna? Se compara contra lo que está
 * en pantalla: el último `left` pintado en este arrastre o, si no se pintó, el confirmado.
 */
export const needsDraftLeftPaint = (
  draftLeft: number | undefined,
  committedLeft: number | undefined,
  paintedLeft: number | undefined
): boolean => draftLeft !== (paintedLeft ?? committedLeft);

/** `left` de las columnas sticky con el ancho borrador de la columna arrastrada. */
export const draftStickyLefts = (
  columns: ReadonlyArray<{ key: string; sticky?: KapiTableSticky | undefined; width?: number | undefined }>,
  widths: Readonly<KapiTableColumnWidths>,
  key: string,
  width: number,
  startOffset: number
): Array<number | undefined> =>
  computeStickyOffsets(
    columns.map((c) => ({
      sticky: c.sticky,
      width: c.key === key ? width : effectiveColumnWidth(c, widths)
    })),
    startOffset
  );

/** `right` de las columnas fijas a la derecha con el ancho borrador de la columna arrastrada. */
export const draftStickyRights = (
  columns: ReadonlyArray<{ key: string; sticky?: KapiTableSticky | undefined; width?: number | undefined }>,
  widths: Readonly<KapiTableColumnWidths>,
  key: string,
  width: number,
  endOffset: number
): Array<number | undefined> =>
  computeStickyRightOffsets(
    columns.map((c) => ({
      sticky: c.sticky,
      width: c.key === key ? width : effectiveColumnWidth(c, widths)
    })),
    endOffset
  );
