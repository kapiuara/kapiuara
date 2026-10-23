export type TabsKey = "ArrowRight" | "ArrowLeft" | "Home" | "End";

/**
 * Id de la pestaña a enfocar/activar tras una tecla de navegación (patrón WAI-ARIA tabs).
 * Con wrap en los extremos. Devuelve `undefined` si la tecla no navega o no hay pestañas.
 */
export const nextTabId = <Id extends string>(
  ids: readonly Id[],
  current: Id,
  key: string
): Id | undefined => {
  if (ids.length === 0) return undefined;
  const i = ids.indexOf(current);
  switch (key) {
    case "ArrowRight":
      return ids[(i + 1) % ids.length];
    case "ArrowLeft":
      return ids[(i <= 0 ? ids.length : i) - 1];
    case "Home":
      return ids[0];
    case "End":
      return ids[ids.length - 1];
    default:
      return undefined;
  }
};

/** Clases de una pestaña. Pura y exportada para testear. */
export const tabClasses = (on: boolean): string => (on ? "kapiuara-tab kapiuara-tab--on" : "kapiuara-tab");

/** Id del botón de una pestaña, derivado de la base del grupo. Lo usa `aria-labelledby` del panel. */
export const tabId = (base: string, id: string): string => `${base}-tab-${id}`;

/** Id del `tabpanel` de una pestaña, derivado de la base del grupo. Lo usa `aria-controls` del tab. */
export const tabPanelId = (base: string, id: string): string => `${base}-panel-${id}`;
