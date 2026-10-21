/** Lo mínimo que la lógica necesita de un paso. */
export type WizardStepLike = { validate?: (() => boolean) | undefined };

export type WizardAdvance = "blocked" | "next" | "finish";

/** Mantiene el índice dentro de [0, total-1]. Con 0 pasos devuelve 0. */
export const clampStep = (index: number, total: number): number => {
  if (total <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index) || 0, 0), total - 1);
};

/** Sólo se puede saltar hacia atrás por click (nunca adelante). */
export const canJumpTo = (target: number, current: number): boolean => target < current;

/** Qué pasa al apretar "Siguiente": respeta `validate()` del paso actual. */
export const resolveAdvance = (steps: readonly WizardStepLike[], current: number): WizardAdvance => {
  const step = steps[current];
  if (!step) return "blocked";
  if (step.validate && !step.validate()) return "blocked";
  return current >= steps.length - 1 ? "finish" : "next";
};
