import { defineSlots } from "../slotsLogic";

/**
 * Partes de `contextPanel` (ver `slotCatalog.ts` para el contrato).
 *
 * La tabla la comparten `KapiContextPanel` y `KapiContextSections` porque son el mismo panel: el
 * primero es la cáscara (el `<aside>`, la cabecera y el separador de ancho) y el segundo su cuerpo,
 * que también se usa suelto dentro de un `KapiContextSlot`. Un `classNames` por mitad obligaría al
 * consumidor a escribir dos veces lo mismo según dónde montó el cuerpo.
 *
 * `root` es el `<aside>` en los dos estados (desplegado y plegado): la clase base es la misma y la
 * arma `ctxPanelClasses` con sus modificadores de lado y de estado.
 *
 * `head`/`actions` llevan clases de `kapi-ctxpanel__*` que también dibuja `KapiContextSlot` con su
 * propia tabla (`contextSlot-head`, `contextSlot-actions`): misma clase, `data-slot` propio.
 *
 * `list`/`indicator` son la lista de cada sección y su píldora deslizante; las dibuja
 * `CtxSlidingList`, que es interno y recibe las partes ya resueltas. Hay UNA lista por sección, así
 * que el `data-slot` aparece tantas veces como secciones.
 *
 * `item`/`itemMain` son el ítem común, y `recent*` el ítem "reciente" (con `detail` o `initials`):
 * son dos dibujos distintos (bloque `kapi-ctxrec`, avatar y dos líneas), no el mismo con otra
 * clase, así que llevan partes separadas. Precedente: las partes por orientación de `wizard`.
 *
 * Con el panel plegado en modo mini los ítems los dibuja `KapiMiniNavItem`, con sus propias partes.
 */
export const CONTEXT_PANEL_SLOTS = defineSlots("contextPanel", {
  root: "kapi-ctxpanel",
  head: "kapi-ctxpanel__head",
  actions: "kapi-ctxpanel__actions",
  resize: "kapi-ctxpanel__resize",
  list: "kapi-ctxlist",
  indicator: "kapi-ctxlist__indicator",
  item: "kapi-ctxitem",
  itemMain: "kapi-ctxitem__main",
  recent: "kapi-ctxrec",
  recentAvatar: "kapi-ctxrec__av",
  recentText: "kapi-ctxrec__txt",
  recentName: "kapi-ctxrec__name",
  recentDetail: "kapi-ctxrec__sub"
} as const);
