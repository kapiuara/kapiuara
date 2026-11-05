import { nextEnabledIndex, type MenuNavKey } from "../overlays/menuKeyboardLogic";

const RADIO_KEYS: Record<string, MenuNavKey> = {
  ArrowRight: "next",
  ArrowDown: "next",
  ArrowLeft: "prev",
  ArrowUp: "prev",
  Home: "first",
  End: "last"
};

/**
 * Índice del radio a marcar/enfocar tras una tecla (patrón WAI-ARIA radio group, con vuelta).
 * Derecha/Abajo avanzan, Izquierda/Arriba retroceden, Home/End van a los extremos; los índices que
 * `isDisabled` marca se saltean (mismo motor que los menús, `nextEnabledIndex`).
 * `current` puede ser -1 (ninguno marcado). Devuelve `undefined` si la tecla no navega o no hay a dónde ir.
 */
export const nextRadioIndex = (
  count: number,
  current: number,
  key: string,
  isDisabled?: (index: number) => boolean
): number | undefined => {
  const dir = RADIO_KEYS[key];
  if (!dir || count === 0) return undefined;
  const enabled = Array.from({ length: count }, (_, i) => i).filter((i) => !isDisabled?.(i));
  const next = nextEnabledIndex(current, dir, enabled);
  return next < 0 ? undefined : next;
};
