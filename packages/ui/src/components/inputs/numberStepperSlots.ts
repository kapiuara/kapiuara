import { defineSlots } from "../slotsLogic";

/**
 * Partes de `numberStepper` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: es el contenedor del control (botones + input), cuya clase y tamaño arma `stepperClasses`,
 * función pura y exportada. OJO: la `className` de `KapiNumberStepper` NO va a la raíz sino al `<input>`;
 * la clase del contenedor es `fieldClassName`. `classNames.root` sí apunta al contenedor, y `classNames.input`
 * al `<input>`.
 *
 * `decrease` e `increase` son los dos botones (− y +): comparten la clase `kapi-stepper__btn`, y cada uno
 * es su propia parte para poder retocarlos por separado.
 */
export const NUMBER_STEPPER_SLOTS = defineSlots("numberStepper", {
  root: null,
  decrease: "kapi-stepper__btn",
  input: "kapi-stepper__input",
  increase: "kapi-stepper__btn"
} as const);
