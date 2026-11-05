import { createContext } from "react";
import type { KapiRailVariant } from "./railLogic";

/**
 * Variante del `KapiRail` que contiene a un hijo del `footer` (`KapiRailAccount` la lee para esconder
 * el texto en `compact`). Fuera de un rail vale `labeled`. Interno: no se exporta del paquete.
 */
export const RailVariantContext = createContext<KapiRailVariant>("labeled");
