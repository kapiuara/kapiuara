import { useMemo, useState } from "react";
import { Copy, Pencil, Share2 } from "lucide-react";
import { CapyButton } from "@capy/ui";
import { CapySegmented, type CapySegmentedItem } from "../../src/components/inputs/CapySegmented";
// Imports directos hasta que el barrel de feedback exporte estos componentes.
import { CapyAlert, type CapyAlertVariant } from "../../src/components/feedback/CapyAlert";
import { CapyFab, type CapyFabPlacement } from "../../src/components/feedback/CapyFab";
import { CapyCountdown } from "../../src/components/feedback/CapyCountdown";
import { CapySkeleton } from "../../src/components/feedback/CapySkeleton";
import { CapyToastContainer } from "../../src/components/feedback/CapyToastContainer";
import { CapyTour, useCapyTour } from "../../src/components/feedback/CapyTour";
import { capyToast } from "../../src/components/feedback/toastStore";
import type { TourStep } from "../../src/components/feedback/tourLogic";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const ALERTS: { variant: CapyAlertVariant; title: string; msg: string }[] = [
  { variant: "info", title: "Información", msg: "Los cambios se aplican al guardar." },
  { variant: "success", title: "Listo", msg: "La inscripción se registró correctamente." },
  { variant: "warning", title: "Atención", msg: "Faltan documentos por presentar." },
  { variant: "danger", title: "Error", msg: "No se pudo completar la operación." }
];

type FabMode = "single" | "dial";
type FabDrag = "draggable" | "fixed";

const FAB_POSITIONS: CapySegmentedItem<CapyFabPlacement>[] = [
  { id: "br", label: "Abajo der." },
  { id: "bl", label: "Abajo izq." },
  { id: "tr", label: "Arriba der." },
  { id: "tl", label: "Arriba izq." }
];
const FAB_DRAG: CapySegmentedItem<FabDrag>[] = [
  { id: "draggable", label: "Draggable" },
  { id: "fixed", label: "Fijo" }
];
const FAB_MODES: CapySegmentedItem<FabMode>[] = [
  { id: "single", label: "Botón único" },
  { id: "dial", label: "Speed-dial" }
];

/** Toasts (disparadores globales) y alertas inline, cada uno en su card. */
export const ToastsAlertsDemo = () => (
  <DemoPage title="Toasts y alertas" subtitle="Notificaciones efímeras (toast) y banners inline (alert).">
    <CapyToastContainer />
    <DemoCard title="Toasts">
      <div className="capy-cluster">
        <CapyButton variant="success" onClick={() => capyToast.success("Guardado")}>
          success
        </CapyButton>
        <CapyButton variant="danger" onClick={() => capyToast.error("Algo falló")}>
          error
        </CapyButton>
        <CapyButton variant="info" onClick={() => capyToast.info("Dato útil")}>
          info
        </CapyButton>
        <CapyButton variant="warning" onClick={() => capyToast.warning("Revisá los datos", 4000)}>
          warning
        </CapyButton>
        <CapyButton
          onClick={() =>
            capyToast.success("Trámite creado", {
              action: { label: "Ver trámite", onClick: () => capyToast.info("Abrirías el trámite") }
            })
          }
        >
          con acción
        </CapyButton>
      </div>
      <span className="capy-muted">
        Se disparan desde cualquier lado con <code>capyToast</code> y se apilan en una esquina. Con{" "}
        <code>{"{ action: { label, onClick } }"}</code> suman un botón que ejecuta la acción y cierra el
        toast.
      </span>
    </DemoCard>

    <DemoCard title="Alertas">
      <div className="capy-stack">
        {ALERTS.map((a) => (
          <CapyAlert
            key={a.variant}
            variant={a.variant}
            title={a.title}
            action={<CapyButton size="sm">Ver</CapyButton>}
          >
            {a.msg}
          </CapyAlert>
        ))}
      </div>
    </DemoCard>
  </DemoPage>
);

/** Placeholders de carga. */
export const SkeletonDemo = () => (
  <DemoPage title="Skeleton" subtitle="Placeholders animados mientras llega el contenido.">
    <DemoCard title="Formas">
      <div className="capy-stack">
        <CapySkeleton width="60%" height={16} />
        <CapySkeleton height={36} radius={11} />
        <CapySkeleton width={48} height={48} radius={999} />
      </div>
      <span className="capy-muted">
        Ajustá <code>width</code>, <code>height</code> y <code>radius</code> para calcar la pieza que
        reemplaza.
      </span>
    </DemoCard>
  </DemoPage>
);

