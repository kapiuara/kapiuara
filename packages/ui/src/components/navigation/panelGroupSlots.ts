import { defineSlots } from "../slotsLogic";

/**
 * Partes de `panelGroup` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` lleva la clase base que arma `panelGroupClasses` con sus modificadores (`--open`,
 * `--disabled`): la base es fija, así que se declara.
 *
 * `head` es la cabecera clickeable y `label` el texto con su ícono: el contador (`count`) y el
 * chevron son hermanos del texto, no hijos, así que apuntar al grupo entero no los alcanza.
 *
 * `body` es la región de los subítems (la que pliega) y `list`/`indicator` la lista de adentro,
 * que dibuja `CtxSlidingList` (interno) con las partes que le pasa este componente.
 *
 * `item`/`itemMain` son el subítem: comparten las clases `kapi-ctxitem*` con `panelItem` y
 * `contextPanel`, cada uno con su propio `data-slot`. En modo mini la cabecera del grupo la dibuja
 * `KapiMiniNavItem`, con sus propias partes.
 *
 * `kapi-panelgroup__clip` NO es parte: existe sólo para que la fila del grid pueda llegar a 0fr
 * (`min-height: 0; overflow: hidden`), igual que `kapi-collapse__clip`, y retocarlo rompe la
 * animación.
 */
export const PANEL_GROUP_SLOTS = defineSlots("panelGroup", {
  root: "kapi-panelgroup",
  head: "kapi-panelgroup__head",
  label: "kapi-panelgroup__label",
  count: "kapi-panelgroup__count",
  chevron: "kapi-panelgroup__chevron",
  body: "kapi-panelgroup__body",
  list: "kapi-ctxlist",
  indicator: "kapi-ctxlist__indicator",
  item: "kapi-ctxitem",
  itemMain: "kapi-ctxitem__main"
} as const);
