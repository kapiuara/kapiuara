/**
 * Índice del radio a marcar/enfocar tras una tecla (patrón WAI-ARIA radio group, con vuelta).
 * Derecha/Abajo avanzan, Izquierda/Arriba retroceden, Home/End van a los extremos.
 * `current` puede ser -1 (ninguno marcado). Devuelve `undefined` si la tecla no navega.
 */
export const nextRadioIndex = (count: number, current: number, key: string): number | undefined => {
  if (count === 0) return undefined;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowLeft":
    case "ArrowUp":
      return (current <= 0 ? count : current) - 1;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return undefined;
  }
};
