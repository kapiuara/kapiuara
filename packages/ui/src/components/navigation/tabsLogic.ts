import { nextEnabledIndex, type MenuNavKey } from "../overlays/menuKeyboardLogic";

export type TabsKey = "ArrowRight" | "ArrowLeft" | "Home" | "End";

const TAB_KEYS: Record<string, MenuNavKey> = {
  ArrowRight: "next",
  ArrowLeft: "prev",
  Home: "first",
  End: "last"
};

/**
 * Id de la pestaña a enfocar/activar tras una tecla de navegación (patrón WAI-ARIA tabs).
 * Con wrap en los extremos; los ids que `isDisabled` marca se saltean (mismo motor que los menús,
 * `nextEnabledIndex`). Devuelve `undefined` si la tecla no navega o no hay a dónde ir.
 */
export const nextTabId = <Id extends string>(
  ids: readonly Id[],
  current: Id,
  key: string,
  isDisabled?: (id: Id) => boolean
): Id | undefined => {
  const dir = TAB_KEYS[key];
  if (!dir || ids.length === 0) return undefined;
  const enabled = ids.flatMap((id, i) => (isDisabled?.(id) ? [] : [i]));
  return ids[nextEnabledIndex(ids.indexOf(current), dir, enabled)];
};

/** Clases de una pestaña. Pura y exportada para testear. */
export const tabClasses = (on: boolean): string => (on ? "kapi-tab kapi-tab--on" : "kapi-tab");

/** Id del botón de una pestaña, derivado de la base del grupo. Lo usa `aria-labelledby` del panel. */
export const tabId = (base: string, id: string): string => `${base}-tab-${id}`;

/** Id del `tabpanel` de una pestaña, derivado de la base del grupo. Lo usa `aria-controls` del tab. */
export const tabPanelId = (base: string, id: string): string => `${base}-panel-${id}`;
