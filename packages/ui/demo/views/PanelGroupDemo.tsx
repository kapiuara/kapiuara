import { useState } from "react";
import { FilePlus2, FileText, GraduationCap, Inbox, ListChecks } from "lucide-react";
import { CapyBadge } from "@capy/ui";
import { CapyPanelItem, CapyPanelList } from "../../src/components/layout/CapyPanelParts";
import { CapyPanelGroup } from "../../src/components/navigation/CapyPanelGroup";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

export const PanelGroupDemo = () => {
  const [estado, setEstado] = useState("acta-todas");
  const [mesasOpen, setMesasOpen] = useState(false);
  const [seccion, setSeccion] = useState("inicio");

  const item = (id: string, label: string, count: number) => ({ id, label, count });

  return (
    <DemoPage
      title="Grupo de panel"
      subtitle="CapyPanelGroup: disclosure para el panel contextual, con contador y subítems."
    >
      <DemoCard title="Panel de trámites">
        {/* .capy-ctxpanel es un panel de shell full-height (height: 100%); dentro de la card
            del showcase se ajusta a su contenido para no desbordar el borde inferior. */}
        <aside
          className="capy-ctxpanel"
          aria-label="Trámites académicos"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <div className="capy-ctxpanel__head">
            <span>Trámites</span>
          </div>
          <div className="capy-ctxlist">
            <CapyPanelGroup
              label="Acta de Examen"
              activeId={estado}
              onSelect={setEstado}
              count={92}
              icon={<FileText size={16} aria-hidden="true" />}
              defaultOpen
              items={[
                item("acta-todas", "Todas", 92),
                item("acta-abierto", "Abierto", 40),
                item("acta-cerrado", "Cerrado", 52)
              ]}
            />
            <CapyPanelGroup
              label="Mesas de Examen"
              activeId={estado}
              onSelect={setEstado}
              count={18}
              icon={<GraduationCap size={16} aria-hidden="true" />}
              open={mesasOpen}
              onOpenChange={setMesasOpen}
              items={[
                item("mesas-todas", "Todas", 18),
                item("mesas-programada", "Programada", 11),
                item("mesas-finalizada", "Finalizada", 7)
              ]}
            />
            <CapyPanelGroup
              label="Equivalencias"
              activeId={estado}
              onSelect={setEstado}
              count={5}
              items={[
                item("equiv-todas", "Todas", 5),
                { id: "equiv-ext", label: "Ver reglamento", href: "#", external: true },
                { id: "equiv-bloq", label: "Archivadas", count: 0, disabled: true }
              ]}
            />
          </div>
        </aside>
        <p className="capy-muted" style={{ marginTop: 8 }}>
          Seleccionado: {estado} · Mesas de Examen {mesasOpen ? "abierto" : "cerrado"} (controlado)
        </p>
      </DemoCard>

      <DemoCard title="CapyPanelItem · con ícono">
        <aside
          className="capy-ctxpanel"
          aria-label="Navegación de trámites"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <CapyPanelList>
            <CapyPanelItem
              active={seccion === "inicio"}
              icon={<Inbox size={15} strokeWidth={2} />}
              trailing={
                <CapyBadge variant="primary" size="sm">
                  4
                </CapyBadge>
              }
              onClick={() => setSeccion("inicio")}
            >
              Mi trabajo
            </CapyPanelItem>
            <CapyPanelItem
              active={seccion === "listado"}
              icon={<ListChecks size={15} strokeWidth={2} />}
              onClick={() => setSeccion("listado")}
            >
              Todos los trámites
            </CapyPanelItem>
            <CapyPanelItem
              active={seccion === "nuevo"}
              icon={<FilePlus2 size={15} strokeWidth={2} />}
              onClick={() => setSeccion("nuevo")}
            >
              Nuevo trámite
            </CapyPanelItem>
          </CapyPanelList>
        </aside>
      </DemoCard>
    </DemoPage>
  );
};
