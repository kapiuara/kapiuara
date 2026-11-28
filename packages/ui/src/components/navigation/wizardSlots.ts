import { defineSlots } from "../slotsLogic";

/**
 * Partes de `wizard` (ver `slotCatalog.ts`).
 *
 * El asistente se dibuja de dos formas y las partes de cada una son distintas, no las mismas con otro
 * estilo: en horizontal la barra es `steps` con un `step` por paso; en vertical es `rail` con un
 * `verticalStep`. Compartir nombre haría que retocar una tocara la otra.
 *
 * `dot` lleva clase de otro bloque (`kapi-step__dot`) porque el CSS la nombra así desde antes. Lo que
 * importa es qué componente la dibuja, y es éste.
 */
export const WIZARD_SLOTS = defineSlots("wizard", {
  root: "kapi-wz",
  nav: "kapi-wz__nav",
  pane: "kapi-wz__pane",
  main: "kapi-wz__main",
  steps: "kapi-wz__steps",
  step: "kapi-wz__step",
  number: "kapi-wz__num",
  stepTitle: "kapi-wz__st",
  stepSubtitle: "kapi-wz__ss",
  rail: "kapi-wz__rail",
  verticalStep: "kapi-wz__vstep",
  verticalLabel: "kapi-wz__vlabel",
  dot: "kapi-step__dot"
} as const);
