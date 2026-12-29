import { useState, type ReactNode } from "react";
import { Building2, Folder, GraduationCap, Settings, Users } from "lucide-react";
import { KapiGrid, KapiTree, type KapiTreeNode } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const SECTION_ICONS: Record<string, ReactNode> = {
  alumnos: <Users size={16} />,
  mesas: <GraduationCap size={16} />,
  ajustes: <Settings size={16} />
};

/* 10.000 nodos deterministas: 100 sedes con 99 oficinas cada una. */
const BIG_TREE: KapiTreeNode[] = Array.from({ length: 100 }, (_, s) => ({
  id: `sede-${s}`,
  label: `Sede ${String(s + 1).padStart(3, "0")}`,
  children: Array.from({ length: 99 }, (_, o) => ({
    id: `sede-${s}-of-${o}`,
    label: `Oficina ${s + 1}.${o + 1}`
  }))
}));
const BIG_TREE_OPEN = ["sede-0", "sede-1", "sede-2"];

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

/* Un índice de documentos con nombres largos: el caso de `wrap`, `guides` y `strongRoots`. */
const DOCS: KapiTreeNode[] = [
  {
    id: "normas",
    label: "Normas y procedimientos",
    children: [
      {
        id: "comunicacion",
        label: "Comunicación y normas de uso de los canales institucionales",
        children: [
          { id: "correo", label: "Correo electrónico y listas de distribución internas" },
          { id: "redes", label: "Redes sociales" }
        ]
      },
      { id: "compras", label: "Compras y contrataciones menores al umbral de licitación" }
    ]
  },
  {
    id: "guias",
    label: "Guías",
    children: [{ id: "alta", label: "Alta de usuarios" }]
  }
];
const DOCS_OPEN = ["normas", "comunicacion", "guias"];

