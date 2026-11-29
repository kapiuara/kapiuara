import { defineSlots } from "../slotsLogic";

/**
 * Partes de `inputGroup` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que
 * su CSS lo siga.
 *
 * El bloque tiene UN solo elemento con clase propia: el segmento estático
 * (`KapiInputGroup.Addon`). Los otros segmentos son `KapiInput`, `KapiSelect` y `KapiButton`, que
 * ya tienen sus propias partes.
 *
 * SIN `root`, por la misma razón que `steps`, `filterPill` y `tableFilter`: la clase de la caja la
 * arma una receta (`inputGroupClasses`, con el tamaño y el estado de validación) y el consumidor ya
 * la alcanza con `className` y con `.kapi-inputgroup`, que es una clase plana y estable.
 *
 * CÓMO LLEGA `classNames` AL ADDON, que es el único enhebrado del bloque: el addon lo monta el
 * consumidor como hijo del grupo, así que no hay prop por donde pasárselo. Viaja por el contexto
 * que el grupo ya tenía para el tamaño (`useKapiInputGroup`), como la clase de la parte y no como
 * el objeto entero: una app escribe `classNames` en línea y memoizar contra su identidad
 * re-renderizaría todos los controles del grupo en cada render del padre.
 */
export const INPUT_GROUP_SLOTS = defineSlots("inputGroup", {
  addon: "kapi-inputgroup__addon"
} as const);
