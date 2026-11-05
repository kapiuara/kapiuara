import { useEffect, useRef, type RefObject } from "react";
import { modalStack } from "../components/overlays/modalStack";

/** Por qué se descarta una capa: Escape o un `pointerdown` fuera de sus zonas. */
export type KapiDismissReason = "escape" | "outside";

export type UseDismissOptions = {
  /** Zonas que cuentan como "adentro" (el disparador y la capa portaleada, que no es su hijo en el DOM). */
  zones: readonly RefObject<Element | null>[];
  /** Se llama al descartar; el componente decide qué hacer (cerrar, devolver el foco…). */
  onDismiss: (reason: KapiDismissReason, event: KeyboardEvent | PointerEvent) => void;
  /** Escape descarta la capa (si es la de arriba). @default true */
  escape?: boolean | undefined;
  /** Un `pointerdown` fuera de todas las zonas descarta la capa. @default true */
  outside?: boolean | undefined;
};

type Layer = RefObject<UseDismissOptions>;

/** Capas activas en orden de activación: la última es la de arriba. */
const layers: Layer[] = [];

const holds = (zones: UseDismissOptions["zones"], node: Node): boolean =>
  zones.some((zone) => zone.current?.contains(node));

const onPointerDown = (event: PointerEvent) => {
  const target = event.target;
  if (!(target instanceof Node)) return;
  // Copia: un `onDismiss` puede desmontar capas mientras se recorre.
  for (const layer of [...layers]) {
    const options = layer.current;
    if (options.outside !== false && !holds(options.zones, target)) options.onDismiss("outside", event);
  }
};

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const modal = modalStack.top();
  for (let i = layers.length - 1; i >= 0; i--) {
    const options = layers[i]!.current;
    if (options.escape === false) continue;
    // Con un <dialog> modal abierto encima de esta capa, Escape es del modal (su `cancel` nativo).
    if (modal && !options.zones.some((zone) => zone.current && modal.contains(zone.current))) return;
    // Consumir la tecla: ni otra capa ni el `cancel` de un <dialog> contenedor la vuelven a tomar.
    event.preventDefault();
    options.onDismiss("escape", event);
    return;
  }
};

const register = (layer: Layer): (() => void) => {
  if (layers.length === 0) {
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
  }
  layers.push(layer);
  return () => {
    const index = layers.indexOf(layer);
    if (index !== -1) layers.splice(index, 1);
    if (layers.length === 0) {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    }
  };
};

/**
 * Único motor de "descartar con Escape o con un clic afuera" de las capas no modales (popover,
 * menús, paneles). Mientras `active`, la capa entra en una pila compartida:
 *
 * - **Afuera:** `pointerdown` en captura sobre `document` fuera de todas las `zones`. `pointerdown`
 *   cubre mouse, touch y lápiz sin esperar los eventos de compatibilidad (`mousedown` llega tarde
 *   en touch y no llega si se cancela el gesto); en captura, un `stopPropagation` de otro
 *   componente no lo esconde. Un arrastre que empieza adentro y suelta afuera no cierra.
 * - **Escape:** solo la capa de arriba con `escape` activo lo toma (y hace `preventDefault`); un
 *   Escape ya consumido por un control interno (`defaultPrevented`) no cierra nada. Si hay un
 *   `<dialog>` modal (`modalStack`) encima de la capa, Escape queda para su `cancel` nativo:
 *   los modales de `useNativeDialog` no pasan por este hook.
 *
 * Las opciones se leen al momento del evento: pasar funciones o zonas inline no reengancha nada.
 * Interno: no se exporta del paquete.
 */
export const useDismiss = (active: boolean, options: UseDismissOptions): void => {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    if (!active) return undefined;
    return register(latest);
  }, [active]);
};
