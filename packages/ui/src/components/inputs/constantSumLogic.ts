/* Reparto de un total entre opciones (`KapiConstantSum`), sin DOM. */
import { clampNumber, parseTypedNumber, snapToStep } from "./numberStepLogic";

/** El reparto: cuánto lleva cada opción. Una opción sin número no tiene clave. */
export type KapiConstantSumValue<Id extends string = string> = Partial<Record<Id, number>>;

/** Por qué un reparto no vale: falta responder, la suma no llega al total, o lo pasa. */
export type KapiConstantSumError = "required" | "under" | "over";

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** La suma de lo repartido. Redondea el ruido de coma flotante (0,1 + 0,2 da 0,3). */
export const sumOf = (value: Readonly<Record<string, number | undefined>> | null | undefined): number => {
  let sum = 0;
  for (const n of Object.values(value ?? {})) if (finite(n)) sum += n;
  return Number(sum.toFixed(10));
};

/** Lo que falta para llegar a `total` (positivo) o lo que sobra (negativo), sin ruido de coma flotante. */
export const constantSumRemainder = (
  value: Readonly<Record<string, number | undefined>> | null | undefined,
  total: number
): number => Number((total - sumOf(value)).toFixed(10));

/** ¿Hay algún número cargado? Un reparto sin ninguno es una pregunta sin responder. */
export const isConstantSumEmpty = (
  value: Readonly<Record<string, number | undefined>> | null | undefined
): boolean => !Object.values(value ?? {}).some(finite);

/**
 * Valida el reparto: `null` si está bien. Sin ningún número cargado es `required` cuando la pregunta
 * es obligatoria y válido cuando no; con números, `under` si la suma no llega a `total` y `over` si
 * lo pasa.
 */
export const validateConstantSum = ({
  value,
  total,
  required = false
}: {
  value: Readonly<Record<string, number | undefined>> | null | undefined;
  total: number;
  required?: boolean | undefined;
}): KapiConstantSumError | null => {
  if (isConstantSumEmpty(value)) return required ? "required" : null;
  const sum = sumOf(value);
  if (sum < total) return "under";
  if (sum > total) return "over";
  return null;
};

/**
 * Lo que vale un texto tipeado en un campo: el número ajustado al escalón y al mínimo; `null` si el
 * campo quedó vacío (la opción pierde su número); `undefined` si todavía no es un número (`-`, `abc`)
 * y el valor se queda como estaba.
 */
export const typedShare = (
  text: string,
  { min = 0, step = 1 }: { min?: number | undefined; step?: number | undefined } = {}
): number | null | undefined => {
  if (text.trim() === "") return null;
  const parsed = parseTypedNumber(text);
  if (parsed === null) return undefined;
  return clampNumber(snapToStep(parsed, { step }), { min });
};
