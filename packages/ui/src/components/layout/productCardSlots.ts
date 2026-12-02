import { defineSlots } from "../slotsLogic";

/**
 * Partes de `productCard` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` es la card entera: un `KapiCard` (`flush`) que además lleva `kapi-productcard`; su
 * `data-slot` es `productCard`, no el de la card. `name` es la acción principal estirada
 * (`KapiCardAction`) o, sin destino, un `<span>` con el nombre. `media` es el área del logo o el
 * ícono, decorativa: el nombre ya está en texto. `symbol` es la imagen de `symbol` dentro del
 * recuadro del ícono.
 */
export const PRODUCT_CARD_SLOTS = defineSlots("productCard", {
  root: "kapi-productcard",
  media: "kapi-productcard__media",
  logo: "kapi-productcard__logo",
  symbol: "kapi-productcard__symbol",
  badges: "kapi-productcard__badges",
  body: "kapi-productcard__body",
  name: "kapi-productcard__name",
  meta: "kapi-productcard__meta",
  status: "kapi-productcard__status",
  description: "kapi-productcard__desc",
  actions: "kapi-productcard__actions"
} as const);
