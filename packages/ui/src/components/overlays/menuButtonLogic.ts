import type { KapiMenuItem } from "./KapiContextMenu";
import { nextEnabledIndex, type MenuNavKey } from "./menuKeyboardLogic";
import { findTypeaheadMatch } from "./menuKeyboardLogic";

export type { MenuNavKey } from "./menuKeyboardLogic";

/** True for non-interactive entries (separators and section headers). */
export const isStaticMenuItem = (item: KapiMenuItem): boolean => item.sep === true || "header" in item;

/** True for entries keyboard navigation skips: separators, headers and disabled items. */
const isSkippedMenuItem = (item: KapiMenuItem): boolean =>
  isStaticMenuItem(item) || ("label" in item && item.disabled === true);

/** Indexes of the actionable (not separator / header / disabled) items, in visual order. */
export const actionableIndexes = (items: readonly KapiMenuItem[]): number[] =>
  items.flatMap((it, i) => (isSkippedMenuItem(it) ? [] : [i]));

/**
 * Next focused index skipping separators, headers and disabled items, with wrap. `current` of -1 means nothing focused yet.
 * Returns -1 when there is no actionable item.
 */
export const nextMenuIndex = (current: number, dir: MenuNavKey, items: readonly KapiMenuItem[]): number =>
  nextEnabledIndex(current, dir, actionableIndexes(items));

/** Un ítem accionable (ni separador ni encabezado). */
export type MenuActionItem = Extract<KapiMenuItem, { label: unknown }>;

/** True para los ítems accionables (los que tienen `label`). */
export const isActionMenuItem = (item: KapiMenuItem): item is MenuActionItem =>
  !isStaticMenuItem(item) && "label" in item;

/**
 * Texto de un ítem para el typeahead: el `label` si es texto, si no `textValue` (o vacío).
 * Separadores y encabezados no tienen texto.
 */
export const menuItemText = (item: KapiMenuItem): string => {
  if (!isActionMenuItem(item)) return "";
  if (typeof item.label === "string") return item.label;
  return item.textValue ?? "";
};

/**
 * Columna de íconos de un menú: si algún ítem accionable trae `icon`, los que no lo traen guardan su
 * lugar (`reserve`) para que los textos queden alineados; `missing` nombra a esos (por su texto o su
 * `id`) para el aviso de desarrollo. Sin ningún ícono no se reserva nada.
 */
export const menuIconColumn = (items: readonly KapiMenuItem[]): { reserve: boolean; missing: string[] } => {
  const actions = items.filter(isActionMenuItem);
  const hasIcon = (item: MenuActionItem) =>
    item.icon !== undefined && item.icon !== null && item.icon !== false;
  if (!actions.some(hasIcon)) return { reserve: false, missing: [] };
  return {
    reserve: true,
    missing: actions.filter((item) => !hasIcon(item)).map((item) => menuItemText(item) || (item.id ?? "?"))
  };
};

/**
 * Typeahead del menú: el siguiente ítem accionable (después de `fromIndex`, con vuelta) cuyo texto
 * empieza con `query`, sin mayúsculas ni acentos. Igual que el árbol: varias letras distintas pueden
 * quedarse en el actual y repetir la misma letra ("bb") recorre los que empiezan con ella. `-1` sin
 * coincidencia.
 */
export const matchMenuTypeahead = (
  items: readonly KapiMenuItem[],
  fromIndex: number,
  query: string
): number => {
  const enabled = actionableIndexes(items);
  // Desde ningún ítem o desde uno no accionable, busca desde arriba.
  return findTypeaheadMatch(
    items.length,
    (i) => menuItemText(items[i]!),
    enabled.includes(fromIndex) ? fromIndex : -1,
    query,
    { isDisabled: (i) => !enabled.includes(i), cycleRepeated: true }
  );
};

/** Rol ARIA del ítem: `menuitemradio` con `type: "radio"`, `menuitemcheckbox` con `checked` o `type: "checkbox"`. */
export const menuItemRole = (item: MenuActionItem): "menuitem" | "menuitemcheckbox" | "menuitemradio" => {
  if (item.type === "radio") return "menuitemradio";
  if (item.type === "checkbox" || item.checked !== undefined) return "menuitemcheckbox";
  return "menuitem";
};

/**
 * Teclas de submenú: ArrowRight abre el submenú del ítem enfocado; ArrowLeft y Escape, dentro de un
 * submenú, lo cierran y vuelven al ítem padre. `null` cuando la tecla no es de submenú (el Escape del
 * menú raíz lo maneja `menuKeyIntent`).
 */
export const submenuKeyAction = (
  key: string,
  ctx: { hasSubmenu: boolean; nested: boolean }
): "open" | "back" | null => {
  if (key === "ArrowRight" && ctx.hasSubmenu) return "open";
  if ((key === "ArrowLeft" || key === "Escape") && ctx.nested) return "back";
  return null;
};

/** Alto de un ítem accionable: padding `--kapi-space-4` × 2 + línea de `--kapi-fs-base` (overlays/kapi.css). */
export const MENU_ITEM_HEIGHT = 40;
/** Alto de un separador: 1px + margen `--kapi-space-2` × 2. */
export const MENU_SEP_HEIGHT = 9;
/** Alto de un encabezado: padding `--kapi-space-4` + `--kapi-space-2` + línea de `--kapi-fs-2xs` (~14px). */
export const MENU_HEADER_HEIGHT = 26;
/** Padding `--kapi-space-3` × 2 + borde de 1px × 2 del contenedor del menú. */
export const MENU_PADDING = 14;

/**
 * Alto estimado de un menú según el tipo de cada ítem (separadores y encabezados no miden como una
 * fila). Sólo es el valor provisorio de `usePlacement` hasta que hay medida real.
 */
export const estimateMenuHeight = (items: readonly KapiMenuItem[]): number =>
  items.reduce(
    (total, it) =>
      total + (it.sep === true ? MENU_SEP_HEIGHT : "header" in it ? MENU_HEADER_HEIGHT : MENU_ITEM_HEIGHT),
    MENU_PADDING
  );

/** Engine options the component uses: auto edge align, flip, and the horizontal clamp (`shift`). */
export const ACTION_MENU_PLACEMENT = { align: "auto", flip: "auto", shift: true } as const;
