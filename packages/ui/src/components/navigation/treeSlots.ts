import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tree` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es el `<ul role="tree">`, que recibe `className`/`style`/`id`. `item` es el `treeitem` (el `<li>` que
 * lo envuelve no tiene rol ni clase) y `row` es la fila dibujada adentro: separarlos importa porque el alto, el
 * padding y el fondo viven en `row`, mientras que el foco y la selección se leen de `item`.
 *
 * `toggle` es el área clickeable del chevron y `chevron` el ícono: el área es más grande que el ícono a
 * propósito, para que llegue al mínimo táctil, así que son dos cosas distintas de retocar.
 *
 * `search` envuelve al buscador (`searchable`) y `empty` es el aviso de que nada coincide: van fuera del `<ul>`.
 *
 * `branch` es el encabezado de una rama abierta (`opensAsBranch`), con `back` y `title`; también va fuera del `<ul>`.
 *
 * `icon` es lo que devuelve `renderIcon` y `count`, el número del nodo.
 *
 * Las partes de edición (`retry`, `rename`, `actions`) sólo se dibujan cuando su prop está puesta; declararlas
 * igual es lo que deja a un consumidor ajustarlas sin esperar a que aparezcan.
 */
export const TREE_SLOTS = defineSlots("tree", {
  root: "kapi-tree",
  group: "kapi-tree__group",
  item: "kapi-tree__item",
  row: "kapi-tree__row",
  toggle: "kapi-tree__toggle",
  chevron: "kapi-tree__chevron",
  label: "kapi-tree__label",
  icon: "kapi-tree__icon",
  count: "kapi-tree__count",
  spinner: "kapi-tree__spinner",
  retry: "kapi-tree__retry",
  rename: "kapi-tree__rename",
  actions: "kapi-tree__dots",
  search: "kapi-tree__search",
  empty: "kapi-tree__empty",
  branch: "kapi-tree__branch",
  back: "kapi-tree__back",
  title: "kapi-tree__title"
} as const);
