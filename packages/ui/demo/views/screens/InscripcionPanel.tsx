import {
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { CARRERAS } from "../mock/inscripcion";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import "./screens.css";

/** Panel contextual de la inscripción: las carreras abiertas y a dónde volver. */
export const InscripcionPanel = ({ ctx }: { ctx: ScreenCtx }) => (
  <KapiContextSlot title="Inscripciones">
    <KapiPanelLabel>Carreras abiertas</KapiPanelLabel>
    <KapiPanelList>
      {CARRERAS.map((c) => (
        <KapiPanelItem key={c.id}>{c.nombre}</KapiPanelItem>
      ))}
    </KapiPanelList>
    <KapiPanelDivider />
    <KapiPanelLabel>Otros trámites</KapiPanelLabel>
    <KapiPanelList>
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "tramites")}>Listado de trámites</KapiPanelItem>
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "personas")}>Personas</KapiPanelItem>
    </KapiPanelList>
    <KapiPanelHint>El formulario guarda borrador: podés dejarlo a medias y volver.</KapiPanelHint>
    <div className="scr-ctx__toggle">{ctx.railToggle}</div>
  </KapiContextSlot>
);
