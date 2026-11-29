import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tooltip` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * `root` es el envoltorio del disparador (`<span class="kapi-tip">`), el mismo elemento que recibe
 * `className`/`style`/`id`/`ref`; `bubble` es la burbuja, que va a la top layer
 * (`popover="manual"`) y por eso NO es descendiente del envoltorio en el árbol pintado. Su
 * modificador `--multiline` lo sigue sumando el componente.
 *
 * LO QUE ESTO NO CAMBIA: `KapiTooltip` sigue sin reenviar `data-*` (sus props son `KapiRootProps`,
 * no hay `{...rest}`), así que un componente que lo monta como parte propia sigue sin poder ponerle
 * SU `data-slot`. Lo que cambia es el motivo: antes el elemento no llevaba ninguno, ahora lleva el
 * suyo (`tooltip`) y un elemento lleva uno solo. Las entradas de `NOT_A_SLOT` que dicen eso
 * (`kapi-truncate__tip`, `kapi-barchart__slot`, `kapi-linechart__dotwrap`,
 * `kapi-scatterchart__dotwrap`, `kapi-heatmap__cellwrap`) quedaron reescritas con el motivo nuevo.
 */
export const TOOLTIP_SLOTS = defineSlots("tooltip", {
  root: "kapi-tip",
  bubble: "kapi-tip__bubble"
} as const);
