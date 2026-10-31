import { useState } from "react";
import { Check, ChevronDown, ClipboardList, FileText, GraduationCap, Plus } from "lucide-react";
import { KapiCluster, KapiStack, KapiTooltip } from "@kapiuara/ui";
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

/** Contexto de la especialidad dentro del cuerpo del detalle: fijo en todas las tabs y plegable. */
export const EspecialidadPanel = ({ d, collapsed, onToggle, onInscribirMateria, onInscribirMesa }: Props) => {
  const [selOpen, setSelOpen] = useState(false);
  const especialidad = d.especialidades.find((c) => c.activa) ?? d.especialidades[0];
  const nombre = especialidad?.nombre ?? "Sin especialidad asignada";

  // El wrapper recorta y toma el ancho animado de la columna del grid (ver screens.css),
  // así el panel no "salta" al plegar/desplegar ni se re-acomoda mientras cambia el ancho.
  if (collapsed) {
    return (
      <div className="scr-especialidad-wrap">
        <aside
          className="kapi-card scr-especialidad-strip"
          aria-label="Contexto de la especialidad (plegado)"
        >
          <KapiTooltip label="Desplegar contexto de la especialidad">
            <button
              type="button"
              className="kapi-cpanel__fold"
              onClick={onToggle}
              aria-label="Desplegar contexto de la especialidad"
            >
              »
            </button>
          </KapiTooltip>
          <KapiTooltip label={nombre}>
            <span className="scr-especialidad__icon">
              <GraduationCap size={18} strokeWidth={1.7} />
            </span>
          </KapiTooltip>
          <KapiTooltip label={`Avance ${d.avance}%`}>
            <div className="scr-especialidad-strip__av">{d.avance}%</div>
          </KapiTooltip>
          <div className="scr-especialidad-strip__spacer" />
          <KapiTooltip label="Inscribir a materia">
            <button
              type="button"
              className="kapi-fab"
              aria-label="Inscribir (acción rápida)"
              onClick={onInscribirMateria}
            >
              <Plus size={17} strokeWidth={2.4} />
            </button>
          </KapiTooltip>
          <span className="kapi-dot kapi-dot--success" title="Plan vigente" />
          <span className="kapi-dot kapi-dot--warning" title="Próximo vencimiento" />
        </aside>
      </div>
    );
  }

  return (
    <div className="scr-especialidad-wrap">
      <aside className="kapi-card scr-especialidad" aria-label="Contexto de la especialidad">
        <div className="scr-especialidad__head">
          <div className="scr-especialidad__title">
            <KapiCluster gap={9} wrap={false} className="scr-especialidad__name">
              <span className="scr-especialidad__icon">
                <GraduationCap size={17} strokeWidth={1.7} />
              </span>
              <b>{nombre}</b>
            </KapiCluster>
            <button type="button" className="kapi-cpanel__fold" onClick={onToggle} aria-label="Plegar">
              «
            </button>
          </div>
          <KapiCluster gap={7} className="scr-especialidad__row">
            <Pill tone="success">● {especialidad?.estado ?? "Activo"}</Pill>
            <button
              type="button"
              className="kapi-changer"
              onClick={() => setSelOpen((o) => !o)}
              aria-expanded={selOpen}
            >
              Cambiar <span className="scr-especialidad__total">{d.especialidades.length}</span>
              <ChevronDown size={12} strokeWidth={2.4} />
            </button>
          </KapiCluster>
          <div className="scr-especialidad__meta">
            {d.plan} · {d.persona.sede} · Expediente {d.expediente}
          </div>

          {selOpen && (
            <div className="kapi-pop" role="listbox" aria-label="Especialidades de la persona">
              {d.especialidades.map((c) => (
                <button
                  key={c.nombre}
                  type="button"
                  role="option"
                  aria-selected={c.activa}
                  className={`kapi-pop__item${c.activa ? " kapi-pop__item--on" : ""}`}
                  onClick={() => setSelOpen(false)}
                >
                  <span className={`scr-especialidad__icon scr-especialidad__opt${c.activa ? " is-on" : ""}`}>
                    <GraduationCap size={15} strokeWidth={1.7} />
                  </span>
                  <span className="scr-especialidad__optbody">
                    <span className="scr-especialidad__optname">
                      <span className="kapi-strong">{c.nombre}</span>
                      {c.activa && <Check size={14} strokeWidth={2.6} color="var(--kapi-primary)" />}
                    </span>
                    <span className="kapi-muted scr-especialidad__optmeta">
                      {c.plan} · {c.sede} · <span className={`scr-tone--${c.tone}`}>{c.estado}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <KapiStack gap="var(--kapi-space-6)" className="scr-especialidad__body">
          <div className="kapi-avance">
            <div className="kapi-row scr-especialidad__baseline">
              <span className="kapi-ct">Avance</span>
              <span className="scr-especialidad__pct">{d.avance}%</span>
            </div>
            <div className="kapi-avance__bar">
              <div style={{ width: `${d.avance}%` }} />
            </div>
            <div className="kapi-row scr-especialidad__stats">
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
            <div className="kapi-ct scr-especialidad__label">Estado</div>
            <KapiStack gap="var(--kapi-space-4)">
              <div className="kapi-row">
                <span className="kapi-muted">Plan</span>
                <Pill tone="success">Vigente</Pill>
              </div>
              <div className="kapi-row">
                <span className="kapi-muted">Aranceles</span>
                <Pill tone="info">Al día</Pill>
              </div>
              <div className="kapi-row">
                <span className="kapi-muted">Libre deuda</span>
                <Pill tone="success">Sí</Pill>
              </div>
            </KapiStack>
          </div>

          <div>
            <div className="kapi-ct scr-especialidad__label">Acciones de la especialidad</div>
            <KapiStack gap={7}>
              <button type="button" className="kapi-qa" onClick={onInscribirMateria}>
                <Plus size={16} strokeWidth={1.9} color="var(--kapi-primary)" />
                Inscribir a materia
              </button>
              <button type="button" className="kapi-qa" onClick={onInscribirMesa}>
                <ClipboardList size={16} strokeWidth={1.9} color="var(--kapi-primary)" />
                Inscribir a evaluación
              </button>
              <button type="button" className="kapi-qa">
                <FileText size={16} strokeWidth={1.9} color="var(--kapi-primary)" />
                Certificado · Cuenta cte.
              </button>
            </KapiStack>
          </div>

          <div className="kapi-vto">
            <div className="kapi-ct scr-especialidad__vto-label">Próximo vencimiento</div>
            <div className="scr-especialidad__vto-main">
              {d.vencimiento.concepto} · {d.vencimiento.importe}
            </div>
            <div className="scr-especialidad__vto-note">vence {d.vencimiento.fecha}</div>
          </div>
        </KapiStack>
      </aside>
    </div>
  );
};
