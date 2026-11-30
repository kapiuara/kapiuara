import { defineSlots } from "../slotsLogic";

/**
 * Partes de `input` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null` porque el elemento raíz es uno de DOS según los adornos, y lo decide el componente:
 *   - con adornos (`startIcon`, `endIcon`, `prefix`, `suffix`, `clearable`, `reveal`, `shortcut`) es la
 *     CAJA (`<div class="kapi-inputbox">`, que lleva borde, fondo y anillo de foco, armada por `inputBoxClasses`);
 *   - sin adornos es el propio `<input>`/`<textarea>` (`kapi-input`, armada por `inputClasses`).
 * En los dos casos es el elemento que recibe `className`, y por eso `data-slot="input"` va ahí.
 *
 * `control` es el `<input>` DENTRO de la caja: sólo existe con adornos. Sin ellos el control es la raíz.
 * `icon` es el de inicio y el de final (dos elementos, una misma parte); `affix`, el prefijo y el sufijo.
 * `reveal`, `clear` y `kbd` aparecen según `reveal`, `clearable` con valor y `shortcut` con el campo vacío.
 * El `kbd` NO es `.kapi-kbd` a propósito (ver «Primitivas de texto» en el `CLAUDE.md`).
 */
export const INPUT_SLOTS = defineSlots("input", {
  root: null,
  control: "kapi-inputbox__control",
  icon: "kapi-inputbox__icon",
  affix: "kapi-inputbox__affix",
  reveal: "kapi-inputbox__reveal",
  clear: "kapi-inputbox__clear",
  kbd: "kapi-inputbox__kbd"
} as const);
