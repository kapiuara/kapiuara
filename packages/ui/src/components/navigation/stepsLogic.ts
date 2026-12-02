import type { KapiSize } from "../scaleLogic";
/** Estado de un paso de `KapiSteps`. */
export type KapiStepStatus = "complete" | "current" | "upcoming" | "error";

/** Disposición de `KapiSteps`. */
export type KapiStepsOrientation = "vertical" | "horizontal";

/** Tamaño de `KapiSteps`: un paso de la escala compartida. */
export type KapiStepsSize = KapiSize;

export type ResolvedSteps = {
  /** Estado final de cada paso, en el orden de entrada. */
  statuses: KapiStepStatus[];
  /** Índice que lleva `aria-current="step"` (-1 si ninguno). */
  currentIndex: number;
};

/**
 * Estados de los pasos. Con `current` (id existente): antes = completo, ese = en curso, después =
 * pendiente. El `status` explícito de un paso gana, salvo `"current"` en otro paso que no es `current`:
 * hay un solo paso en curso (el que lleva `aria-current`), así que ese se resuelve por posición. Sin
 * `current` (o con uno que no existe) sólo cuentan los explícitos y el resto queda pendiente; el paso
 * actual es el primero en curso.
 */
export const resolveSteps = <Id extends string>(
  steps: readonly { id: Id; status?: KapiStepStatus | undefined }[],
  current: Id | undefined
): ResolvedSteps => {
  const at = current === undefined ? -1 : steps.findIndex((s) => s.id === current);
  const statuses = steps.map((s, i): KapiStepStatus => {
    if (s.status && !(s.status === "current" && at >= 0 && i !== at)) return s.status;
    if (at < 0) return "upcoming";
    return i < at ? "complete" : i === at ? "current" : "upcoming";
  });
  return { statuses, currentIndex: at >= 0 ? at : statuses.indexOf("current") };
};

/** Clases de la lista. Pura y exportada para testear. */
export const stepsClasses = (orientation: KapiStepsOrientation, size: KapiStepsSize): string =>
  `kapi-steps kapi-steps--${orientation} kapi-steps--${size}`;
