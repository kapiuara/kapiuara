import type { ReactNode } from "react";
import { KapiToastContainer } from "@kapiuara/ui";
import { getPersona, PERSONAS } from "../mock/personas";
import { getPersonaDetalle } from "../mock/personaDetalle";
import { PersonaDetailView } from "./PersonaDetailView";
import { PersonasListView } from "./PersonasListView";
import { ActaDemo } from "../ActaDemo";
import { ActaPanel } from "./ActaPanel";
import { InscripcionPanel } from "./InscripcionPanel";
import { InscripcionView } from "./InscripcionView";
import { DocentePanel } from "./DocentePanel";
import { DocenteView } from "./DocenteView";
import { PortalPanel } from "./PortalPanel";
import { PortalView } from "./PortalView";
import { DetailPanel, ListPanel } from "./ScreenPanels";
import type { ScreenCtx } from "./screenCtx";
import { renderChat } from "./chat";
import { renderDigesto } from "./digesto";
import { renderTramites } from "./tramites";

export type ScreenRender = { panel: ReactNode; content: ReactNode; overlays: ReactNode };

/** Resuelve la pantalla para una ruta `#/pantallas/<section>[/<id>]`. */
export const renderScreen = (section: string, param: string, ctx: ScreenCtx): ScreenRender => {
  const overlays = <KapiToastContainer />;
  if (section === "portal") {
    return { panel: <PortalPanel ctx={ctx} />, content: <PortalView ctx={ctx} />, overlays };
  }
  if (section === "acta") {
    return { panel: <ActaPanel ctx={ctx} />, content: <ActaDemo />, overlays };
  }
  if (section === "inscripcion") {
    return {
      panel: <InscripcionPanel ctx={ctx} />,
      content: <InscripcionView ctx={ctx} />,
      overlays
    };
  }
  if (section === "docente") {
    return { panel: <DocentePanel ctx={ctx} />, content: <DocenteView ctx={ctx} />, overlays };
  }
  const chat = renderChat(section, ctx);
  if (chat) return { ...chat, overlays };
  const tramites = renderTramites(section, param, ctx);
  if (tramites) return { ...tramites, overlays };
  const digesto = renderDigesto(section, param, ctx);
  if (digesto) return { ...digesto, overlays };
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