/* Seis niveles en 230 px: sin entrar por sección ni tope de sangría, el último quedaba en 60 px. */
const MANUAL: KapiTreeNode[] = [
  {
    id: "gestion",
    label: "Gestión",
    children: [
      { id: "pasos", label: "Primeros pasos" },
      {
        id: "cambios",
        label: "Cambios",
        children: [
          {
            id: "2026",
            label: "2026",
            children: [
              {
                id: "diciembre",
                label: "12. Diciembre",
                children: [
                  {
                    id: "lib",
                    label: "Biblioteca de componentes",
                    children: [
                      { id: "v280", label: "v2.8.0 - 27/12/2026" },
                      { id: "v270", label: "v2.7.0 - 12/12/2026" }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  { id: "portal", label: "Portal", children: [{ id: "altas", label: "Altas y bajas" }] },
  { id: "ayuda", label: "Ayuda" }
];

/** Simula pedir los institutos al servidor la primera vez que se expande el nodo. */
/* Un pedido que tarda, y que para `centros` falla siempre: así el demo muestra las dos salidas, que
   es el punto de `loadChildren`. Con `onExpand` la segunda no se podía mostrar, porque no había
   estado de error: un nodo que fallaba se quedaba ahí pareciendo vacío. */
const fetchUnidades = (id: string, { signal }: { signal: AbortSignal }) =>
  new Promise<KapiTreeNode[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (id === "centros") reject(new Error("503 del servicio de unidades"));
      else
        resolve([
          { id: `${id}-energia`, label: "Instituto de Energía" },
          { id: `${id}-agua`, label: "Instituto del Agua" }
        ]);
    }, 1200);
    // El árbol aborta al cerrar el nodo y al desmontar; acá eso corta el timer.
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const LazyTree = () => {
  /* `nodes` es una constante: el ciclo entero lo maneja el árbol. No hay `setNodes`, ni banderas de
     `loading` que escribir, ni hijos que mezclar a mano. */
  const [nodes] = useState<KapiTreeNode[]>([
    { id: "institutos", label: "Institutos", hasChildren: true },
    { id: "centros", label: "Centros", hasChildren: true }
  ]);

  return (
    <KapiTree
      aria-label="Unidades con carga diferida"
      nodes={nodes}
      loadChildren={(node, context) => fetchUnidades(node.id, context)}
    />
  );
};

/** Cambia el nombre de un nodo a cualquier profundidad, sin mutar. */
const renombrar = (nodes: KapiTreeNode[], id: string, label: string): KapiTreeNode[] =>
  nodes.map((n) =>
    n.id === id ? { ...n, label } : n.children ? { ...n, children: renombrar(n.children, id, label) } : n
  );

/* Editar: el árbol propone el cambio y el consumidor lo aplica. Es el patrón de siempre, el árbol no
   es dueño de `nodes`. */
const ReorderTree = () => {
  const [nodes, setNodes] = useState<KapiTreeNode[]>(UNITS);
  const [ultimo, setUltimo] = useState("");

  return (
    <>
      <KapiTree
        aria-label="Unidades reordenables"
        nodes={nodes}
        defaultExpandedIds={["rectorado"]}
        onReorder={(next, detail) => {
          setNodes(next);
          setUltimo(`${detail.node.label}: ${detail.from + 1} → ${detail.to + 1} de ${detail.total}`);
        }}
        onRename={(node, next) => {
          setNodes((lista) => renombrar(lista, node.id, next));
          setUltimo(`${node.label} → ${next}`);
        }}
        nodeActions={(node) => [
          { label: "Renombrar", onClick: () => setUltimo(`Renombrar ${node.label}`) },
          { label: "Duplicar", onClick: () => setUltimo(`Duplicar ${node.label}`) },
          { sep: true },
          { label: "Borrar", tone: "danger", onClick: () => setUltimo(`Borrar ${node.label}`) }
        ]}
      />
      <p className="kapi-muted" style={{ marginTop: 8 }}>
        Enfoca un nodo. <span className="kapi-kbd">Alt</span> + <span className="kapi-kbd">↑</span> /{" "}
        <span className="kapi-kbd">↓</span> lo mueve entre sus hermanos, sin cambiar de nivel;{" "}
        <span className="kapi-kbd">F2</span> lo renombra (Enter confirma, Escape cancela), y{" "}
        <span className="kapi-kbd">Tab</span> llega a su menú de acciones. {ultimo ? `Último: ${ultimo}` : ""}
      </p>
    </>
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
      <DemoCard title="Navegación de documentos: wrap, guides, strongRoots y markSelected">
        <KapiGrid min={240} gap="lg">
          <KapiTree aria-label="Documentos (por defecto)" nodes={DOCS} defaultExpandedIds={DOCS_OPEN} />
          <KapiTree
            aria-label="Documentos (wrap, guides, strongRoots)"
            nodes={DOCS}
            defaultExpandedIds={DOCS_OPEN}
            defaultSelectedIds={["correo"]}
            wrap
            guides
            strongRoots
            markSelected
          />
        </KapiGrid>
      </DemoCard>

      <DemoCard title="Panel angosto: cada sección se abre sola (opensAsBranch)">
        <div style={{ maxWidth: 230 }}>
          <KapiTree
            aria-label="Páginas"
            nodes={MANUAL}
            opensAsBranch={(_, level) => level === 1}
            defaultSelectedIds={["v280"]}
            defaultExpandedIds={["cambios", "2026", "diciembre", "lib"]}
            wrap
            guides
            markSelected
          />
        </div>
      </DemoCard>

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

      <DemoCard title="Ícono, cantidad y separador en cada nodo">
        <div style={{ maxWidth: 260 }}>
          <KapiTree
            aria-label="Secciones"
            nodes={[
              { id: "alumnos", label: "Alumnos", count: 1240 },
              { id: "mesas", label: "Mesas de examen", count: 18 },
              { id: "ajustes", label: "Ajustes", separatorBefore: true }
            ]}
            renderIcon={(node) => SECTION_ICONS[node.id]}
            defaultSelectedIds={["mesas"]}
          />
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

      <DemoCard title="Árbol grande (virtual)">
        <div style={{ maxWidth: 420 }}>
          <KapiTree
            aria-label="Sedes y oficinas"
            nodes={BIG_TREE}
            searchable
            defaultExpandedIds={BIG_TREE_OPEN}
            virtual
            maxHeight={320}
          />
          <p className="kapi-muted" style={{ marginTop: 8 }}>
            10.000 nodos con <code>virtual</code>: sólo se dibujan los que están a la vista. Prueba End, * o
            escribir para saltar a un nodo lejano.
          </p>
        </div>
      </DemoCard>

      <DemoCard title="Editar con el teclado: mover (Alt + flechas), renombrar (F2) y menú por nodo">
        <div style={{ maxWidth: 420 }}>
          <ReorderTree />
        </div>
      </DemoCard>

      <DemoCard title="Carga diferida (loadChildren): «Centros» falla y se puede reintentar">
        <div style={{ maxWidth: 420 }}>
          <LazyTree />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
