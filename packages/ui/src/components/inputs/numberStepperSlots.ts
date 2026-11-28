import { defineSlots } from "../slotsLogic";

/**
 * Partes de `numberStepper` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase del contenedor la arma `stepperClasses` según el tamaño (el contenedor toma
 * `fieldClassName`; la `className` del consumidor va al `<input>`).
 *
 * `button` es UNA parte y la llevan los dos botones (− y +): comparten clase y estilo, y el CSS los
 * distingue por su posición. Se eligen uno u otro con `:first-child` / `:last-child`.
 */
export const NUMBER_STEPPER_SLOTS = defineSlots("numberStepper", {
  button: "kapi-stepper__btn",
  input: "kapi-stepper__input"
} as const);
