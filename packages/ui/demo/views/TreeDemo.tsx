import { useState } from "react";
import { Building2, Folder } from "lucide-react";
import { KapiuaraTree, type KapiuaraTreeNode } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const UNITS: KapiuaraTreeNode[] = [
  {
    id: "rectorado",
    label: "Rectorado",
    children: [
      { id: "sec-academica", label: "Secretaría Académica" },
      { id: "sec-extension", label: "Secretaría de Extensión" },
      { id: "sec-hacienda", label: "Secretaría de Hacienda", disabled: true }
    ]
  },
  {
    id: "facultades",
    label: "Facultades",
    children: [
      {
        id: "ingenieria",
        label: "Ingeniería",
        children: [
          { id: "ing-sistemas", label: "Ingeniería en Sistemas" },
          { id: "ing-civil", label: "Ingeniería Civil" }
        ]
      },
      {
        id: "economicas",
        label: "Ciencias Económicas",
        children: [
          { id: "contador", label: "Contador Público" },
          { id: "administracion", label: "Licenciatura en Administración" }
        ]
      },
      { id: "humanidades", label: "Humanidades" }
    ]
  },
  { id: "biblioteca", label: "Biblioteca Central" }
];

/** Simula pedir los institutos al servidor la primera vez que se expande el nodo. */
const fetchInstitutes = () =>
  new Promise<KapiuaraTreeNode[]>((resolve) =>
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
  const [nodes, setNodes] = useState<KapiuaraTreeNode[]>([
    { id: "institutos", label: "Institutos", hasChildren: true },
    { id: "centros", label: "Centros", hasChildren: true }
  ]);
  const patch = (id: string, next: Partial<KapiuaraTreeNode>) =>
    setNodes((list) => list.map((n) => (n.id === id ? { ...n, ...next } : n)));

  return (
    <KapiuaraTree
      aria-label="Unidades con carga diferida"
      nodes={nodes}
      // KapiuaraTree sólo llama a onExpand para un nodo sin hijos cargados que no esté cargando.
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
      subtitle="KapiuaraTree: jerarquías (unidades, carreras) con teclado completo, selección simple o múltiple y carga diferida."
    >
      <DemoCard title="Unidades (selección simple)">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraTree
            aria-label="Unidades académicas"
            nodes={UNITS}
            defaultExpanded={["facultades", "ingenieria"]}
            selected={selected}
            onSelectedChange={setSelected}
            renderLabel={(node) => (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {node.children ? <Folder size={14} aria-hidden /> : <Building2 size={14} aria-hidden />}
                {node.label}
              </span>
            )}
          />
          <p className="kapiuara-muted" style={{ marginTop: 8 }}>
            Seleccionado: {selected.join(", ") || "ninguno"}. Usa las flechas, Home/End, * y escribe para
            saltar.
          </p>
        </div>
      </DemoCard>

      <DemoCard title="Selección múltiple">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraTree
            aria-label="Carreras"
            nodes={UNITS}
            multiple
            selected={multi}
            onSelectedChange={setMulti}
          />
          <p className="kapiuara-muted" style={{ marginTop: 8 }}>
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
