import { defineSlots } from "../slotsLogic";

/**
 * Partes de `commentComposer` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para
 * que su CSS lo siga.
 *
 * **El componente se llama `commentComposer` y no `composer`, aunque su bloque CSS sea
 * `kapi-composer`:** `composer` ya es el nombre de `KapiComposer` (el de la familia de chat, bloque
 * `kapi-chatcomposer`), y un nombre de componente en `data-slot` no puede significar dos cosas.
 * `commentComposer` es además la clave que el componente ya usa en el registro de textos.
 *
 * `input: null` porque `.kapi-composer__input` NO la estiliza ningún CSS del paquete —el textarea
 * hereda de `.kapi-textarea`, que es lo que lo dibuja—, así que la regla 4 del gate la rechaza como
 * clase de una parte. La parte igual sirve: el textarea queda direccionable por `data-slot` y por
 * `classNames`. La clase se sigue emitiendo por si alguna app la apunta desde afuera (está en
 * `NOT_A_SLOT` con el motivo). El caso de `menuButton.chevron` y `messageBubble.time`.
 */
export const COMMENT_COMPOSER_SLOTS = defineSlots("commentComposer", {
  root: "kapi-composer",
  input: null,
  foot: "kapi-composer__foot",
  hint: "kapi-composer__hint"
} as const);
