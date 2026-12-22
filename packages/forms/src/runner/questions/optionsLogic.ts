// Las opciones de una pregunta tal como se dibujan: en el orden de esta persona y con «Otro».
import { shuffleItems } from "../../shuffleLogic";
import type { KapiFormOption } from "../../model";

/**
 * Las opciones en el orden que le toca a esta persona. Se mezclan sólo si la pregunta lo pide y hay
 * semilla; la de cada pregunta es `semilla:idDePregunta`, así dos preguntas no salen mezcladas igual.
 */
export const orderOptions = (
  options: readonly KapiFormOption[],
  shuffle: boolean | undefined,
  seed: string | undefined,
  questionId: string
): KapiFormOption[] =>
  shuffle === true && seed !== undefined ? shuffleItems(options, `${seed}:${questionId}`) : [...options];
