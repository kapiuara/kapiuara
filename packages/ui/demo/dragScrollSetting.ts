import { useSyncExternalStore } from "react";
import type { KapiDragScrollTrigger } from "../src/hooks/dragScrollLogic";

/**
 * Disparador del arrastre para scrollear que el demo le pasa a su `KapiShell`. `undefined` es lo que
 * recibe un consumidor que no configura nada (el secundario de siempre): no se pasa `"secondary"`
 * explícito porque eso también activaría el gesto en el contenido del marco y taparía el doble click
 * derecho del menú del catálogo.
 */
let current: KapiDragScrollTrigger | undefined;
const listeners = new Set<() => void>();

export const setDemoDragScrollTrigger = (next: KapiDragScrollTrigger | undefined) => {
  current = next;
  listeners.forEach((listener) => listener());
};

export const useDemoDragScrollTrigger = (): KapiDragScrollTrigger | undefined =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => undefined
  );
