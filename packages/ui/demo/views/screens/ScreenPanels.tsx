import { useState } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import {
  KapiBadge,
  KapiContextSections,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelList,
  type KapiContextPanelSection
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

  const recientes: KapiContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: filtradas.map((p) => ({
      id: p.id,
      label: p.nombre,
      detail: p.especialidad === "—" ? p.sede : p.especialidad,
      initials: p.ini
    }))
  };

  return (
    <KapiContextSlot title="Personas">
      <input
        type="search"
        className="kapi-ctxsearch kapi-ctxsearch--input"
        placeholder="Buscar persona…"
        value={q}
        aria-label="Buscar persona"
        onChange={(e) => setQ(e.target.value)}
      />
      <KapiPanelList>
        <KapiPanelItem active>Listado</KapiPanelItem>
        <KapiPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<UserPlus size={14} strokeWidth={2} />}
        >
          Nueva persona
        </KapiPanelItem>
        <KapiPanelItem
          trailing={
            <KapiBadge variant="warning" size="sm">
              4
            </KapiBadge>
          }
        >
          Requiere atención
        </KapiPanelItem>
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiContextSections sections={[recientes]} onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)} />
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
      <KapiPanelHint>Elegí una persona reciente o usá “Ver” en la tabla para abrir su detalle.</KapiPanelHint>
    </KapiContextSlot>
  );
};

/** Panel contextual del detalle: sigue siendo la navegación de "Personas" (la especialidad vive en el cuerpo). */
export const DetailPanel = ({ d, ctx }: { d: PersonaDetalle; ctx: ScreenCtx }) => {
  const recientes: KapiContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: PERSONAS.slice(0, 4).map((p) => ({
      id: p.id,
      label: p.nombre,
      detail: p.especialidad === "—" ? p.sede : p.especialidad,
      initials: p.ini
    }))
  };
  return (
    <KapiContextSlot title="Personas">
      <KapiPanelList>
        <KapiPanelItem
          onClick={() => ctx.go(SCREEN_GROUP, "personas")}
          trailing={<ArrowLeft size={14} strokeWidth={2} />}
        >
          Volver al listado
        </KapiPanelItem>
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiContextSections
        sections={[recientes]}
        activeId={d.persona.id}
        onSelect={(id) => ctx.go(SCREEN_GROUP, "persona", id)}
      />
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
    </KapiContextSlot>
  );
};
