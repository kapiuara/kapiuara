import { useState } from "react";
import { Building2, Folder } from "lucide-react";
import { KapiTree, type KapiTreeNode } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const UNITS: KapiTreeNode[] = [
  {
    id: "rectorado",
    label: "Gerencia",
    children: [
      { id: "sec-academica", label: "Secretaría General" },
      { id: "sec-extension", label: "Secretaría de Extensión" },
      { id: "sec-hacienda", label: "Secretaría de Hacienda", disabled: true }
    ]
  },
  {
    id: "divisiones",
    label: "Divisiones",
    children: [
      {
        id: "ingenieria",
        label: "Tecnología",
        children: [
          { id: "ing-sistemas", label: "Tecnología de Sistemas" },
          { id: "ing-civil", label: "Tecnología Civil" }
        ]
      },
      {
        id: "economicas",
        label: "Ciencias Económicas",
        children: [
          { id: "contador", label: "Administración" },
          { id: "administracion", label: "Especialización en Administración" }
        ]
      },
      { id: "humanidades", label: "Humanidades" }
    ]
  },
  { id: "biblioteca", label: "Biblioteca Central" }
];

/** Simula pedir los institutos al servidor la primera vez que se expande el nodo. */
const fetchInstitutes = () =>
  new Promise<KapiTreeNode[]>((resolve) =>
    setTimeout(
      () =>
        resolve([
          { id: "inst-energia", label: "Instituto de Energía" },
          { id: "inst-agua", label: "Instituto del Agua" }
        ]),
      1200
    )
  );

const LazyTree = () => {
  const [nodes, setNodes] = useState<KapiTreeNode[]>([
    { id: "institutos", label: "Institutos", hasChildren: true },
    { id: "centros", label: "Centros", hasChildren: true }
  ]);
  const patch = (id: string, next: Partial<KapiTreeNode>) =>
    setNodes((list) => list.map((n) => (n.id === id ? { ...n, ...next } : n)));

  return (
    <KapiTree
      aria-label="Unidades con carga diferida"
      nodes={nodes}
      // KapiTree sólo llama a onExpand para un nodo sin hijos cargados que no esté cargando.
      onExpand={(node) => {
        patch(node.id, { loading: true });
        void fetchInstitutes().then((children) =>
          patch(node.id, {
            loading: false,
            children: children.map((c) => ({ ...c, id: `${node.id}-${c.id}` }))
          })
        );
      }}
    />
  );
};

export const TreeDemo = () => {
  const [selected, setSelected] = useState<string[]>(["ing-sistemas"]);
  const [multi, setMulti] = useState<string[]>([]);
  return (
    <DemoPage
      title="Árbol"
      subtitle="KapiTree: jerarquías (unidades, especialidades) con teclado completo, selección simple o múltiple y carga diferida."
    >
      <DemoCard title="Unidades (selección simple)">
        <div style={{ maxWidth: 420 }}>
          <KapiTree
            aria-label="Unidades académicas"
            nodes={UNITS}
            defaultExpandedIds={["divisiones", "ingenieria"]}
            selectedIds={selected}
            onSelectedIdsChange={setSelected}
            renderLabel={(node) => (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {node.children ? <Folder size={14} aria-hidden /> : <Building2 size={14} aria-hidden />}
                {node.label}
              </span>
            )}
          />
          <p className="kapi-muted" style={{ marginTop: 8 }}>
            Seleccionado: {selected.join(", ") || "ninguno"}. Usa las flechas, Home/End, * y escribe para
            saltar.
          </p>
        </div>
      </DemoCard>

      <DemoCard title="Selección múltiple">
        <div style={{ maxWidth: 420 }}>
          <KapiTree
            aria-label="Especialidades"
            nodes={UNITS}
            multiple
            selectedIds={multi}
            onSelectedIdsChange={setMulti}
          />
          <p className="kapi-muted" style={{ marginTop: 8 }}>
            Seleccionados: {multi.length ? multi.join(", ") : "ninguno"}
          </p>
        </div>
      </DemoCard>

      <DemoCard title="Carga diferida (onExpand + loading)">
        <div style={{ maxWidth: 420 }}>
          <LazyTree />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
