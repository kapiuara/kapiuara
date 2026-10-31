import { useState } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import {
  KapiBadge,
  KapiButton,
  KapiContextSlot,
  KapiPanelDivider,
  KapiTable,
  KapiTimeline,
  type KapiTimelineItem
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import "./rightPanel.css";

type Documento = { id: number; nombre: string; estado: string; fecha: string };

const DOCUMENTOS: Documento[] = [
  { id: 1, nombre: "Memoria de tesis", estado: "Entregado", fecha: "02/09/2026" },
  { id: 2, nombre: "Planilla de designación de tribunal", estado: "Firmado", fecha: "09/09/2026" },
  { id: 3, nombre: "Informe del tutor", estado: "Pendiente", fecha: "—" },
  { id: 4, nombre: "Constancia de materias aprobadas", estado: "Entregado", fecha: "11/09/2026" }
];

const CIRCUITO: KapiTimelineItem[] = [
  { text: "Presentación", date: "02/09/2026", tone: "success" },
  { text: "Designación de tribunal", date: "09/09/2026", tone: "success" },
  { text: "Firmas del tribunal", date: "En curso", tone: "primary" },
  { text: "Defensa", date: "Pendiente", tone: "muted" }
];

const METADATA: ReadonlyArray<readonly [string, string]> = [
  ["Tribunal", "Dra. Pérez · Dr. Silva · Mg. Gómez"],
  ["Versión", "v2"],
  ["Área", "Posgrados"],
  ["Plazo", "30/10/2026"]
];

/** Detalle de trámite: contenido al centro y resumen plegable a la derecha (llena el alto). */
export const RightPanelDemo = () => {
  const [open, setOpen] = useState(true);

  return (
    <DemoPage
      title="Panel derecho (plegable y redimensionable)"
      subtitle="Patrón de detalle de trámite: contenido principal + resumen con siguiente paso, firmas y circuito. El borde izquierdo del panel se arrastra: el ancho queda acotado entre 220 y 460px. Plegado no deja nada (collapsedMode «none»), así que la vista es dueña del estado: el botón de la barra alterna, y la X del panel cierra desde adentro"
    >
      <div className="rpd__frame">
        <div className="rpd__main">
          <div className="rpd__bar">
            <h2 className="kapi-title">Trámite 2026-0412 · Defensa de tesis</h2>
            {/* Un solo control, siempre visible, que alterna: con `collapsedMode="none"` el panel no
                deja nada atrás, así que un botón que sólo aparece para abrir es una puerta de ida.
                La X del panel se conserva: cerrar desde adentro de lo que se cierra es natural, y
                las dos no se duplican porque una es desde afuera y la otra desde adentro. */}
            <KapiButton variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? (
                <PanelRightClose size={15} aria-hidden="true" />
              ) : (
                <PanelRightOpen size={15} aria-hidden="true" />
              )}
              {open ? "Ocultar resumen" : "Mostrar resumen"}
            </KapiButton>
          </div>
          <KapiTable
            columns={[
              { key: "nombre", label: "Documento", flex: true },
              { key: "estado", label: "Estado", width: 120 },
              { key: "fecha", label: "Fecha", width: 110, align: "right" }
            ]}
            rows={DOCUMENTOS}
          />
        </div>
        <KapiContextSlot
          side="right"
          title="Resumen"
          aria-label="Resumen del trámite"
          open={open}
          onOpenChange={setOpen}
          collapsedMode="none"
          resizable
          minWidth={220}
          maxWidth={460}
        >
          <div className="rpd__side">
            <KapiButton variant="primary">Siguiente paso: firmar planilla</KapiButton>
            <div className="rpd__sign">
              <span>Firmas</span>
              <KapiBadge variant="warning" size="sm">
                1/3
              </KapiBadge>
            </div>
            <KapiPanelDivider />
            <div className="rpd__meta">
              {METADATA.map(([label, value]) => (
                <div key={label} className="rpd__row">
                  <span className="rpd__label">{label}</span>
                  <span className="rpd__value">{value}</span>
                </div>
              ))}
            </div>
            <KapiPanelDivider />
            <div className="kapi-ct">Circuito</div>
            <KapiTimeline items={CIRCUITO} />
          </div>
        </KapiContextSlot>
      </div>
    </DemoPage>
  );
};

export default RightPanelDemo;
