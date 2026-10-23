/** Estado de un paso de `KapiuaraSteps`. */
export type KapiuaraStepStatus = "complete" | "current" | "upcoming" | "error";

/** Disposición de `KapiuaraSteps`. */
export type KapiuaraStepsOrientation = "vertical" | "horizontal";

/** Tamaño de `KapiuaraSteps`. */
export type KapiuaraStepsSize = "sm" | "md";

export type ResolvedSteps = {
  /** Estado final de cada paso, en el orden de entrada. */
  statuses: KapiuaraStepStatus[];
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
  steps: readonly { id: Id; status?: KapiuaraStepStatus | undefined }[],
  current: Id | undefined
): ResolvedSteps => {
  const at = current === undefined ? -1 : steps.findIndex((s) => s.id === current);
  const statuses = steps.map((s, i): KapiuaraStepStatus => {
    if (s.status && !(s.status === "current" && at >= 0 && i !== at)) return s.status;
    if (at < 0) return "upcoming";
    return i < at ? "complete" : i === at ? "current" : "upcoming";
  });
  return { statuses, currentIndex: at >= 0 ? at : statuses.indexOf("current") };
};

/** Clases de la lista. Pura y exportada para testear. */
export const stepsClasses = (orientation: KapiuaraStepsOrientation, size: KapiuaraStepsSize): string =>
  `kapiuara-steps kapiuara-steps--${orientation}${size === "sm" ? " kapiuara-steps--sm" : ""}`;
