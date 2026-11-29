import { defineSlots } from "../slotsLogic";

/**
 * Partes de `accountMenu` (ver `slotCatalog.ts` para el contrato).
 *
 * `backdrop` se llama así por la clase que ya tenía, pero no es una cortina: no tiene color, está
 * para atrapar el clic de afuera (ver el comentario de `KapiAccountMenu.tsx`). Es hermano del menú,
 * no descendiente, así que es una parte propia.
 *
 * `row`/`rowLabel`/`segmented` son la fila de opciones exclusivas (hoy, el tema): el `role="group"`,
 * su etiqueta y el grupo de botones. Los botones de adentro no son una parte: su única clase es el
 * `on` del elegido, un estado, y se alcanzan desde `segmented`.
 *
 * `itemHeader` es el encabezado de sección de los `items` propios, y es el único elemento del
 * bloque `kapi-ctxmenu` que dibuja ESTE componente: lleva la misma clase que `contextMenu.header`
 * bajo su propio `data-slot`, como `offcanvas-head` con las clases de `kapi-modal__*`.
 *
 * Los ítems en sí los dibuja `MenuEntry`, el renderer compartido de todos los menús, y salen con
 * las partes de `contextMenu` (`data-slot="contextMenu-item"`…): el `data-slot` nombra a quien
 * dibujó el elemento, y acá no es este componente. El porqué largo está en `contextMenuSlots.ts`.
 */
export const ACCOUNT_MENU_SLOTS = defineSlots("accountMenu", {
  root: "kapi-acct",
  backdrop: "kapi-acct__backdrop",
  head: "kapi-acct__head",
  avatar: "kapi-acct__av",
  who: "kapi-acct__who",
  name: "kapi-acct__name",
  email: "kapi-acct__mail",
  body: "kapi-acct__body",
  item: "kapi-acct__item",
  label: "kapi-acct__label",
  badge: "kapi-acct__badge",
  separator: "kapi-acct__sep",
  row: "kapi-acct__row",
  rowLabel: "kapi-acct__rowlabel",
  segmented: "kapi-acct__seg",
  itemHeader: "kapi-ctxmenu__header"
} as const);
