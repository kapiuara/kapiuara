// Las decisiones de la pantalla de resultados: el valor de los filtros, el nombre del corte y qué
// cantidades de una sección se pueden mostrar.
import type {
  KapiResultDetail,
  KapiResultFilter,
  KapiResultFilterOption,
  KapiResultFilterValue,
  KapiResultQuestion,
  KapiResultSection,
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

/**
 * Una pregunta de una sección, sin sus cantidades de respuestas si son las que la sección ya muestra
 * arriba: repetidas en cada tarjeta son ruido. Si un lado difiere, quedan los dos.
 */
export const withoutRepeatedAnswers = (
  question: KapiResultQuestion,
  section: KapiResultSection,
  minimum: number
): KapiResultQuestion => {
  const same = (detail: KapiResultDetail | null, counts: KapiResultSectionSide | null): boolean =>
    detail === null ||
    detail.kind === "absent" ||
    detail.answers === undefined ||
    (canShowCounts(counts, minimum) && counts.answers === detail.answers);
  if (!same(question.total, section.total) || !same(question.cut, section.cut)) return question;
  const without = <T extends KapiResultDetail | null>(detail: T): T =>
    detail === null || detail.kind === "absent" ? detail : { ...detail, answers: undefined };
  return { ...question, total: without(question.total), cut: without(question.cut) };
};
