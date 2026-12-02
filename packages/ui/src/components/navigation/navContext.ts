import { createContext, useContext } from "react";
import type { KapiClassNames } from "../slotCatalog";

/**
 * Lo que `KapiNav` les pasa a sus piezas (`KapiNavItem`, `KapiNavLink`). Es OPCIONAL a propósito: las
 * piezas se pueden usar sueltas, dentro de otro contenedor, y sin `KapiNav` arriba toman los defaults
 * (sin clases por parte, sin modo pestañas y sin indicador que avisar).
 */
export type NavContextValue = {
  /** Clases por parte de la raíz (`item`, `link`), para que los hijos las sumen igual que con `items`. */
  classNames: KapiClassNames<"nav"> | undefined;
  /** La raíz es un `tablist`: la lista y los ítems salen del árbol y cada enlace es una pestaña. */
  tablist: boolean;
  /** Re-mide el indicador deslizante cuando un enlace cambia de activo sin que la raíz se re-dibuje. */
  remeasure: () => void;
};

export const NavContext = createContext<NavContextValue | null>(null);

/** El contexto de `KapiNav`, o `null` si la pieza se usa suelta. */
export const useNavContext = (): NavContextValue | null => useContext(NavContext);
