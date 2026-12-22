// Cómo se dibuja una escala: los textos de los extremos o de cada punto según su preset.
import { KAPI_FORM_SCALE_PRESETS } from "../../model";
import type { KapiFormScaleQuestion } from "../../model";
import type { KapiQuestionnaireLabels } from "../labels";
import { scaleValues } from "../valueLogic";

/** Lo que necesita el control para dibujar la escala. */
export type ScaleDisplay = {
  /** Los puntos, con su texto cuando la escala lleva uno por punto. */
  points: { value: number; label?: string }[];
  /** El texto del extremo bajo. */
  startLabel: string | undefined;
  /** El texto del extremo alto. */
  endLabel: string | undefined;
  /** La escala es larga y sin texto por punto: en angosto pasa a lista. */
  narrow: boolean;
};

type ScaleLabels = Pick<KapiQuestionnaireLabels, "npsStart" | "npsEnd" | "likert5" | "likert7">;

/**
 * Los textos que la pregunta trae ganan siempre. Sin ellos, el preset pone los suyos: los extremos
 * de un NPS, o un texto por punto en una escala de acuerdo, pero sólo si el rango es el del preset
 * (un `likert5` de 0 a 4 no tiene cinco textos que le correspondan).
 */
export const scaleDisplay = (
  question: Pick<KapiFormScaleQuestion, "from" | "to" | "preset">,
  given: { fromLabel: string; toLabel: string },
  labels: ScaleLabels
): ScaleDisplay => {
  const values = scaleValues(question);
  const hasOwn = given.fromLabel !== "" || given.toLabel !== "";
  const own = { startLabel: given.fromLabel || undefined, endLabel: given.toLabel || undefined };
  const preset = question.preset;
  const range = preset === undefined || preset === "semantic" ? undefined : KAPI_FORM_SCALE_PRESETS[preset];
  const matches = range !== undefined && range.from === question.from && range.to === question.to;
  const narrow = values.length > 7;
  if (!hasOwn && matches && (preset === "likert5" || preset === "likert7")) {
    const texts: readonly string[] = preset === "likert5" ? labels.likert5 : labels.likert7;
    return {
      points: values.map((value, index) => ({ value, label: texts[index] ?? String(value) })),
      startLabel: undefined,
      endLabel: undefined,
      narrow: false
    };
  }
  const points = values.map((value) => ({ value }));
  if (!hasOwn && preset === "nps") {
    return { points, startLabel: labels.npsStart, endLabel: labels.npsEnd, narrow };
  }
  return { points, ...own, narrow };
};
