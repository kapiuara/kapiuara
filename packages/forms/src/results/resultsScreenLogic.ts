// Las decisiones de la pantalla de resultados: el valor de los filtros, el nombre del corte y qué
// cantidades de una sección se pueden mostrar.
import type {
  KapiResultFilter,
  KapiResultFilterOption,
  KapiResultFilterValue,
  KapiResultSectionCounts,
  KapiResultSectionSide
} from "./types";

/** El valor con un filtro cambiado; `null` lo quita. */
export const withFilter = (
  value: KapiResultFilterValue,
  filterId: string,
  next: string | null
): KapiResultFilterValue => {
  const { [filterId]: _previous, ...rest } = value;
  return next === null ? rest : { ...rest, [filterId]: next };
};

/** Las opciones elegidas, en el orden de los filtros. Un valor que ya no existe no cuenta. */
export const chosenOptions = (
  filters: readonly KapiResultFilter[],
  value: KapiResultFilterValue
): KapiResultFilterOption[] =>
  filters.flatMap((filter) => filter.options.find((option) => option.value === value[filter.id]) ?? []);

/** El nombre del corte: lo que se eligió. `undefined` si no se sabe. */
export const cutLabelOf = (
  filters: readonly KapiResultFilter[],
  value: KapiResultFilterValue
): string | undefined =>
  chosenOptions(filters, value)
    .map((option) => option.label)
    .join(", ") || undefined;

/**
 * Si las cantidades de una sección se pueden mostrar. Por debajo del mínimo, el número de
 * respuestas es justo lo que el «no hay suficientes respuestas» de sus preguntas no dice.
 */
export const canShowCounts = (
  counts: KapiResultSectionSide | null,
  minimum: number
): counts is KapiResultSectionCounts => counts !== null && counts !== "hidden" && counts.answers >= minimum;
