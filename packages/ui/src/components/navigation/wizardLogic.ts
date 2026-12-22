/** Lo mínimo que la lógica necesita de un paso. */
export type WizardStepLike = { validate?: (() => boolean | Promise<boolean>) | undefined };

export type WizardAdvance = "blocked" | "next" | "finish";

/** Mantiene el índice dentro de [0, total-1]. Con 0 pasos devuelve 0. */
export const clampStep = (index: number, total: number): number => {
  if (total <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index) || 0, 0), total - 1);
};

/** Sólo se puede saltar hacia atrás por click (nunca adelante). */
export const canJumpTo = (target: number, current: number): boolean => target < current;

/**
 * Un `validate` que devuelve una promesa. Se mira el `then` y no `instanceof Promise`: un
 * consumidor puede devolver la promesa de otra realm o de una librería, y seguiría siendo
 * esperable.
 */
export const isThenable = (value: unknown): value is Promise<boolean> =>
  typeof (value as { then?: unknown } | null | undefined)?.then === "function";

/**
 * Qué pasa al apretar "Siguiente", una vez que YA se sabe si el paso dio por válido. No llama a
 * `validate`: quien la llama decide si esperó una promesa o no, y así esta función queda pura y
 * sirve igual para el camino sincrónico y para el asíncrono.
 */
export const resolveAdvance = (
  steps: readonly WizardStepLike[],
  current: number,
  valid: boolean
): WizardAdvance => {
  const step = steps[current];
  if (!step || !valid) return "blocked";
  return current >= steps.length - 1 ? "finish" : "next";
};

/**
 * Texto de la cabecera compacta («Paso 2 de 6»): reemplaza `{current}` (contado desde 1) y `{total}` en
 * la plantilla de `labels.stepOf`, así cada idioma ordena las palabras a su manera.
 */
export const wizardStepCount = (template: string, index: number, total: number): string =>
  template.replaceAll("{current}", String(index + 1)).replaceAll("{total}", String(total));

/** Avance de la barra de la cabecera compacta: pasos alcanzados sobre el total, en por ciento (2 decimales). */
export const wizardProgress = (index: number, total: number): number => {
  if (total <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, (index + 1) / total));
  return Math.round(ratio * 10000) / 100;
};

/**
 * Dónde queda el paso actual cuando la lista de pasos cambia entre renders (un paso aparece o
 * desaparece por una respuesta anterior). El paso se sigue por `id`, no por índice: si sigue en la
 * lista, se devuelve su índice nuevo; si desapareció, el del paso anterior más cercano que siga
 * existiendo, y si no queda ninguno, el primero. Un paso sin `id` no tiene identidad: se devuelve
 * `fallback` (el índice de siempre, ya acotado).
 */
export const relocateStep = (
  prevIds: readonly (string | undefined)[],
  prevIndex: number,
  nextIds: readonly (string | undefined)[],
  fallback: number
): number => {
  const currentId = prevIds[prevIndex];
  if (currentId === undefined) return fallback;
  for (let idx = prevIndex; idx >= 0; idx -= 1) {
    const id = prevIds[idx];
    const found = id === undefined ? -1 : nextIds.indexOf(id);
    if (found >= 0) return found;
  }
  return 0;
};
