// Lógica pura de «seleccionar todo el dataset» de KapiTable (sin React).
// La tabla ofrece el gesto y el número; el estado «todas» es del consumidor.
import { formatCount } from "../../hooks/numberFormatLogic";
import { DEFAULT_TABLE_LABELS, type KapiTableLabels } from "./tableLabels";
import type { SelectionState } from "./tableLogic";

/** Textos del aviso del dataset (`{n}` se reemplaza por el número ya formateado). */
export type DatasetNoticeLabels = Pick<
  KapiTableLabels,
  "datasetHint" | "datasetHintOne" | "datasetAction" | "datasetSelected" | "datasetSelectedOne"
>;

const fill = (template: string, n: number, locale: string | undefined) =>
  template.replace("{n}", formatCount(n, locale));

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
export const datasetHintLabel = (
  shown: number,
  _total?: number,
  labels: DatasetNoticeLabels = DEFAULT_TABLE_LABELS,
  locale?: string
): string => (shown === 1 ? labels.datasetHintOne : fill(labels.datasetHint, shown, locale));

/** Acción que extiende (sólo se ofrece con más de una fila, así que va siempre en plural): «Seleccionar las 1.234 del total». */
export const datasetActionLabel = (
  total: number,
  labels: DatasetNoticeLabels = DEFAULT_TABLE_LABELS,
  locale?: string
): string => fill(labels.datasetAction, total, locale);

/** Aviso ya extendido: «Están seleccionadas las 1.234 del total.». */
export const datasetSelectedLabel = (
  total: number,
  labels: DatasetNoticeLabels = DEFAULT_TABLE_LABELS,
  locale?: string
): string => (total === 1 ? labels.datasetSelectedOne : fill(labels.datasetSelected, total, locale));
