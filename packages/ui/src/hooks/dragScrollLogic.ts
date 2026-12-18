// Lógica PURA del arrastre para scrollear (`useDragScroll`): qué botón dispara, cuándo un movimiento
// ya es arrastre, sobre qué NO se arranca y cuándo se promete el gesto con la manito. Sin DOM propio:
// el hook orquesta eventos y estilos, acá se decide.
import type { ScrollEdges } from "./scrollEdgesLogic";

/**
 * Botón del mouse que dispara el arrastre para scrollear: `"primary"` (el izquierdo), `"secondary"` (el
 * derecho) o `"both"`. Se configura para toda la app en la raíz (`KapiRoot`) y se afina por área.
 */
export type KapiDragScrollTrigger = "primary" | "secondary" | "both";

/**
 * Lo que vale sin configurar nada. Es el gesto de siempre (botón derecho): cambiarlo alteraría en
 * silencio el comportamiento de todos los consumidores.
 */
export const DEFAULT_DRAG_SCROLL_TRIGGER: KapiDragScrollTrigger = "secondary";

/** Distancia (px, euclídea) que hay que recorrer con el primario antes de que sea un arrastre. */
export const PRIMARY_DRAG_THRESHOLD = 5;

/** Botones de `MouseEvent#button`. */
export const BUTTON_PRIMARY = 0;
export const BUTTON_SECONDARY = 2;

export const isDragScrollTrigger = (value: unknown): value is KapiDragScrollTrigger =>
  value === "primary" || value === "secondary" || value === "both";

/** Precedencia de la casa: default < provider (la raíz) < prop del área. Un valor inválido se ignora. */
export const resolveDragScrollTrigger = (prop: unknown, provider: unknown): KapiDragScrollTrigger => {
  if (isDragScrollTrigger(prop)) return prop;
  if (isDragScrollTrigger(provider)) return provider;
  return DEFAULT_DRAG_SCROLL_TRIGGER;
};

/**
 * ¿El área está inerte? Las de adhesión (`optIn`: el marco, `KapiScrollArea`…) no tienen gesto de
 * fábrica: sin que la raíz ni el área lo pidan no hacen NADA, ni siquiera suprimen el menú del click
 * derecho, así que cablearlas no cambia lo que ya andaba. Una raíz con `"secondary"` explícito cuenta
 * como pedirlo.
 */
export const isDragScrollInert = (optIn: boolean | undefined, prop: unknown, provider: unknown): boolean =>
  optIn === true && !isDragScrollTrigger(prop) && !isDragScrollTrigger(provider);

/** ¿Este botón (`MouseEvent#button`) dispara el arrastre con este disparador? */
export const triggerAllowsButton = (trigger: KapiDragScrollTrigger, button: number): boolean =>
  (button === BUTTON_PRIMARY && trigger !== "secondary") ||
  (button === BUTTON_SECONDARY && trigger !== "primary");

/** ¿Este disparador incluye el botón primario? (el único que necesita umbral y la manito). */
export const includesPrimary = (trigger: KapiDragScrollTrigger): boolean => trigger !== "secondary";

/** ¿Un movimiento de (dx, dy) desde el apretado ya supera el umbral del primario? */
export const exceedsPrimaryThreshold = (dx: number, dy: number): boolean =>
  Math.hypot(dx, dy) > PRIMARY_DRAG_THRESHOLD;

/**
 * Elementos con arrastre PROPIO (o que el navegador arrastra solo): el primario no arranca sobre ellos.
 * Un `draggable`, una imagen (el navegador la arrastra), el tirador de resize de una columna, un
 * texto editable y los controles de media/`summary`, que reaccionan al apretar.
 */
export const OWN_DRAG_SELECTOR = [
  '[draggable]:not([draggable="false"])',
  "img",
  ".kapi-colresize",
  '[contenteditable]:not([contenteditable="false"])',
  "summary",
  "audio",
  "video"
].join(", ");

export const isOwnDragTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(OWN_DRAG_SELECTOR) !== null;

/** Datos de un `mousedown` que importan para decidir si arranca un arrastre con el primario. */
export type PrimaryDownInfo = {
  /** `MouseEvent#detail`: 1 = click simple, 2 = doble, 3 = triple. */
  detail: number;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
};

/**
 * Con el primario, un click con modificador (extender la selección, abrir en pestaña) o el segundo y
 * tercer click de un doble/triple (seleccionar palabra o párrafo) son de la selección de texto, no del
 * arrastre: ahí no se arranca.
 */
export const startsPrimaryGesture = (info: PrimaryDownInfo): boolean =>
  info.detail <= 1 && !info.shiftKey && !info.ctrlKey && !info.metaKey && !info.altKey;

/**
 * ¿El punto (relativo al borde interno del elemento) cae fuera del área de contenido, es decir, en
 * la barra de scroll nativa? Apretar ahí es arrastrar la barra, no el contenido.
 */
export const isOutsideClientArea = (
  x: number,
  y: number,
  clientWidth: number,
  clientHeight: number
): boolean => x < 0 || y < 0 || x >= clientWidth || y >= clientHeight;

/** ¿Algún borde de este eje tiene más contenido? Es lo que `useScrollEdges` llama desborde. */
export const hasOverflow = (edges: ScrollEdges): boolean => edges.start || edges.end;

/**
 * ¿Se muestra la manito? Sólo si el disparador incluye el primario (con el secundario el cursor no
 * promete nada que se haga con el botón izquierdo) y hay desborde REAL en un eje que el autor deja
 * scrollear: un área corta no promete un gesto que no hace nada.
 */
export const showsGrabCursor = (
  trigger: KapiDragScrollTrigger,
  overflow: { x: boolean; y: boolean },
  scrollable: { x: boolean; y: boolean }
): boolean => includesPrimary(trigger) && ((overflow.x && scrollable.x) || (overflow.y && scrollable.y));
