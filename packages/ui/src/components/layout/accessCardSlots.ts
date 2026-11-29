import { defineSlots } from "../slotsLogic";

/**
 * Partes de `accessCard` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` es la card entera, y sale igual con `href` (un `<a>`) que con `onClick` (un
 * `<div role="button">`): la clase base la arma `accessCardClasses`, que le suma el modificador de
 * tono, y la parte conserva ese valor base.
 *
 * `affordance` es el ícono de destino de la derecha (chevron o flecha ↗, según `external`), con el
 * nombre que ya usa `accessCardAffordance`: es UNA parte porque es el mismo elemento con dos
 * dibujos, y el modificador `--ext` sigue distinguiéndolos.
 */
export const ACCESS_CARD_SLOTS = defineSlots("accessCard", {
  root: "kapi-accesscard",
  icon: "kapi-accesscard__icon",
  text: "kapi-accesscard__txt",
  title: "kapi-accesscard__title",
  description: "kapi-accesscard__desc",
  affordance: "kapi-accesscard__go"
} as const);