/** Cuenta regresiva en vivo con tono por umbral. */
export const CountdownDemo = () => {
  // Targets relative to mount time so the three states are always demonstrable.
  const countdowns = useMemo(() => {
    const now = Date.now();
    return {
      far: now + 3 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000,
      near: now + 2 * 60 * 1000 + 15 * 1000,
      overdue: now - 90 * 60 * 1000
    };
  }, []);

  return (
    <DemoPage
      title="Cuenta regresiva"
      subtitle="Chip que tictaquea solo y cambia de tono según cuánto falta."
    >
      <DemoCard title="Estados por umbral">
        <div className="capy-cluster">
          <CapyCountdown to={countdowns.far} prefix="Cierra en" />
          <CapyCountdown to={countdowns.near} prefix="Cierra en" />
          <CapyCountdown to={countdowns.overdue} prefix="Cierra en" />
          <CapyCountdown
            to={countdowns.near}
            prefix="Inscripción"
            tones={{ near: "danger" }}
            nearThresholdMs={5 * 60 * 1000}
            detail="Umbral de 5 minutos con tono personalizado"
            badgeTone="solid"
            size="sm"
          />
        </div>
        <span className="capy-muted">
          Lejos (más de 24 h) usa tono info, cerca usa warning y vencido usa danger. Con <code>tones</code> y{" "}
          <code>nearThresholdMs</code> se ajustan los colores y el umbral; pasá el mouse para ver el detalle.
        </span>
      </DemoCard>
    </DemoPage>
  );
};

/** Botón flotante: posición, arrastre y speed-dial. */
export const FabDemo = () => {
  const [fabPos, setFabPos] = useState<CapyFabPlacement>("br");
  const [fabDrag, setFabDrag] = useState<FabDrag>("draggable");
  const [fabMode, setFabMode] = useState<FabMode>("dial");

  return (
    <DemoPage
      title="Flotantes (FAB)"
      subtitle="Botón de acción flotante con posición, arrastre y speed-dial."
    >
      <CapyToastContainer />
      <DemoCard title="Controles">
        <div className="capy-stack">
          <div className="capy-cluster">
            <CapySegmented items={FAB_POSITIONS} value={fabPos} onChange={setFabPos} aria-label="Posición" />
            <CapySegmented items={FAB_DRAG} value={fabDrag} onChange={setFabDrag} aria-label="Arrastre" />
            <CapySegmented items={FAB_MODES} value={fabMode} onChange={setFabMode} aria-label="Modo" />
          </div>
          <span className="capy-muted">
            El FAB aparece en la esquina elegida. <code>position</code> (br, bl, tr, tl) y{" "}
            <code>draggable</code> son props simples. Con Draggable podés moverlo, siempre dentro de la
            pantalla; en modo Fijo no se arrastra.
          </span>
          <span className="capy-muted">
            Botón único: sin <code>actions</code>, ejecuta <code>onClick</code>. Speed-dial: al pasar{" "}
            <code>actions</code>, tocá el + para desplegar las acciones (se cierra con Escape o al hacer click
            afuera).
          </span>
        </div>
      </DemoCard>

      <CapyFab
        key={`${fabPos}-${fabDrag}-${fabMode}`}
        position={fabPos}
        draggable={fabDrag === "draggable"}
        label="Acciones"
        onClick={() => capyToast.info("Botón único")}
        actions={
          fabMode === "dial"
            ? [
                { label: "Editar", icon: <Pencil size={18} />, onClick: () => capyToast.info("Editar") },
                { label: "Copiar", icon: <Copy size={18} />, onClick: () => capyToast.info("Copiar") },
                { label: "Compartir", icon: <Share2 size={18} />, onClick: () => capyToast.info("Compartir") }
              ]
            : undefined
        }
      />
    </DemoPage>
  );
};

/** Tour guiado paso a paso; los selectores inexistentes se saltean. */
export const TourDemo = () => {
  const tour = useCapyTour();
  const steps = useMemo<TourStep[]>(
    () => [
      { element: "#tour-a", title: "Primer punto", description: "El tour resalta este bloque y lo explica." },
      { element: "#tour-b", title: "Segundo punto", description: "Avanzá con el botón o las flechas." },
      { element: "#tour-missing", title: "Este se saltea", description: "El selector no existe en el DOM." }
    ],
    []
  );

  return (
    <DemoPage
      title="Tour guiado"
      subtitle="Recorrido paso a paso que resalta elementos reales de la pantalla."
    >
      <CapyTour steps={steps} open={tour.open} onClose={tour.close} />
      <DemoCard title="Recorrido">
        <div className="capy-cluster">
          <CapyButton variant="primary" onClick={tour.start}>
            Iniciar tour
          </CapyButton>
        </div>
        <div className="capy-cluster" style={{ marginTop: 12 }}>
          <span id="tour-a" className="capy-chip">
            Punto A
          </span>
          <span id="tour-b" className="capy-chip">
            Punto B
          </span>
        </div>
        <span className="capy-muted">
          Cada paso apunta a un selector. Si el elemento no existe (como el tercer paso), el tour lo salta sin
          romperse.
        </span>
      </DemoCard>
    </DemoPage>
  );
};
