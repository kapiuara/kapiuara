import type { ReactNode } from "react";
import { KapiToastContainer } from "@kapiuara/ui";
import { getPersona, PERSONAS } from "../mock/personas";
import { getPersonaDetalle } from "../mock/personaDetalle";
import { PersonaDetailView } from "./PersonaDetailView";
import { PersonasListView } from "./PersonasListView";
import { PlanillaDemo } from "../PlanillaDemo";
import { PlanillaPanel } from "./PlanillaPanel";
import { InscripcionPanel } from "./InscripcionPanel";
import { InscripcionView } from "./InscripcionView";
import { ResponsablePanel } from "./ResponsablePanel";
import { ResponsableView } from "./ResponsableView";
import { PortalPanel } from "./PortalPanel";
import { PortalView } from "./PortalView";
import { DetailPanel, ListPanel } from "./ScreenPanels";
import type { ScreenCtx } from "./screenCtx";
import { renderChat } from "./chat";
import { renderCompendio } from "./compendio";
import { renderTramites } from "./tramites";

export type ScreenRender = { panel: ReactNode; content: ReactNode; overlays: ReactNode };

/** Resuelve la pantalla para una ruta `#/pantallas/<section>[/<id>]`. */
export const renderScreen = (section: string, param: string, ctx: ScreenCtx): ScreenRender => {
  const overlays = <KapiToastContainer />;
  if (section === "portal") {
    return { panel: <PortalPanel ctx={ctx} />, content: <PortalView ctx={ctx} />, overlays };
  }
  if (section === "planilla") {
    return { panel: <PlanillaPanel ctx={ctx} />, content: <PlanillaDemo />, overlays };
  }
  if (section === "inscripcion") {
    return {
      panel: <InscripcionPanel ctx={ctx} />,
      content: <InscripcionView ctx={ctx} />,
      overlays
    };
  }
  if (section === "responsable") {
    return { panel: <ResponsablePanel ctx={ctx} />, content: <ResponsableView ctx={ctx} />, overlays };
  }
  const chat = renderChat(section, ctx);
  if (chat) return { ...chat, overlays };
  const tramites = renderTramites(section, param, ctx);
  if (tramites) return { ...tramites, overlays };
  const compendio = renderCompendio(section, param, ctx);
  if (compendio) return { ...compendio, overlays };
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
