import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject
} from "react";
import { modalStack } from "../components/overlays/modalStack";
import { docOf, eventWithin } from "./ownerDocument";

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

/**
 * Capas activas por documento, en orden de activación: la última es la de arriba. Cada documento (el
 * principal, el de cada iframe) tiene su propia pila y sus propios listeners.
 */
const stacks = new Map<Document, Layer[]>();

const holds = (zones: UseDismissOptions["zones"], event: Event): boolean =>
  zones.some((zone) => eventWithin(event, zone.current));

/** `inner` se abrió desde adentro de `outer`: alguna de sus zonas (el disparador) está contenida en ella. */
const opensFrom = (inner: Layer, outer: Layer): boolean =>
  inner.current.zones.some(({ current: child }) =>
    outer.current.zones.some(({ current: parent }) => child && parent !== child && parent?.contains(child))
  );

/**
 * El evento cayó en la capa o en otra abierta desde adentro de ella. El menú de un select dentro de un
 * popover se portalea: en el DOM queda afuera, pero tocarlo no es salir del popover.
 */
const holdsNested = (layers: readonly Layer[], index: number, event: Event): boolean =>
  holds(layers[index]!.current.zones, event) ||
  layers.some((inner, i) => i > index && opensFrom(inner, layers[index]!) && holdsNested(layers, i, event));

const onPointerDown = (event: PointerEvent) => {
  const layers = stacks.get(event.currentTarget as Document);
  if (!layers) return;
  // Copia: un `onDismiss` puede desmontar capas mientras se recorre.
  // Primero se decide y después se descarta: al cerrarse una capa, sus zonas dejan de estar en el DOM.
  const leaving = [...layers].filter(
    (layer, i, all) => layer.current.outside !== false && !holdsNested(all, i, event)
  );
  for (const layer of leaving) layer.current.onDismiss("outside", event);
};

/**
 * Capa que toma un Escape en `doc`: la de arriba con `escape` activo, o ninguna si hay un `<dialog>`
 * modal (`modalStack`) encima de ella (Escape es del modal, por su `cancel` nativo).
 */
const escapeLayer = (doc: Document): Layer | null => {
  const layers = stacks.get(doc) ?? [];
  const modal = modalStack.topOf(doc);
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i]!;
    const options = layer.current;
    if (options.escape === false) continue;
    if (modal && !options.zones.some((zone) => zone.current && modal.contains(zone.current))) return null;
    return layer;
  }
  return null;
};

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const layer = escapeLayer(event.currentTarget as Document);
  if (!layer) return;
  // Consumir la tecla: ni otra capa ni el `cancel` de un <dialog> contenedor la vuelven a tomar.
  event.preventDefault();
  layer.current.onDismiss("escape", event);
};

/** Documento de la capa: el de su primera zona montada (el global si ninguna lo está todavía). */
const layerDocument = (layer: Layer): Document | null =>
  docOf(layer.current.zones.find((zone) => zone.current)?.current);

const register = (layer: Layer): (() => void) => {
  const doc = layerDocument(layer);
  if (!doc) return () => {};
  let layers = stacks.get(doc);
  if (!layers) {
    layers = [];
    stacks.set(doc, layers);
    doc.addEventListener("pointerdown", onPointerDown, true);
    doc.addEventListener("keydown", onKeyDown);
  }
  layers.push(layer);
  return () => {
    const index = layers.indexOf(layer);
    if (index !== -1) layers.splice(index, 1);
    if (layers.length === 0 && stacks.get(doc) === layers) {
      stacks.delete(doc);
      doc.removeEventListener("pointerdown", onPointerDown, true);
      doc.removeEventListener("keydown", onKeyDown);
    }
  };
};

/**
 * Único motor de "descartar con Escape o con un clic afuera" de las capas no modales (popover,
 * menús, paneles). Mientras `active`, la capa entra en una pila compartida:
 *
 * - **Afuera:** `pointerdown` en captura sobre el documento de la capa fuera de todas las `zones`
 *   (por `composedPath()`: en un shadow root el `target` llega retargeteado al host). `pointerdown`
 *   cubre mouse, touch y lápiz sin esperar los eventos de compatibilidad (`mousedown` llega tarde
 *   en touch y no llega si se cancela el gesto); en captura, un `stopPropagation` de otro
 *   componente no lo esconde. Un arrastre que empieza adentro y suelta afuera no cierra. Lo que se
 *   abrió desde adentro de la capa (el menú de un select) cuenta como adentro, aunque se portalee.
 * - **Escape:** solo la capa de arriba con `escape` activo lo toma (y hace `preventDefault`); un
 *   Escape ya consumido por un control interno (`defaultPrevented`) no cierra nada. Si hay un
 *   `<dialog>` modal (`modalStack`) encima de la capa, Escape queda para su `cancel` nativo:
 *   los modales de `useNativeDialog` no pasan por este hook.
 * - **Escape con el foco en la capa:** el handler que devuelve el hook va en el `onKeyDown` del
 *   elemento de la capa (o de un ancestro React que la envuelva, como el wrapper de un disparador
 *   con su menú portaleado). Si la capa es la que toma el Escape, lo consume ahí mismo
 *   (`preventDefault` + `stopPropagation`): no llega a los `onKeyDown` React de la app que envuelven
 *   la capa (un panel que cierra con Escape no se cierra junto con el menú) ni al `document`. Corre
 *   después de los handlers internos de la capa (un submenú que vuelve atrás ya lo consumió). Con
 *   el foco afuera de la capa queda el manejo en el `document` de arriba.
 *
 * Cada documento (el principal o el de un iframe) lleva su pila y sus listeners: la capa entra en la
 * del documento de su primera zona montada.
 * Las opciones se leen al momento del evento: pasar funciones o zonas inline no reengancha nada.
 * Interno: no se exporta del paquete.
 */
export const useDismiss = (
  active: boolean,
  options: UseDismissOptions
): ((event: ReactKeyboardEvent) => void) => {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    if (!active) return undefined;
    return register(latest);
  }, [active]);
  return useCallback((event: ReactKeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (escapeLayer(event.currentTarget.ownerDocument) !== latest) return;
    event.preventDefault();
    event.stopPropagation();
    latest.current.onDismiss("escape", event.nativeEvent);
  }, []);
};
