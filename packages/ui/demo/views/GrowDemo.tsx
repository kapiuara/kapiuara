import { useState } from "react";
import { Copy, Pencil, Share2 } from "lucide-react";
import { KapiuaraButton } from "@kapiuara/ui";
import { KapiuaraSegmented, type KapiuaraSegmentedItem } from "../../src/components/inputs/KapiuaraSegmented";
import { KapiuaraFab, type KapiuaraFabPlacement } from "../../src/components/feedback/KapiuaraFab";
import { KapiuaraModal } from "../../src/components/overlays/KapiuaraModal";
import { useGrowOrigin } from "../../src/hooks/useGrowOrigin";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type GrowMode = "on" | "off";

const MODES: KapiuaraSegmentedItem<GrowMode>[] = [
  { id: "on", label: "Crece desde el botón" },
  { id: "off", label: "Animación estándar" }
];

const PLACEMENTS: KapiuaraSegmentedItem<KapiuaraFabPlacement>[] = [
  { id: "br", label: "Abajo der." },
  { id: "bl", label: "Abajo izq." },
  { id: "tr", label: "Arriba der." },
  { id: "tl", label: "Arriba izq." }
];

export const GrowDemo = () => {
  const grow = useGrowOrigin();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<GrowMode>("on");
  const [fabPos, setFabPos] = useState<KapiuaraFabPlacement>("br");

  const close = () => {
    setOpen(false);
    grow.clear();
  };

  return (
    <DemoPage
      title="Crecer desde el botón"
      subtitle="El modal y el speed-dial nacen del elemento que los abre (container-transform liviano)."
    >
      <DemoCard title="KapiuaraModal con growFrom">
        <div className="kapiuara-cluster">
          <KapiuaraSegmented items={MODES} value={mode} onChange={setMode} aria-label="Modo de apertura" />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          {["Izquierda", "Centro", "Derecha"].map((name) => (
            <KapiuaraButton
              key={name}
              variant="primary"
              onClick={(e) => {
                grow.capture(e);
                setOpen(true);
              }}
            >
              Abrir ({name})
            </KapiuaraButton>
          ))}
        </div>
        <span className="kapiuara-muted">
          Hacé scroll o cambiá el tamaño de la ventana y probá de nuevo: el origen se mide en cada click. Con
          &ldquo;prefiere menos movimiento&rdquo; activo no hay animación de escala.
        </span>
      </DemoCard>

      {open && (
        <KapiuaraModal
          open
          title="Modal que crece"
          subtitle={mode === "on" ? "Nació del botón que clickeaste" : "Animación estándar"}
          size="sm"
          onClose={close}
          growFrom={mode === "on" ? grow.origin : null}
          footer={
            <KapiuaraButton variant="primary" onClick={close}>
              Listo
            </KapiuaraButton>
          }
        >
          <p className="demo-doc">
            La tarjeta usa el centro del botón como <code>transform-origin</code>, acotado a su propio tamaño.
          </p>
        </KapiuaraModal>
      )}

      <DemoCard title="KapiuaraFab: speed-dial">
        <div className="kapiuara-cluster">
          <KapiuaraSegmented items={PLACEMENTS} value={fabPos} onChange={setFabPos} aria-label="Posición" />
        </div>
        <span className="kapiuara-muted">
          Abrí el FAB: las acciones crecen desde el botón principal, según el rincón elegido.
        </span>
      </DemoCard>

      <KapiuaraFab
        key={fabPos}
        position={fabPos}
        label="Acciones"
        actions={[
          { label: "Editar", icon: <Pencil size={18} /> },
          { label: "Copiar", icon: <Copy size={18} /> },
          { label: "Compartir", icon: <Share2 size={18} /> }
        ]}
      />
    </DemoPage>
  );
};
