import { defineSlots } from "../slotsLogic";

/**
 * Partes de `toast` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `KapiToastContainer` dibuja DOS bloques, `kapi-toasts` (la pila) y `kapi-toast` (cada aviso): son
 * partes de UN componente, no dos. La raíz es la pila, que es lo que recibe `className`/`style`/`id`;
 * cada aviso es `item`. El tono (`success`, `danger`…) viaja en el modificador del ícono y no es parte.
 * `urgent` es el grupo `aria-live="assertive"` donde se apilan los `danger`.
 */
export const TOAST_SLOTS = defineSlots("toast", {
  root: "kapi-toasts",
  urgent: "kapi-toasts__urgent",
  item: "kapi-toast",
  icon: "kapi-toast__icon",
  message: "kapi-toast__msg",
  description: "kapi-toast__desc",
  action: "kapi-toast__action",
  close: "kapi-toast__x"
} as const);
