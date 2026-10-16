import { useState } from "react";
import { Check, ChevronDown, ClipboardList, FileText, GraduationCap, Plus } from "lucide-react";
import { CapyTooltip } from "@capy/ui";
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
        <aside className="capy-card capy-carrera-strip" aria-label="Contexto de la carrera (plegado)">
          <CapyTooltip label="Desplegar contexto de la carrera">
            <button
              type="button"
              className="capy-carrera__fold"
              onClick={onToggle}
              aria-label="Desplegar contexto de la carrera"
            >
              »
            </button>
          </CapyTooltip>
          <CapyTooltip label={nombre}>
            <span className="capy-carrera__icon">
              <GraduationCap size={18} strokeWidth={1.7} />
            </span>
          </CapyTooltip>
          <CapyTooltip label={`Avance ${d.avance}%`}>
            <div className="capy-carrera-strip__av">{d.avance}%</div>
          </CapyTooltip>
          <div className="capy-rail__spacer" />
          <CapyTooltip label="Inscribir a materia">
            <button
              type="button"
              className="capy-fab"
              aria-label="Inscribir (acción rápida)"
              onClick={onInscribirMateria}
            >
              <Plus size={17} strokeWidth={2.4} />
            </button>
          </CapyTooltip>
          <span className="capy-dot capy-dot--success" title="Plan vigente" />
          <span className="capy-dot capy-dot--warning" title="Próximo vencimiento" />
        </aside>
      </div>
    );
  }

  return (
    <div className="scr-carrera-wrap">
      <aside className="capy-card capy-carrera" aria-label="Contexto de la carrera">
        <div className="capy-carrera__head">
          <div className="capy-carrera__title">
            <div className="capy-carrera__name">
              <span className="capy-carrera__icon">
                <GraduationCap size={17} strokeWidth={1.7} />
              </span>
              <b>{nombre}</b>
            </div>
            <button type="button" className="capy-carrera__fold" onClick={onToggle} aria-label="Plegar">
              «
            </button>
          </div>
          <div className="capy-carrera__row">
            <Pill tone="success">● {carrera?.estado ?? "Activo"}</Pill>
            <button
              type="button"
              className="capy-changer"
              onClick={() => setSelOpen((o) => !o)}
              aria-expanded={selOpen}
            >
              Cambiar <span className="scr-carrera__total">{d.carreras.length}</span>
              <ChevronDown size={12} strokeWidth={2.4} />
            </button>
          </div>
          <div className="capy-carrera__meta">
            {d.plan} · {d.persona.sede} · Legajo {d.legajo}
          </div>

          {selOpen && (
            <div className="capy-pop" role="listbox" aria-label="Carreras de la persona">
              {d.carreras.map((c) => (
                <button
                  key={c.nombre}
                  type="button"
                  role="option"
                  aria-selected={c.activa}
                  className={`capy-pop__item${c.activa ? " capy-pop__item--on" : ""}`}
                  onClick={() => setSelOpen(false)}
                >
                  <span className={`capy-carrera__icon scr-carrera__opt${c.activa ? " is-on" : ""}`}>
                    <GraduationCap size={15} strokeWidth={1.7} />
                  </span>
                  <span className="scr-carrera__optbody">
                    <span className="scr-carrera__optname">
                      <span className="capy-strong">{c.nombre}</span>
                      {c.activa && <Check size={14} strokeWidth={2.6} color="var(--capy-primary)" />}
                    </span>
                    <span className="capy-muted scr-carrera__optmeta">
                      {c.plan} · {c.sede} · <span className={`scr-tone--${c.tone}`}>{c.estado}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="capy-carrera__body">
          <div className="capy-avance">
            <div className="capy-row scr-carrera__baseline">
              <span className="capy-ct">Avance</span>
              <span className="scr-carrera__pct">{d.avance}%</span>
            </div>
            <div className="capy-avance__bar">
              <div style={{ width: `${d.avance}%` }} />
            </div>
            <div className="capy-row scr-carrera__stats">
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
            <div className="capy-ct scr-carrera__label">Estado</div>
            <div className="scr-carrera__stack">
              <div className="capy-row">
                <span className="capy-muted">Plan</span>
                <Pill tone="success">Vigente</Pill>
              </div>
              <div className="capy-row">
                <span className="capy-muted">Aranceles</span>
                <Pill tone="info">Al día</Pill>
              </div>
              <div className="capy-row">
                <span className="capy-muted">Libre deuda</span>
                <Pill tone="success">Sí</Pill>
              </div>
            </div>
          </div>

          <div>
            <div className="capy-ct scr-carrera__label">Acciones de la carrera</div>
            <div className="scr-carrera__stack scr-carrera__stack--tight">
              <button type="button" className="capy-qa" onClick={onInscribirMateria}>
                <Plus size={16} strokeWidth={1.9} color="var(--capy-primary)" />
                Inscribir a materia
              </button>
              <button type="button" className="capy-qa" onClick={onInscribirMesa}>
                <ClipboardList size={16} strokeWidth={1.9} color="var(--capy-primary)" />
                Inscribir a mesa
              </button>
              <button type="button" className="capy-qa">
                <FileText size={16} strokeWidth={1.9} color="var(--capy-primary)" />
                Certificado · Cuenta cte.
              </button>
            </div>
          </div>

          <div className="capy-vto">
            <div className="capy-ct scr-carrera__vto-label">Próximo vencimiento</div>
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
