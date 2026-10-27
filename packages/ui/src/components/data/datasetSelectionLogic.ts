// Lógica pura de «seleccionar todo el dataset» de KapiTable (sin React).
// La tabla ofrece el gesto y el número; el estado «todas» es del consumidor.
import { formatCount } from "../../hooks/numberFormatLogic";
import type { SelectionState } from "./tableLogic";

export type DatasetNoticeState = "none" | "offer" | "selected";

/**
 * Qué aviso corresponde: ninguno, la oferta de extender, o el de ya extendido.
 * Una selección parcial nunca ofrece: no se puede extrapolar al dataset.
 */
export const datasetNoticeState = (input: {
  /** Estado del checkbox de la cabecera. */
  headerState: SelectionState;
  /** Filas seleccionables que la tabla tiene. */
  shown: number;
  /** Filas del dataset completo. */
  total: number;
  /** El consumidor ya extendió la selección. */
  selected: boolean;
}): DatasetNoticeState => {
  if (input.selected) return "selected";
  if (input.headerState === "all" && input.shown > 0 && input.total > input.shown) return "offer";
  return "none";
};

/** Aviso de oferta: «Seleccionaste las 10 de esta página.» («filas» es femenino). */
export const datasetHintLabel = (shown: number, _total?: number): string =>
  shown === 1
    ? "Seleccionaste la única de esta página."
    : `Seleccionaste las ${formatCount(shown)} de esta página.`;

/** Acción que extiende (sólo se ofrece con más de una fila, así que va siempre en plural): «Seleccionar las 1.234 del total». */
export const datasetActionLabel = (total: number): string =>
  `Seleccionar las ${formatCount(total)} del total`;

/** Aviso ya extendido: «Están seleccionadas las 1.234 del total.». */
export const datasetSelectedLabel = (total: number): string =>
  total === 1
    ? "Está seleccionada la única del total."
    : `Están seleccionadas las ${formatCount(total)} del total.`;
