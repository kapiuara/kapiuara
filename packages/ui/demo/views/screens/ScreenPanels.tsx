import { useState } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import {
  CapyBadge,
  CapyContextSections,
  CapyContextSlot,
  CapyPanelDivider,
  CapyPanelHint,
  CapyPanelItem,
  CapyPanelList,
  type CapyContextPanelSection
} from "@capy/ui";
import { PERSONAS } from "./../mock/personas";
import type { PersonaDetalle } from "../mock/types";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import "./screens.css";

/** Panel contextual del listado: buscador + navegación + personas recientes. */
export const ListPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const [q, setQ] = useState("");

  const base = PERSONAS.slice(0, 5);
  const filtradas = q.trim()
    ? base.filter((p) => p.nombre.toLowerCase().includes(q.trim().toLowerCase()))
    : base.slice(0, 4);

  const recientes: CapyContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: filtradas.map((p) => ({
      id: p.id,
      label: p.nombre,
      detail: p.carrera === "—" ? p.sede : p.carrera,
      initials: p.ini
    }))
  };

  return (
    <CapyContextSlot title="Personas">
      <input
        type="search"
        className="capy-ctxsearch capy-ctxsearch--input"
        placeholder="Buscar persona…"
        value={q}
        aria-label="Buscar persona"
        onChange={(e) => setQ(e.target.value)}
      />
      <CapyPanelList>
        <CapyPanelItem active>Listado</CapyPanelItem>
        <CapyPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<UserPlus size={14} strokeWidth={2} />}
        >
          Nueva persona
        </CapyPanelItem>
        <CapyPanelItem
          trailing={
            <CapyBadge variant="warning" size="sm">
              4
            </CapyBadge>
          }
        >
          Requiere atención
        </CapyPanelItem>
      </CapyPanelList>
      <CapyPanelDivider />
      <CapyContextSections sections={[recientes]} onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)} />
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
      <CapyPanelHint>Elegí una persona reciente o usá “Ver” en la tabla para abrir su detalle.</CapyPanelHint>
    </CapyContextSlot>
  );
};

/** Panel contextual del detalle: sigue siendo la navegación de "Personas" (la carrera vive en el cuerpo). */
export const DetailPanel = ({ d, ctx }: { d: PersonaDetalle; ctx: ScreenCtx }) => {
  const recientes: CapyContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: PERSONAS.slice(0, 4).map((p) => ({
      id: p.id,
      label: p.nombre,
      detail: p.carrera === "—" ? p.sede : p.carrera,
      initials: p.ini
    }))
  };
  return (
    <CapyContextSlot title="Personas">
      <CapyPanelList>
        <CapyPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<ArrowLeft size={14} strokeWidth={2} />}
        >
          Volver al listado
        </CapyPanelItem>
      </CapyPanelList>
      <CapyPanelDivider />
      <CapyContextSections
        sections={[recientes]}
        activeId={d.persona.id}
        onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)}
      />
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </CapyContextSlot>
  );
};
