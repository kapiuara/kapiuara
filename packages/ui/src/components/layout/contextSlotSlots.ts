import { defineSlots } from "../slotsLogic";

/**
 * Partes de `contextSlot` (ver `slotCatalog.ts` para el contrato).
 *
 * `inner` existe aparte de `root` porque es el que se apaga al plegar (`inert` + `visibility`): el
 * ancho y la transición viven en `root`, el contenido en `inner`.
 *
 * `bar` es la fila que reabre el panel en celular: también HERMANA de la raíz (va fuera del drawer
 * para no tocar su animación), con el título del panel y la sección actual.
 *
 * `backdrop` es HERMANO de la raíz, no descendiente (sólo se ve en celular, donde el panel es un
 * drawer), así que un selector bajado de `root` no lo alcanza y por eso es una parte propia.
 *
 * `body`/`footer` sólo existen con la prop `footer`: el panel pasa a ser cabecera fija, cuerpo que
 * scrollea (con el fade de `.kapi-fade-y` en el borde que tiene más) y pie fijo.
 *
 * `tools` sólo existe con la prop `tools`: la fila fija entre la cabecera y el cuerpo. También parte el
 * panel, con o sin pie.
 *
 * `panel`/`head`/`actions` son el panel que el slot dibuja adentro y su cabecera. Llevan clases del
 * bloque `kapi-ctxpanel`, que también dibuja `KapiContextPanel` con su propia tabla
 * (`contextPanel-head`, `contextPanel-actions`): misma clase, `data-slot` propio, porque el
 * elemento lo dibuja este componente y no el otro. Es el precedente de `offcanvas-head` y
 * `splitModal-head` con las clases de `kapi-modal__*`.
 */
export const CONTEXT_SLOT_SLOTS = defineSlots("contextSlot", {
  root: "kapi-ctxslot",
  resize: "kapi-ctxslot__resize",
  inner: "kapi-ctxslot__inner",
  reopen: "kapi-ctxslot__reopen",
  bar: "kapi-ctxslot__bar",
  backdrop: "kapi-ctxslot__backdrop",
  panel: "kapi-ctxpanel",
  head: "kapi-ctxpanel__head",
  actions: "kapi-ctxpanel__actions",
  tools: "kapi-ctxpanel__tools",
  body: "kapi-ctxpanel__body",
  footer: "kapi-ctxpanel__footer"
} as const);
