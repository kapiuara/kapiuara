import type { ReactNode } from "react";
import type { ScreenCtx } from "../screenCtx";
import { TramitesPanel } from "./parts";
import { TRAMITES_SECTIONS } from "./routes";
import { TramiteDetailRoute } from "./TramiteDetailView";
import { TramitesHomeView } from "./TramitesHomeView";
import { TramitesListView } from "./TramitesListView";

/** Pantallas de la app de Trámites, o `null` si la sección no es suya. */
export const renderTramites = (
  section: string,
  param: string,
  ctx: ScreenCtx
): { panel: ReactNode; content: ReactNode } | null => {
  switch (section) {
    case TRAMITES_SECTIONS.inicio:
      return { panel: <TramitesPanel ctx={ctx} active="inicio" />, content: <TramitesHomeView ctx={ctx} /> };
    case TRAMITES_SECTIONS.listado:
      return {
        panel: <TramitesPanel ctx={ctx} active="listado" />,
        content: <TramitesListView ctx={ctx} param={param} />
      };
    case TRAMITES_SECTIONS.detalle:
      return {
        panel: <TramitesPanel ctx={ctx} active="detalle" {...(param ? { currentId: param } : {})} />,
        content: <TramiteDetailRoute id={param} ctx={ctx} />
      };
    default:
      return null;
  }
};
