/** Lógica pura del header colapsable (el IntersectionObserver en sí no es testeable). */

export type ScrollCollapseOptions = {
  /** Contenedor con scroll; `null`/omitido = viewport. */
  root?: Element | null | undefined;
  /** rootMargin del observer (ej. "0px 0px 0px 0px"). */
  rootMargin?: string | undefined;
};

export const DEFAULT_ROOT_MARGIN = "0px";

/** El header está colapsado cuando el centinela ya no es visible. */
export const collapsedFromIntersection = (isIntersecting: boolean): boolean => !isIntersecting;

/** Normaliza un rootMargin: vacío o solo espacios → valor por defecto. */
export const normalizeRootMargin = (rootMargin?: string): string => {
  const trimmed = rootMargin?.trim();
  return trimmed ? trimmed : DEFAULT_ROOT_MARGIN;
};

/** `true` si un contenedor con ese `overflow-y` calculado no puede ser el que scrollea. */
export const isNonScrollingRoot = (overflowY: string): boolean => overflowY === "visible";
