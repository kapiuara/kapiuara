import { defineSlots } from "../slotsLogic";

/** Partes de `avatarGroup` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const AVATAR_GROUP_SLOTS = defineSlots("avatarGroup", {
  root: "kapi-avatargroup",
  item: "kapi-avatargroup__item",
  /*
   * `null` porque la parte NO tiene clase propia: `.kapi-avatargroup__more` no aparece en NINGÚN
   * CSS del paquete —lo encontró la regla 4 de `slotCoverage.test.ts`, que exige que cada clase del
   * catálogo exista—. El "+N" se distingue por el `tone="neutral"` del avatar, no por esa clase.
   * Declarar la parte igual sirve: queda direccionable por `data-slot` y por `classNames`.
   */
  more: null
} as const);
