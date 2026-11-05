import { useEffect, useRef, type RefObject } from "react";

/**
 * Llama a `onOutside` con cada `mousedown` del documento que cae fuera de todas las `zones` (el
 * control y su menú portaleado, que no es su hijo en el DOM). Solo escucha mientras `active`.
 * Las zonas y el callback se leen al momento del evento: pasar funciones inline no reengancha nada.
 *
 * Interno: no se exporta del paquete.
 */
export const useOutsidePress = (
  active: boolean,
  zones: readonly RefObject<Element | null>[],
  onOutside: (event: MouseEvent) => void
): void => {
  const latest = useRef({ zones, onOutside });
  useEffect(() => {
    latest.current = { zones, onOutside };
  });
  useEffect(() => {
    if (!active) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && latest.current.zones.some((zone) => zone.current?.contains(target))) return;
      latest.current.onOutside(event);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [active]);
};
