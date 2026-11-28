import { defineSlots } from "../slotsLogic";

/**
 * Partes de `input` (ver `slotCatalog.ts`): las de la CAJA de adornos (`.kapi-inputbox`), que es el
 * único marcado del campo que tiene elementos propios.
 *
 * Sin `root`: el campo tiene tres formas y en cada una la raíz es otro elemento con otra clase de
 * receta —`<input>` o `<textarea>` con `inputClasses`, o la caja con `inputBoxClasses` cuando hay
 * adornos—, así que no hay una clase raíz que fijar nombre por nombre. `className` sigue llegando
 * ahí igual (a la caja con adornos, al control sin ellos).
 *
 * `startIcon`/`endIcon` y `prefix`/`suffix` comparten la clase interna a propósito (el CSS les da el
 * mismo aspecto) pero son partes SEPARADAS, con un `data-slot` cada una: quien tiñe el ícono de la
 * izquierda casi nunca quiere lo mismo en el de la derecha, y son los mismos nombres de las props
 * que los dibujan. Precedente: `splitModal.header` y `splitModal.asideHeader`.
 */
export const INPUT_SLOTS = defineSlots("input", {
  control: "kapi-inputbox__control",
  startIcon: "kapi-inputbox__icon",
  prefix: "kapi-inputbox__affix",
  suffix: "kapi-inputbox__affix",
  reveal: "kapi-inputbox__reveal",
  clear: "kapi-inputbox__clear",
  kbd: "kapi-inputbox__kbd",
  endIcon: "kapi-inputbox__icon"
} as const);
