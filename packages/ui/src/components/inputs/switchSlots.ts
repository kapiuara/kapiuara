import { defineSlots } from "../slotsLogic";

/**
 * Partes de `switch` (ver `slotCatalog.ts`).
 *
 * Sin `root`: con `label` la raíz es un `<label class="kapi-switchfield">` que envuelve un
 * `<span class="kapi-switch">`, y sin `label` el propio `<label>` es el `.kapi-switch`. Son dos
 * marcados, no uno con una clase de más. `className` sigue llegando a la etiqueta contenedora.
 *
 * `track` es la pista con la perilla (un `::before`), o sea todo lo que se ve del interruptor: el
 * `<input>` está recortado para que lo lea el teclado pero no se dibuje.
 */
export const SWITCH_SLOTS = defineSlots("switch", {
  track: "kapi-switch__track",
  /*
   * `text` sólo aparece CON ayuda: sin ella la etiqueta es un nodo de texto suelto y no hace falta
   * la pila. `label` no es parte porque no tiene estilo propio; declarar una clase sin regla es una
   * promesa que el paquete no cumple.
   */
  text: "kapi-switch__txt",
  help: "kapi-switch__help"
} as const);
