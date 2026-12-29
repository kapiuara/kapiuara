import type { ReactNode } from "react";
import type { KapiRender } from "../renderSlot";
import type { KapiNavBadgeValue } from "./navBadgeLogic";
import type { KapiTone } from "../tone";
import type { KapiRailPinned } from "../layout/railLogic";

/**
 * Nodo del árbol de navegación: UN solo árbol del que se deriva todo desde el id actual. Profundidad 0 =
 * ítem del rail; 1 = ítem o grupo del panel; 2 = subítem de un grupo. `Id` se infiere de los ids.
 */
export type KapiNavNode<Id extends string = string> = {
  /** Id estable del nodo: es lo que guarda la ruta (o se deriva de ella con `matchNavId`). */
  id: Id;
  /** Texto del nodo (rail, panel y migas). */
  label: string;
  /** Etiqueta corta para la barra inferior de celular (ver `shortLabel` de `KapiRailItem`). */
  shortLabel?: string | undefined;
  /** Otras palabras con las que lo encuentra el buscador del panel (`searchable`): sinónimos, siglas. */
  keywords?: ReadonlyArray<string> | undefined;
  /** Ícono (lucide-react); en el rail es el que se ve. */
  icon?: ReactNode;
  /** Ruta del nodo: enlace nativo, y lo que lee `matchNavId` por defecto. */
  href?: string | undefined;
  /** El `<Link>` de tu router, como en `KapiRail`/`KapiPanelItem`: navega sin recargar. */
  render?: KapiRender | undefined;
  /** Aviso de atención: contador o `"dot"`. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso. @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso. */
  badgeLabel?: string | undefined;
  /** No se puede elegir (en el panel; el rail no tiene ítems apagados). */
  disabled?: boolean | undefined;
  /** Sólo en el rail: fija el ítem arriba (`start`) o abajo (`end`), como `KapiRailItem.pinned`. */
  pinned?: KapiRailPinned | undefined;
  /** Hijos: en el rail, el contenido de su panel; en el panel, los subítems del grupo. */
  children?: ReadonlyArray<KapiNavNode<Id>> | undefined;
};
