import { defineSlots } from "../slotsLogic";

/**
 * Partes de `stat` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS
 * lo siga.
 *
 * `root: null`: la clase base (`kapi-card kapi-statcard`) y sus modificadores (tono o familia,
 * `--icon`) los arma `statClasses`; el componente se la pasa a `slot()` como clase extra. El caso de
 * `progress`.
 *
 * `label: null` porque el rótulo lleva `.kapi-ct`, una primitiva de tipografía COMPARTIDA (también la
 * dibujan `KapiContextPanel` y `KapiPanelParts`): declararla como la clase de esta parte haría creer
 * que `.kapi-ct` es contrato de `stat`, y la regla de no escribir a mano la clase de una parte
 * declarada alcanzaría a los otros dos. La parte igual sirve: el rótulo queda direccionable por
 * `data-slot` y por `classNames`.
 *
 * `body` existe sólo con `icon`: sin ícono el contenido es hijo directo de la raíz (no hay columna
 * que separar del mosaico).
 */
export const STAT_SLOTS = defineSlots("stat", {
  root: null,
  label: null,
  body: "kapi-statcard__body",
  value: "kapi-statcard__v",
  note: "kapi-statcard__n"
} as const);
