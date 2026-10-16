export type TourStep = {
  /** Selector CSS del elemento a destacar. */
  element: string;
  title: string;
  description: string;
};

export type Rect = {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};
export type Box = { top: number; left: number; width: number; height: number };

export const TOUR_STORAGE_KEY = "v2_tour_seen";
export const TOUR_PAD = 6;
export const TOUR_POP_WIDTH = 300;
export const TOUR_POP_HEIGHT = 180;
export const TOUR_GAP = 12;

/** Deja sólo los pasos cuyo selector existe (`exists` se inyecta para testear sin DOM). */
export const filterAvailableSteps = (
  steps: readonly TourStep[],
  exists: (selector: string) => boolean
): TourStep[] =>
  steps.filter((s) => {
    try {
      return exists(s.element);
    } catch {
      return false; // selector inválido
    }
  });

/** Caja del spotlight: el rect del elemento con padding. */
export const highlightBox = (rect: Rect, pad = TOUR_PAD): Box => ({
  top: rect.top - pad,
  left: rect.left - pad,
  width: rect.width + pad * 2,
  height: rect.height + pad * 2
});

/** Posición del popover: debajo del elemento; arriba si no entra; horizontal clampeado al viewport. */
export const popoverPosition = (
  rect: Rect | null,
  viewport: { width: number; height: number },
  size: { width: number; height: number } = { width: TOUR_POP_WIDTH, height: TOUR_POP_HEIGHT }
): { top: number; left: number; width: number } => {
  const width = Math.max(0, Math.min(size.width, viewport.width - TOUR_GAP * 2));
  if (!rect)
    return { top: 24, left: Math.max(TOUR_GAP, Math.min(24, viewport.width - width - TOUR_GAP)), width };
  let top = rect.bottom + TOUR_GAP;
  if (top + size.height > viewport.height) top = Math.max(TOUR_GAP, rect.top - size.height - TOUR_GAP);
  const left = Math.max(TOUR_GAP, Math.min(rect.left, viewport.width - width - TOUR_GAP));
  return { top, left, width };
};

/** Marca el tour como visto (no-op si el storage no está disponible). */
export const markTourSeen = (key: string = TOUR_STORAGE_KEY): void => {
  try {
    localStorage.setItem(key, "1");
  } catch {
    /* noop */
  }
};

export const hasSeenTour = (key: string = TOUR_STORAGE_KEY): boolean => {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return true; // sin storage: no autoiniciar
  }
};
