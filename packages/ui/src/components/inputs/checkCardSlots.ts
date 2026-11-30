import { defineSlots } from "../slotsLogic";

/**
 * Partes de `checkCard` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la clase base (`kapi-checkcard`) y sus modificadores (`--radio`, `--on`) los arma
 * `checkCardClasses`, función pura y exportada que el componente llama en cada render.
 */
export const CHECK_CARD_SLOTS = defineSlots("checkCard", {
  root: null,
  title: "kapi-checkcard__t",
  description: "kapi-checkcard__s"
} as const);
