import { enabledIndexes, navKeyOf, nextEnabledIndex } from "../overlays/menuKeyboardLogic";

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
  const dir = navKeyOf(key, "both");
  if (!dir || count === 0) return undefined;
  const next = nextEnabledIndex(current, dir, enabledIndexes(count, isDisabled));
  return next < 0 ? undefined : next;
};
