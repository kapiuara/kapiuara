import { useState } from "react";
import { Check, ChevronDown, ClipboardList, FileText, GraduationCap, Plus } from "lucide-react";
import { KapiuaraTooltip } from "@kapiuara/ui";
import type { PersonaDetalle } from "../mock/types";
import { Pill } from "./shared";
import "./screens.css";

type Props = {
  d: PersonaDetalle;
  collapsed: boolean;
  onToggle: () => void;
  onInscribirMateria: () => void;
  onInscribirMesa: () => void;
};

/** Contexto de la carrera dentro del cuerpo del detalle: fijo en todas las tabs y plegable. */
export const CarreraPanel = ({ d, collapsed, onToggle, onInscribirMateria, onInscribirMesa }: Props) => {
  const [selOpen, setSelOpen] = useState(false);
  const carrera = d.carreras.find((c) => c.activa) ?? d.carreras[0];
  const nombre = carrera?.nombre ?? "Sin carrera asignada";

  // El wrapper recorta y toma el ancho animado de la columna del grid (ver screens.css),
  // así el panel no "salta" al plegar/desplegar ni se re-acomoda mientras cambia el ancho.
  if (collapsed) {
    return (
      <div className="scr-carrera-wrap">
        <aside className="kapiuara-card scr-carrera-strip" aria-label="Contexto de la carrera (plegado)">
          <KapiuaraTooltip label="Desplegar contexto de la carrera">
            <button
              type="button"
              className="kapiuara-cpanel__fold"
              onClick={onToggle}
              aria-label="Desplegar contexto de la carrera"
            >
              »
            </button>
          </KapiuaraTooltip>
          <KapiuaraTooltip label={nombre}>
            <span className="scr-carrera__icon">
              <GraduationCap size={18} strokeWidth={1.7} />
            </span>
          </KapiuaraTooltip>
          <KapiuaraTooltip label={`Avance ${d.avance}%`}>
            <div className="scr-carrera-strip__av">{d.avance}%</div>
          </KapiuaraTooltip>
          <div className="scr-carrera-strip__spacer" />
          <KapiuaraTooltip label="Inscribir a materia">
            <button
              type="button"
              className="kapiuara-fab"
              aria-label="Inscribir (acción rápida)"
              onClick={onInscribirMateria}
            >
              <Plus size={17} strokeWidth={2.4} />
            </button>
          </KapiuaraTooltip>
          <span className="kapiuara-dot kapiuara-dot--success" title="Plan vigente" />
          <span className="kapiuara-dot kapiuara-dot--warning" title="Próximo vencimiento" />
        </aside>
      </div>
    );
  }

  return (
    <div className="scr-carrera-wrap">
      <aside className="kapiuara-card scr-carrera" aria-label="Contexto de la carrera">
        <div className="scr-carrera__head">
          <div className="scr-carrera__title">
            <div className="scr-carrera__name">
              <span className="scr-carrera__icon">
                <GraduationCap size={17} strokeWidth={1.7} />
              </span>
              <b>{nombre}</b>
            </div>
            <button type="button" className="kapiuara-cpanel__fold" onClick={onToggle} aria-label="Plegar">
              «
            </button>
          </div>
          <div className="scr-carrera__row">
            <Pill tone="success">● {carrera?.estado ?? "Activo"}</Pill>
            <button
              type="button"
              className="kapiuara-changer"
              onClick={() => setSelOpen((o) => !o)}
              aria-expanded={selOpen}
            >
              Cambiar <span className="scr-carrera__total">{d.carreras.length}</span>
              <ChevronDown size={12} strokeWidth={2.4} />
            </button>
          </div>
          <div className="scr-carrera__meta">
            {d.plan} · {d.persona.sede} · Legajo {d.legajo}
          </div>

          {selOpen && (
            <div className="kapiuara-pop" role="listbox" aria-label="Carreras de la persona">
              {d.carreras.map((c) => (
                <button
                  key={c.nombre}
                  type="button"
                  role="option"
                  aria-selected={c.activa}
                  className={`kapiuara-pop__item${c.activa ? " kapiuara-pop__item--on" : ""}`}
                  onClick={() => setSelOpen(false)}
                >
                  <span className={`scr-carrera__icon scr-carrera__opt${c.activa ? " is-on" : ""}`}>
                    <GraduationCap size={15} strokeWidth={1.7} />
                  </span>
                  <span className="scr-carrera__optbody">
                    <span className="scr-carrera__optname">
                      <span className="kapiuara-strong">{c.nombre}</span>
                      {c.activa && <Check size={14} strokeWidth={2.6} color="var(--kapiuara-primary)" />}
                    </span>
                    <span className="kapiuara-muted scr-carrera__optmeta">
                      {c.plan} · {c.sede} · <span className={`scr-tone--${c.tone}`}>{c.estado}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="scr-carrera__body">
          <div className="kapiuara-avance">
            <div className="kapiuara-row scr-carrera__baseline">
              <span className="kapiuara-ct">Avance</span>
              <span className="scr-carrera__pct">{d.avance}%</span>
            </div>
            <div className="kapiuara-avance__bar">
              <div style={{ width: `${d.avance}%` }} />
            </div>
            <div className="kapiuara-row scr-carrera__stats">
              <span>
                <b className="scr-tone--success">{d.aprobadas}</b> aprob
              </span>
              <span>
                <b className="scr-tone--warning">{d.pendientes}</b> pend
              </span>
              <span>
                <b className="scr-tone--primary">{d.promedio}</b> prom
              </span>
            </div>
          </div>

          <div>
            <div className="kapiuara-ct scr-carrera__label">Estado</div>
            <div className="scr-carrera__stack">
              <div className="kapiuara-row">
                <span className="kapiuara-muted">Plan</span>
                <Pill tone="success">Vigente</Pill>
              </div>
              <div className="kapiuara-row">
                <span className="kapiuara-muted">Aranceles</span>
                <Pill tone="info">Al día</Pill>
              </div>
              <div className="kapiuara-row">
                <span className="kapiuara-muted">Libre deuda</span>
                <Pill tone="success">Sí</Pill>
              </div>
            </div>
          </div>

          <div>
            <div className="kapiuara-ct scr-carrera__label">Acciones de la carrera</div>
            <div className="scr-carrera__stack scr-carrera__stack--tight">
              <button type="button" className="kapiuara-qa" onClick={onInscribirMateria}>
                <Plus size={16} strokeWidth={1.9} color="var(--kapiuara-primary)" />
                Inscribir a materia
              </button>
              <button type="button" className="kapiuara-qa" onClick={onInscribirMesa}>
                <ClipboardList size={16} strokeWidth={1.9} color="var(--kapiuara-primary)" />
                Inscribir a mesa
              </button>
              <button type="button" className="kapiuara-qa">
                <FileText size={16} strokeWidth={1.9} color="var(--kapiuara-primary)" />
                Certificado · Cuenta cte.
              </button>
            </div>
          </div>

          <div className="kapiuara-vto">
            <div className="kapiuara-ct scr-carrera__vto-label">Próximo vencimiento</div>
            <div className="scr-carrera__vto-main">
              {d.vencimiento.concepto} · {d.vencimiento.importe}
            </div>
            <div className="scr-carrera__vto-note">vence {d.vencimiento.fecha}</div>
          </div>
        </div>
      </aside>
    </div>
  );
};
