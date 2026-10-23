import { defaultStorage, migrateLegacy, storageKey } from "../../hooks/storageLogic";
import { placePopover } from "../overlays/popoverLogic";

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

const TOUR_KEY_NAME = "tour-seen";
/** Clave de "tour visto" de un namespace (default `kapiuara` → `kapiuara:tour-seen`). Pasala a `markSeen`. */
export const tourStorageKey = (namespace?: string): string => storageKey(namespace, TOUR_KEY_NAME);
export const TOUR_STORAGE_KEY = tourStorageKey();
/** Clave vieja sin namespace: se migra en la primera lectura de una clave `*:tour-seen`. */
export const LEGACY_TOUR_STORAGE_KEY = "v2_tour_seen";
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

/** Opciones del motor para el popover del tour (las usa `popoverPosition` y el componente). */
export const TOUR_PLACEMENT = {
  side: "bottom",
  align: "start",
  offset: TOUR_GAP,
  margin: TOUR_GAP,
  flip: "if-overflow",
  mainMin: TOUR_GAP,
  // Esquina del popover cuando el paso no tiene elemento.
  fallback: { x: 24, y: 24 }
} as const;

/**
 * Posición del popover: debajo del elemento; arriba si no entra (aunque arriba haya menos lugar, con
 * piso `TOUR_GAP`); horizontal clampeado al viewport. Wrapper de `placePopover`.
 */
export const popoverPosition = (
  rect: Rect | null,
  viewport: { width: number; height: number },
  size: { width: number; height: number } = { width: TOUR_POP_WIDTH, height: TOUR_POP_HEIGHT }
): { top: number; left: number; width: number } => {
  const p = placePopover(rect, size, viewport, { ...TOUR_PLACEMENT, width: { max: size.width } });
  return { top: p.top, left: p.left, width: p.width ?? 0 };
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
  // Sólo las claves con namespace heredan la legacy; una clave suelta propia es otra cosa.
  if (key.endsWith(`:${TOUR_KEY_NAME}`)) migrateLegacy(defaultStorage(), LEGACY_TOUR_STORAGE_KEY, key);
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return true; // sin storage: no autoiniciar
  }
};
