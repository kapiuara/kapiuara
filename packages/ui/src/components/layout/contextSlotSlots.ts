import { defineSlots } from "../slotsLogic";

/**
 * Partes de `contextSlot` (ver `slotCatalog.ts` para el contrato).
 *
 * `inner` existe aparte de `root` porque es el que se apaga al plegar (`inert` + `visibility`): el
 * ancho y la transición viven en `root`, el contenido en `inner`.
 *
 * `backdrop` es HERMANO de la raíz, no descendiente (sólo se ve en celular, donde el panel es un
 * drawer), así que un selector bajado de `root` no lo alcanza y por eso es una parte propia.
 *
 * La cabecera del panel (`.kapi-ctxpanel__head` y `.kapi-ctxpanel__actions`) NO se declara acá: ese
 * bloque lo comparte con `KapiContextPanel` y sigue en `PENDING_BLOCKS`. Declararlo desde este lado
 * obligaría a convertir también ese componente, que vive en otra carpeta.
 */
export const CONTEXT_SLOT_SLOTS = defineSlots("contextSlot", {
  root: "kapi-ctxslot",
  resize: "kapi-ctxslot__resize",
  inner: "kapi-ctxslot__inner",
  reopen: "kapi-ctxslot__reopen",
  backdrop: "kapi-ctxslot__backdrop"
} as const);
