import { useState } from "react";
import { Copy, Pencil, Search, Share2, ShieldCheck } from "lucide-react";
import { KapiButton } from "@kapiuara/ui";
import { KapiSegmented, type KapiSegmentedItem } from "../../src/components/inputs/KapiSegmented";
import { KapiFab, type KapiFabPlacement } from "../../src/components/feedback/KapiFab";
import { KapiModal } from "../../src/components/overlays/KapiModal";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { useGrowOrigin } from "../../src/hooks/useGrowOrigin";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type GrowMode = "on" | "off";

const MODES: KapiSegmentedItem<GrowMode>[] = [
  { id: "on", label: "Crece desde el botón" },
  { id: "off", label: "Animación estándar" }
];

type FabKind = "speed" | "panel";

const FAB_KINDS: KapiSegmentedItem<FabKind>[] = [
  { id: "speed", label: "Speed-dial" },
  { id: "panel", label: "Panel propio" }
];

const USERS = [
  { legajo: "8407", name: "Gómez, Leopoldo" },
  { legajo: "1614", name: "Gómez, Sandra" },
  { legajo: "8431", name: "Nievas, María" },
  { legajo: "6730", name: "Mercurio, Pierina" }
];

const PLACEMENTS: KapiSegmentedItem<KapiFabPlacement>[] = [
  { id: "br", label: "Abajo der." },
  { id: "bl", label: "Abajo izq." },
  { id: "tr", label: "Arriba der." },
  { id: "tl", label: "Arriba izq." }
];

export const GrowDemo = () => {
  const grow = useGrowOrigin();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<GrowMode>("on");
  const [fabPos, setFabPos] = useState<KapiFabPlacement>("br");
  const [fabKind, setFabKind] = useState<FabKind>("speed");
  const [userQuery, setUserQuery] = useState("");
  const [viewingAs, setViewingAs] = useState<string | null>(null);
  const matches = USERS.filter((u) =>
    `${u.name} ${u.legajo}`.toLowerCase().includes(userQuery.toLowerCase())
  );

  const close = () => {
    setOpen(false);
    grow.clear();
  };

  return (
    <DemoPage
      title="Crecer desde el botón"
      subtitle="El modal y el speed-dial nacen del elemento que los abre (container-transform liviano)."
    >
      <DemoCard title="KapiModal con growFrom">
        <div className="kapi-cluster">
          <KapiSegmented items={MODES} value={mode} onChange={setMode} aria-label="Modo de apertura" />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          {["Izquierda", "Centro", "Derecha"].map((name) => (
            <KapiButton
              key={name}
              variant="primary"
              onClick={(e) => {
                grow.capture(e);
                setOpen(true);
              }}
            >
              Abrir ({name})
            </KapiButton>
          ))}
        </div>
        <span className="kapi-muted">
          Hacé scroll o cambiá el tamaño de la ventana y probá de nuevo: el origen se mide en cada click. Con
          &ldquo;prefiere menos movimiento&rdquo; activo no hay animación de escala.
        </span>
      </DemoCard>

      {open && (
        <KapiModal
          open
          title="Modal que crece"
          subtitle={mode === "on" ? "Nació del botón que clickeaste" : "Animación estándar"}
          size="sm"
          onClose={close}
          growFrom={mode === "on" ? grow.origin : null}
          footer={
            <KapiButton variant="primary" onClick={close}>
              Listo
            </KapiButton>
          }
        >
          <p className="demo-doc">
            La tarjeta usa el centro del botón como <code>transform-origin</code>, acotado a su propio tamaño.
          </p>
        </KapiModal>
      )}

      <DemoCard title="KapiFab: speed-dial o panel propio">
        <div className="kapi-cluster">
          <KapiSegmented items={FAB_KINDS} value={fabKind} onChange={setFabKind} aria-label="Contenido" />
          <KapiSegmented items={PLACEMENTS} value={fabPos} onChange={setFabPos} aria-label="Posición" />
        </div>
        <span className="kapi-muted">
          {fabKind === "speed"
            ? "Abrí el FAB: las acciones crecen desde el botón principal, según el rincón elegido."
            : `El botón abre un panel propio (un buscador para simular permisos). Se puede arrastrar y el panel se acomoda.${viewingAs ? ` Viendo como: ${viewingAs}.` : ""}`}
        </span>
      </DemoCard>

      {fabKind === "speed" ? (
        <KapiFab
          key={fabPos}
          position={fabPos}
          label="Acciones"
          actions={[
            { label: "Editar", icon: <Pencil size={18} /> },
            { label: "Copiar", icon: <Copy size={18} /> },
            { label: "Compartir", icon: <Share2 size={18} /> }
          ]}
        />
      ) : (
        <KapiFab
          key={`panel-${fabPos}`}
          position={fabPos}
          draggable
          keepOpen
          label="Simular permisos"
          icon={<ShieldCheck size={24} strokeWidth={2.2} />}
          panelTitle="Simular permisos"
          panel={({ close }) => (
            <div className="kapi-stack">
              <KapiInput
                type="search"
                aria-label="Buscar usuario"
                placeholder="Nombre o legajo…"
                startIcon={<Search />}
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
              />
              {matches.map((u) => (
                <KapiButton
                  key={u.legajo}
                  variant="ghost"
                  onClick={() => {
                    setViewingAs(u.name);
                    close();
                  }}
                >
                  {u.name} · {u.legajo}
                </KapiButton>
              ))}
            </div>
          )}
        />
      )}
    </DemoPage>
  );
};
