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
 * Los ítems que el consumidor pasa en `items` los dibuja `MenuEntry`, el renderer compartido de
 * todos los menús, con las clases `kapi-ctxmenu__*`: ese bloque sigue en `PENDING_BLOCKS` y no se
 * declara desde acá, porque lo dibujan archivos de otra carpeta.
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
  segmented: "kapi-acct__seg"
} as const);
