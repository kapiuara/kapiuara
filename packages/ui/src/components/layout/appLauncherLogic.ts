// Lógica pura de KapiAppLauncher: recorrido de la grilla con teclado y nombre accesible de cada tile.
import { enabledIndexes, nextEnabledIndex } from "../overlays/menuKeyboardLogic";

/** Posición del panel: debajo del botón, alineado a su borde final (el lanzador suele ir a la derecha). */
export const APP_LAUNCHER_PLACEMENT = { side: "bottom", align: "end", offset: 6, margin: 8 } as const;

/**
 * Adónde va el foco en la grilla de apps con una tecla (ya lógica: en RTL las flechas horizontales
 * llegan invertidas por `logicalKeyOf`). `null` si la tecla no navega o no hay destino.
 *
 * - Izquierda/Derecha: anterior/siguiente elegible, con vuelta (el motor compartido de listas,
 *   `nextEnabledIndex`, así se recorre igual que un menú).
 * - Arriba/Abajo: la misma columna una fila arriba o abajo; si ese tile está apagado salta otra fila.
 *   No da la vuelta: en la primera o la última fila se queda, como en una grilla de verdad.
 * - Home/End: primero y último elegibles.
 */
export const launcherKeyTarget = (
  key: string,
  current: number,
  count: number,
  columns: number,
  isDisabled: (index: number) => boolean
): number | null => {
  const enabled = enabledIndexes(count, isDisabled);
  if (enabled.length === 0) return null;
  const dir =
    key === "ArrowRight"
      ? "next"
      : key === "ArrowLeft"
        ? "prev"
        : key === "Home"
          ? "first"
          : key === "End"
            ? "last"
            : null;
  if (dir) return nextEnabledIndex(current, dir, enabled);
  if (key !== "ArrowDown" && key !== "ArrowUp") return null;
  const step = (key === "ArrowDown" ? 1 : -1) * Math.max(1, Math.floor(columns));
  for (let i = current + step; i >= 0 && i < count; i += step) if (!isDisabled(i)) return i;
  return null;
};

/**
 * Si un Tab sale de la grilla: hacia adelante desde el último tile elegible, hacia atrás (`shift`)
 * desde el primero. Entre tiles el Tab nativo recorre la grilla y no cierra nada.
 */
export const launcherTabLeaves = (
  shift: boolean,
  current: number,
  count: number,
  isDisabled: (index: number) => boolean
): boolean => {
  const enabled = enabledIndexes(count, isDisabled);
  if (enabled.length === 0) return true;
  return current === (shift ? enabled[0] : enabled[enabled.length - 1]);
};

/** Textos del nombre accesible de un tile: la plantilla (`{name}`) y los estados que se le suman. */
export type LauncherTileStateLabels = { tile: string; current: string; unavailable: string };

/**
 * Nombre accesible de un tile: la plantilla `tile` con el nombre de la app en `{name}` («Correo», o
 * «Ingresar a Correo» con `"Ingresar a {name}"») y, entre paréntesis, si es la actual o si no está
 * disponible («Correo (actual, no disponible)»). El nombre visible queda siempre adentro (WCAG
 * 2.5.3): una plantilla sin `{name}` se toma como prefijo y el nombre va después.
 *
 * La app actual NO lleva la plantilla: no es una acción (ya se está ahí), y «Ingresar a Portal
 * (actual)» lo anunciaría como una. Lleva su nombre y el estado: «Portal (actual)». Una app no
 * disponible sí la lleva («Ingresar a Correo (no disponible)»): se puede elegir igual, y empezar
 * por el verbo no rompe 2.5.3 porque el nombre visible sigue entero adentro.
 */
export const launcherTileLabel = (
  label: string,
  state: { current?: boolean | undefined; unavailable?: boolean | undefined },
  labels: LauncherTileStateLabels
): string => {
  const base = state.current
    ? label
    : labels.tile.includes("{name}")
      ? labels.tile.replace("{name}", label)
      : `${labels.tile} ${label}`.trim();
  const notes = [state.current && labels.current, state.unavailable && labels.unavailable].filter(
    (n): n is string => typeof n === "string" && n !== ""
  );
  return notes.length === 0 ? base : `${base} (${notes.join(", ")})`;
};
