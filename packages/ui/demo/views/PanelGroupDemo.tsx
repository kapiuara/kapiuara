import { useState } from "react";
import { FilePlus2, FileText, GraduationCap, Inbox, ListChecks } from "lucide-react";
import { KapiuaraBadge } from "@kapiuara/ui";
import { KapiuaraPanelItem, KapiuaraPanelList } from "../../src/components/layout/KapiuaraPanelParts";
import { KapiuaraPanelGroup } from "../../src/components/navigation/KapiuaraPanelGroup";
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
      subtitle="KapiuaraPanelGroup: disclosure para el panel contextual, con contador y subítems."
    >
      <DemoCard title="Panel de trámites">
        {/* .kapiuara-ctxpanel es un panel de shell full-height (height: 100%); dentro de la card
            del showcase se ajusta a su contenido para no desbordar el borde inferior. */}
        <aside
          className="kapiuara-ctxpanel"
          aria-label="Trámites académicos"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <div className="kapiuara-ctxpanel__head">
            <span>Trámites</span>
          </div>
          <div className="kapiuara-ctxlist">
            <KapiuaraPanelGroup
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
            <KapiuaraPanelGroup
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
            <KapiuaraPanelGroup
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
        <p className="kapiuara-muted" style={{ marginTop: 8 }}>
          Seleccionado: {estado} · Mesas de Examen {mesasOpen ? "abierto" : "cerrado"} (controlado)
        </p>
      </DemoCard>

      <DemoCard title="KapiuaraPanelItem · con ícono">
        <aside
          className="kapiuara-ctxpanel"
          aria-label="Navegación de trámites"
          style={{ maxWidth: 300, height: "auto" }}
        >
          <KapiuaraPanelList>
            <KapiuaraPanelItem
              active={seccion === "inicio"}
              icon={<Inbox size={15} strokeWidth={2} />}
              trailing={
                <KapiuaraBadge variant="primary" size="sm">
                  4
                </KapiuaraBadge>
              }
              onClick={() => setSeccion("inicio")}
            >
              Mi trabajo
            </KapiuaraPanelItem>
            <KapiuaraPanelItem
              active={seccion === "listado"}
              icon={<ListChecks size={15} strokeWidth={2} />}
              onClick={() => setSeccion("listado")}
            >
              Todos los trámites
            </KapiuaraPanelItem>
            <KapiuaraPanelItem
              active={seccion === "nuevo"}
              icon={<FilePlus2 size={15} strokeWidth={2} />}
              onClick={() => setSeccion("nuevo")}
            >
              Nuevo trámite
            </KapiuaraPanelItem>
          </KapiuaraPanelList>
        </aside>
      </DemoCard>
    </DemoPage>
  );
};
