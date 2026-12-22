/**
 * Id fijo de la opción «Otro» de `KapiChoiceList`: es lo que aparece en `value` cuando se elige.
 * El texto que se escribe al lado viaja aparte (`otherText`).
 */
export const KAPI_CHOICE_OTHER = "__other__";

/** Tipo del id de la opción «Otro» (`KAPI_CHOICE_OTHER`). */
export type KapiChoiceOtherId = typeof KAPI_CHOICE_OTHER;

/**
 * Por qué una respuesta de `KapiChoiceList` no vale: `required` sin elegir nada, `too-few` menos que
 * `min`, `too-many` más que `max` y `other-empty` «Otro» elegido sin texto. La app (o la librería de
 * formularios) lo traduce a un mensaje.
 */
export type KapiChoiceInvalidReason = "required" | "too-few" | "too-many" | "other-empty";

/** Lo que mira `validateChoice`. */
export type KapiChoiceValidation<Id extends string = string> = {
  /** El valor del control: un id o `null` (única), o la lista de ids (múltiple). */
  value: Id | null | readonly Id[];
  /** Mínimo de elecciones (múltiple). */
  min?: number | undefined;
  /** Máximo de elecciones (múltiple). */
  max?: number | undefined;
  /** El texto de «Otro». */
  otherText?: string | undefined;
  /** Sin elegir nada no vale. */
  required?: boolean | undefined;
};

const asList = <Id extends string>(value: Id | null | readonly Id[]): readonly Id[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;

/**
 * Valida una respuesta de `KapiChoiceList`. Pura. Vacía y opcional siempre vale (el mínimo aplica
 * sólo a quien respondió). Orden: `required`, `too-few`, `too-many`, `other-empty`.
 */
export const validateChoice = <Id extends string>({
  value,
  min,
  max,
  otherText,
  required
}: KapiChoiceValidation<Id>): KapiChoiceInvalidReason | null => {
  const list = asList(value);
  if (list.length === 0) return required ? "required" : null;
  if (min !== undefined && list.length < min) return "too-few";
  if (max !== undefined && list.length > max) return "too-many";
  if (list.includes(KAPI_CHOICE_OTHER as Id) && (otherText ?? "").trim() === "") return "other-empty";
  return null;
};

/** ¿Se llegó al máximo? Sin `max`, nunca. Pura. */
export const choiceLimitReached = (count: number, max: number | undefined): boolean =>
  max !== undefined && count >= max;

/**
 * Alterna un id en una elección múltiple, en el orden en que se eligió. En el máximo, un id nuevo no
 * entra y devuelve el MISMO arreglo (así el componente sabe que no cambió nada). Pura.
 */
export const toggleChoice = <Id extends string>(
  current: readonly Id[],
  id: Id,
  max?: number | undefined
): readonly Id[] => {
  if (current.includes(id)) return current.filter((c) => c !== id);
  if (choiceLimitReached(current.length, max)) return current;
  return [...current, id];
};
