import { useState } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import {
  KapiuaraBadge,
  KapiuaraContextSections,
  KapiuaraContextSlot,
  KapiuaraPanelDivider,
  KapiuaraPanelHint,
  KapiuaraPanelItem,
  KapiuaraPanelList,
  type KapiuaraContextPanelSection
} from "@kapiuara/ui";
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

  const recientes: KapiuaraContextPanelSection = {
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
    <KapiuaraContextSlot title="Personas">
      <input
        type="search"
        className="kapiuara-ctxsearch kapiuara-ctxsearch--input"
        placeholder="Buscar persona…"
        value={q}
        aria-label="Buscar persona"
        onChange={(e) => setQ(e.target.value)}
      />
      <KapiuaraPanelList>
        <KapiuaraPanelItem active>Listado</KapiuaraPanelItem>
        <KapiuaraPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<UserPlus size={14} strokeWidth={2} />}
        >
          Nueva persona
        </KapiuaraPanelItem>
        <KapiuaraPanelItem
          trailing={
            <KapiuaraBadge variant="warning" size="sm">
              4
            </KapiuaraBadge>
          }
        >
          Requiere atención
        </KapiuaraPanelItem>
      </KapiuaraPanelList>
      <KapiuaraPanelDivider />
      <KapiuaraContextSections
        sections={[recientes]}
        onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)}
      />
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
      <KapiuaraPanelHint>
        Elegí una persona reciente o usá “Ver” en la tabla para abrir su detalle.
      </KapiuaraPanelHint>
    </KapiuaraContextSlot>
  );
};

/** Panel contextual del detalle: sigue siendo la navegación de "Personas" (la carrera vive en el cuerpo). */
export const DetailPanel = ({ d, ctx }: { d: PersonaDetalle; ctx: ScreenCtx }) => {
  const recientes: KapiuaraContextPanelSection = {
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
    <KapiuaraContextSlot title="Personas">
      <KapiuaraPanelList>
        <KapiuaraPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<ArrowLeft size={14} strokeWidth={2} />}
        >
          Volver al listado
        </KapiuaraPanelItem>
      </KapiuaraPanelList>
      <KapiuaraPanelDivider />
      <KapiuaraContextSections
        sections={[recientes]}
        activeId={d.persona.id}
        onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)}
      />
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </KapiuaraContextSlot>
  );
};
