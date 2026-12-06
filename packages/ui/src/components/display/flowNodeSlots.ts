import { defineSlots } from "../slotsLogic";

/**
 * Partes de `flowNode` (ver `slotCatalog.ts` para el contrato). Vive junto al componente.
 *
 * `head` es la fila de arriba (ícono, título y lo que va al final), `aside` lo del final de esa fila
 * (un badge, una cantidad) y `subtitle` la línea de abajo, en gris.
 */
export const FLOW_NODE_SLOTS = defineSlots("flowNode", {
  root: "kapi-flownode",
  head: "kapi-flownode__head",
  icon: "kapi-flownode__icon",
  title: "kapi-flownode__title",
  aside: "kapi-flownode__aside",
  subtitle: "kapi-flownode__sub"
} as const);
