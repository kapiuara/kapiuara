import { defineSlots } from "../slotsLogic";

/** Parts of `rangebar` (see `slotCatalog.ts` for the contract). */
export const RANGEBAR_SLOTS = defineSlots("rangebar", {
  root: "kapi-rangebar",
  segment: "kapi-rangebar__segment"
} as const);

/** Parts of `rangelegend`. */
export const RANGELEGEND_SLOTS = defineSlots("rangelegend", {
  root: "kapi-rangelegend",
  item: "kapi-rangelegend__item",
  swatch: "kapi-rangelegend__swatch"
} as const);

/** Parts of `rangeaxis`. */
export const RANGEAXIS_SLOTS = defineSlots("rangeaxis", {
  root: "kapi-rangeaxis",
  tick: "kapi-rangeaxis__tick"
} as const);
