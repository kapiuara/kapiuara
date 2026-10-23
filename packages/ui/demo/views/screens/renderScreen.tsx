import type { ReactNode } from "react";
import { CapyToastContainer } from "@capy/ui";
import { getPersona, PERSONAS } from "../mock/personas";
import { getPersonaDetalle } from "../mock/personaDetalle";
import { PersonaDetailView } from "./PersonaDetailView";
import { PersonasListView } from "./PersonasListView";
import { PortalPanel } from "./PortalPanel";
import { PortalView } from "./PortalView";
import { DetailPanel, ListPanel } from "./ScreenPanels";
import type { ScreenCtx } from "./shared";
import { renderTramites } from "./tramites";

export { SCREEN_GROUP } from "./shared";
export type { ScreenCtx } from "./shared";

export type ScreenRender = { panel: ReactNode; content: ReactNode; overlays: ReactNode };

/** Resuelve la pantalla para una ruta `#/pantallas/<section>[/<id>]`. */
export const renderScreen = (section: string, param: string, ctx: ScreenCtx): ScreenRender => {
  const overlays = <CapyToastContainer />;
  if (section === "portal") {
    return { panel: <PortalPanel ctx={ctx} />, content: <PortalView ctx={ctx} />, overlays };
  }
  const tramites = renderTramites(section, param, ctx);
  if (tramites) return { ...tramites, overlays };
  if (section === "persona") {
    const persona = getPersona(param) ?? PERSONAS[0];
    if (persona) {
      const d = getPersonaDetalle(persona);
      return {
        panel: <DetailPanel d={d} ctx={ctx} />,
        content: <PersonaDetailView d={d} ctx={ctx} />,
        overlays
      };
    }
  }
  return { panel: <ListPanel ctx={ctx} />, content: <PersonasListView ctx={ctx} />, overlays };
};
