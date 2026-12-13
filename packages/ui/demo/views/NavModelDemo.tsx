import { useState, type MouseEvent, type ReactNode } from "react";
import { FileText, Settings } from "lucide-react";
import {
  KapiAppFrame,
  KapiBreadcrumb,
  KapiAnchor,
  KapiCluster,
  KapiNav,
  KapiNavPanel,
  useKapiNav,
  type KapiNavNode
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type NavId = "tramites" | "abiertos" | "bandeja" | "vencidos" | "cerrados" | "ajustes" | "perfil" | "avisos";

// Un solo árbol: profundidad 0 = rail (acá, la barra de arriba), 1 = ítem o grupo del panel, 2 = subítem.
const TREE: KapiNavNode<NavId>[] = [
  {
    id: "tramites",
    label: "Trámites",
    icon: <FileText size={16} aria-hidden="true" />,
    children: [
      {
        id: "abiertos",
        label: "Abiertos",
        children: [
          { id: "bandeja", label: "Bandeja" },
          { id: "vencidos", label: "Vencidos", badge: 3, badgeTone: "danger", badgeLabel: "3 vencidos" }
        ]
      },
      { id: "cerrados", label: "Cerrados" }
    ]
  },
  {
    id: "ajustes",
    label: "Ajustes",
    icon: <Settings size={16} aria-hidden="true" />,
    children: [
      { id: "perfil", label: "Perfil" },
      { id: "avisos", label: "Avisos" }
    ]
  }
];

/** El marco va en una caja de alto fijo para que se vea entero en el catálogo (como en «Marco de aplicación»). */
const Caja = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      height: 360,
      border: "1px solid var(--kapi-line)",
      borderRadius: "var(--kapi-radius)",
      overflow: "hidden"
    }}
  >
    {children}
  </div>
);

/** Una ruta sin ítem propio (p. ej. `/ajustes/importar`) que la app manda al id de su área. */
const AreaOnly = ({ resolveToLeaf }: { resolveToLeaf: boolean }) => {
  const nav = useKapiNav({ tree: TREE, currentId: "ajustes", onNavigate: () => {}, resolveToLeaf });
  const name = resolveToLeaf ? "por defecto" : "sólo el área";
  return (
    <div
      style={{
        height: 220,
        border: "1px solid var(--kapi-line)",
        borderRadius: "var(--kapi-radius)",
        overflow: "hidden"
      }}
    >
      <KapiAppFrame
        contentAs="section"
        contentLabel={resolveToLeaf ? "Área resuelta a su primera hoja" : "Sólo el área"}
        panel={<KapiNavPanel {...nav.panel} aria-label={`Secciones (${name})`} defaultWidth={180} />}
      >
        <KapiBreadcrumb aria-label={`Ubicación (${name})`} items={nav.state.breadcrumb} />
      </KapiAppFrame>
    </div>
  );
};

export const NavModelDemo = () => {
  // En una app, `id` sale de la URL; acá es estado local para no mover el hash del catálogo.
  const [id, setId] = useState<NavId>("bandeja");
  const nav = useKapiNav({ tree: TREE, currentId: id, onNavigate: setId });
  const goTo = (event: MouseEvent<HTMLAnchorElement>, target: NavId) => {
    event.preventDefault();
    setId(target);
  };

  return (
    <DemoPage
      title="Navegación desde un modelo"
      subtitle="Un solo árbol y el id actual: de ahí salen el ítem del rail, el panel, los grupos abiertos, el ítem activo y las migas."
    >
      <DemoCard title="Rail → panel → grupo → subítem">
        <p className="kapi-muted" style={{ marginTop: 0 }}>
          Elige un ítem de arriba: va al último subítem que visitaste bajo él (o al primero). Los enlaces de
          abajo son deep links: con sólo el id queda todo activo. El propio catálogo usa{" "}
          <code className="kapi-code">KapiNavRail</code> y <code className="kapi-code">KapiNavPanel</code> con
          el hash como id, y sus pestañas de «Stat y timeline» también entran por la URL.
        </p>
        <Caja>
          <KapiAppFrame
            headerHeight={52}
            contentAs="section"
            contentLabel="Contenido del modelo"
            header={
              <KapiCluster style={{ height: "100%", paddingInline: "var(--kapi-space-6)" }}>
                <KapiNav
                  aria-label="Módulos"
                  items={TREE.map(({ id: railId, label, icon }) => ({ id: railId, label, icon }))}
                  activeId={nav.state.railId}
                  onSelect={nav.rail.onSelect}
                />
              </KapiCluster>
            }
            panel={<KapiNavPanel {...nav.panel} aria-label="Secciones del módulo" defaultWidth={220} />}
          >
            <KapiBreadcrumb items={nav.state.breadcrumb} />
            <KapiCluster gap={16} style={{ marginTop: "var(--kapi-space-6)" }}>
              {/* Deep links are links: in an app `href` is the route and the router's `<Link>` goes in
                  `render`. Here the id is local state, so the click stays in the page. */}
              <KapiAnchor href="/tramites/abiertos/vencidos" onClick={(event) => goTo(event, "vencidos")}>
                Ir a Trámites › Abiertos › Vencidos
              </KapiAnchor>
              <KapiAnchor href="/ajustes/avisos" onClick={(event) => goTo(event, "avisos")}>
                Ir a Ajustes › Avisos
              </KapiAnchor>
            </KapiCluster>
          </KapiAppFrame>
        </Caja>
      </DemoCard>
      <DemoCard title="Una ruta que apunta a un área (resolveToLeaf)">
        <p className="kapi-muted" style={{ marginTop: 0 }}>
          Una pantalla sin ítem propio que la app manda al id de su área («Ajustes»). Por defecto el id se
          resuelve a la primera hoja y se marca «Perfil», aunque no estés ahí (izquierda). Con{" "}
          <code className="kapi-code">resolveToLeaf: false</code> se marca sólo el área: ningún ítem del panel
          activo y las migas terminan en «Ajustes» (derecha).
        </p>
        <KapiCluster gap={16}>
          <div style={{ flex: "1 1 260px" }}>
            <AreaOnly resolveToLeaf />
          </div>
          <div style={{ flex: "1 1 260px" }}>
            <AreaOnly resolveToLeaf={false} />
          </div>
        </KapiCluster>
      </DemoCard>
    </DemoPage>
  );
};
