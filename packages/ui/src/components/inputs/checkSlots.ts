import { defineSlots } from "../slotsLogic";

/**
 * Partes de `check` (ver `slotCatalog.ts` para el contrato).
 *
 * Sin `root`: la raíz es el `<label>` con la clase de receta que arma `checkClasses`, compartida por
 * la casilla y el radio, así que no hay una clase raíz propia que fijar nombre por nombre.
 * `className` sigue llegando ahí igual.
 *
 * La etiqueta no es una parte: no tiene estilo propio (hereda el peso y el tono de la raíz) y queda
 * como nodo de texto directo dentro de la pila, que al ser `flex` igual lo trata como un ítem. Una
 * clase declarada sin regla en ningún CSS es una promesa que el paquete no cumple.
 *
 * Las dos partes existen SÓLO en la forma con `help`. Sin descripción la etiqueta es texto directo
 * dentro del `<label>` y no hay nada que envolver; agregar la pila igual sumaría dos elementos que
 * no hacen nada a cada casilla del formulario.
 */
export const CHECK_SLOTS = defineSlots("check", {
  text: "kapi-check__txt",
  help: "kapi-check__help"
} as const);
