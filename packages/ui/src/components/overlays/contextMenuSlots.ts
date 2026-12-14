import { defineSlots } from "../slotsLogic";

/**
 * Partes de `contextMenu` (ver `slotCatalog.ts` para el contrato).
 *
 * POR QUÉ UNA SOLA TABLA PARA TRES MENÚS. El marcado de los ítems lo dibuja UN renderer
 * compartido (`MenuList` / `MenuEntry`, internos), y lo usan `KapiContextMenu`, `KapiMenuButton` y
 * `KapiAccountMenu`. Acá no aplica el precedente de "tabla propia por componente" de
 * `offcanvas`/`splitModal`: allá cada componente dibujaba su propia cabecera y sólo copiaba la
 * clase, así que `data-slot` podía nombrar a cada dueño sin mentir. Acá el elemento lo dibuja el
 * mismo código para los tres, y partirlo en tres tablas le daría TRES nombres al mismo marcado:
 * quien quiera pintar los ítems de sus menús tendría que escribir tres selectores. El nombre que
 * queda es el del marcado, que es el del bloque CSS (`kapi-ctxmenu`, el menú contextual) —
 * `KapiMenuButton` se lo pone a su propio menú a mano, así que no es un nombre ajeno.
 *
 * Lo que eso cuesta, escrito: `classNames` entra sólo por `KapiContextMenu`, que es el que le pasa
 * el suyo al renderer. En un `KapiMenuButton` o en los `items` propios de un `KapiAccountMenu` las
 * partes se alcanzan por `[data-slot="contextMenu-item"]` y por la clase, que son las otras dos
 * caras del contrato, pero no por `classNames`.
 *
 * Sin `root`: la clase del menú (`kapi-ctxmenu`, sin `__elemento`) la escribe cada dueño y se la
 * pasa al renderer por `className`, que es donde sigue llegando. Igual que `.kapi-splitmodal`, la
 * clase del bloque no necesita entrada.
 *
 * `label: null` porque NINGÚN CSS del paquete estiliza `kapi-ctxmenu__label` (el texto hereda del
 * ítem): la clase se sigue emitiendo por si alguna app la apunta desde afuera, y la parte queda
 * direccionable igual. Mismo caso que `menuButton.chevron`.
 *
 * `iconGap` es el lugar vacío del ícono en un ítem sin `icon` cuando otro ítem del mismo menú lo
 * trae: así los textos quedan alineados en una columna.
 *
 * `kapi-ctxmenu__subwrap` no es parte: es el envoltorio `role="none"` que agrupa al ítem con su
 * submenú, no lo estiliza ningún CSS y el submenú lo posiciona `usePlacement`.
 */
export const CONTEXT_MENU_SLOTS = defineSlots("contextMenu", {
  backdrop: "kapi-ctxmenu__backdrop",
  item: "kapi-ctxmenu__item",
  header: "kapi-ctxmenu__header",
  separator: "kapi-ctxmenu__sep",
  check: "kapi-ctxmenu__check",
  iconGap: "kapi-ctxmenu__icongap",
  text: "kapi-ctxmenu__text",
  label: null,
  description: "kapi-ctxmenu__desc",
  shortcut: "kapi-ctxmenu__kbd",
  chevron: "kapi-ctxmenu__chev"
} as const);
