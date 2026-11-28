import { defineSlots } from "../slotsLogic";

/**
 * Partes de `button` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase raíz la arma `buttonClasses` según color, forma y tamaño, y con `render` el
 * botón dibuja OTRO elemento (un `<Link>`, un `<a>`), así que no hay un elemento raíz fijo que
 * fijar nombre por nombre. `className` sigue llegando ahí igual.
 *
 * Las dos partes existen sólo con `loading`: el contenido conserva su caja (opacidad 0) para que el
 * botón no cambie de ancho y el spinner flota encima.
 */
export const BUTTON_SLOTS = defineSlots("button", {
  spinner: "kapi-btn__spinner",
  content: "kapi-btn__content"
} as const);
