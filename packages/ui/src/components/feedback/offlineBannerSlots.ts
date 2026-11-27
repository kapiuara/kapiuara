import { defineSlots } from "../slotsLogic";

/**
 * Partes de `offlineBanner` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la base y el modificador de fase (`--offline`/`--restored`) los arma
 * `offlineBannerClasses` (`offlineBannerLogic.ts`); el componente se la pasa a `slot()` como clase extra.
 */
export const OFFLINE_BANNER_SLOTS = defineSlots("offlineBanner", {
  root: null,
  icon: "kapi-offline-banner__icon",
  text: "kapi-offline-banner__text"
} as const);
