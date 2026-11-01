import { useState } from "react";
import { ArrowLeftRight, FilePlus2, FileText, GraduationCap, Inbox, ListChecks } from "lucide-react";
import { KapiBadge } from "@kapiuara/ui";
import { KapiPanelItem, KapiPanelList } from "../../src/components/layout/KapiPanelParts";
import { KapiPanelGroup } from "../../src/components/navigation/KapiPanelGroup";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

export const PanelGroupDemo = () => {
  const [estado, setEstado] = useState("planilla-todas");
  const [mesasOpen, setMesasOpen] = useState(false);
  const [seccion, setSeccion] = useState("inicio");

  const item = (id: string, label: string, count: number) => ({ id, label, count });

  return (
    <DemoPage
      title="Grupo de panel"
      subtitle="KapiPanelGroup: disclosure para el panel contextual, con contador y subítems."
    >
      <DemoCard title="Panel de trámites">
        {/* .kapi-ctxpanel es un panel de shell full-height (height: 100%); dentro de la card
            del showcase se ajusta a su contenido para no desbordar el borde inferior. */}
        <aside
          className="kapi-ctxpanel"
          aria-label="Trámites académicos"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <div className="kapi-ctxpanel__head">
            <span>Trámites</span>
          </div>
          <div className="kapi-ctxlist">
            <KapiPanelGroup
              label="Planilla de Evaluación"
              activeId={estado}
              onSelect={setEstado}
              count={92}
              icon={<FileText size={16} aria-hidden="true" />}
              defaultOpen
              items={[
                item("planilla-todas", "Todas", 92),
                item("planilla-abierto", "Abierto", 40),
                item("planilla-cerrado", "Cerrado", 52)
              ]}
            />
            <KapiPanelGroup
              label="Evaluaciones de Evaluación"
              activeId={estado}
              onSelect={setEstado}
              count={18}
              icon={<GraduationCap size={16} aria-hidden="true" />}
              open={mesasOpen}
              onOpenChange={setMesasOpen}
              items={[
                item("evaluaciones-todas", "Todas", 18),
                item("evaluaciones-programada", "Programada", 11),
                item("evaluaciones-finalizada", "Finalizada", 7)
              ]}
            />
            <KapiPanelGroup
              label="Equivalencias"
              activeId={estado}
              onSelect={setEstado}
              count={5}
              icon={<ArrowLeftRight size={16} aria-hidden="true" />}
              items={[
                item("equiv-todas", "Todas", 5),
                { id: "equiv-ext", label: "Ver reglamento", href: "#", external: true },
                { id: "equiv-bloq", label: "Archivadas", count: 0, disabled: true }
              ]}
            />
          </div>
        </aside>
        <p className="kapi-muted" style={{ marginTop: 8 }}>
          Seleccionado: {estado} · Evaluaciones de Evaluación {mesasOpen ? "abierto" : "cerrado"} (controlado)
        </p>
      </DemoCard>

      <DemoCard title="KapiPanelItem · con ícono">
        <aside
          className="kapi-ctxpanel"
          aria-label="Navegación de trámites"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <KapiPanelList>
            <KapiPanelItem
              active={seccion === "inicio"}
              icon={<Inbox size={15} strokeWidth={2} />}
              trailing={
                <KapiBadge variant="primary" size="sm">
                  4
                </KapiBadge>
              }
              onClick={() => setSeccion("inicio")}
            >
              Mi trabajo
            </KapiPanelItem>
            <KapiPanelItem
              active={seccion === "listado"}
              icon={<ListChecks size={15} strokeWidth={2} />}
              onClick={() => setSeccion("listado")}
            >
              Todos los trámites
            </KapiPanelItem>
            <KapiPanelItem
              active={seccion === "nuevo"}
              icon={<FilePlus2 size={15} strokeWidth={2} />}
              onClick={() => setSeccion("nuevo")}
            >
              Nuevo trámite
            </KapiPanelItem>
          </KapiPanelList>
        </aside>
      </DemoCard>
    </DemoPage>
  );
};
