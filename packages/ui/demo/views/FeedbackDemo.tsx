import { useMemo, useState } from "react";
import { Copy, Pencil, Share2 } from "lucide-react";
import { KapiuaraButton } from "@kapiuara/ui";
import { KapiuaraSegmented, type KapiuaraSegmentedItem } from "../../src/components/inputs/KapiuaraSegmented";
// Imports directos hasta que el barrel de feedback exporte estos componentes.
import { KapiuaraAlert, type KapiuaraAlertVariant } from "../../src/components/feedback/KapiuaraAlert";
import { KapiuaraFab, type KapiuaraFabPlacement } from "../../src/components/feedback/KapiuaraFab";
import { KapiuaraCountdown } from "../../src/components/feedback/KapiuaraCountdown";
import { KapiuaraSkeleton } from "../../src/components/feedback/KapiuaraSkeleton";
import { KapiuaraToastContainer } from "../../src/components/feedback/KapiuaraToastContainer";
import { KapiuaraTour, useKapiuaraTour } from "../../src/components/feedback/KapiuaraTour";
import { kapiuaraToast } from "../../src/components/feedback/toastStore";
import type { TourStep } from "../../src/components/feedback/tourLogic";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const ALERTS: { variant: KapiuaraAlertVariant; title: string; msg: string }[] = [
  { variant: "info", title: "Información", msg: "Los cambios se aplican al guardar." },
  { variant: "success", title: "Listo", msg: "La inscripción se registró correctamente." },
  { variant: "warning", title: "Atención", msg: "Faltan documentos por presentar." },
  { variant: "danger", title: "Error", msg: "No se pudo completar la operación." }
];

type FabMode = "single" | "dial";
type FabDrag = "draggable" | "fixed";

const FAB_POSITIONS: KapiuaraSegmentedItem<KapiuaraFabPlacement>[] = [
  { id: "br", label: "Abajo der." },
  { id: "bl", label: "Abajo izq." },
  { id: "tr", label: "Arriba der." },
  { id: "tl", label: "Arriba izq." }
];
const FAB_DRAG: KapiuaraSegmentedItem<FabDrag>[] = [
  { id: "draggable", label: "Draggable" },
  { id: "fixed", label: "Fijo" }
];
const FAB_MODES: KapiuaraSegmentedItem<FabMode>[] = [
  { id: "single", label: "Botón único" },
  { id: "dial", label: "Speed-dial" }
];

/** Toasts (disparadores globales) y alertas inline, cada uno en su card. */
export const ToastsAlertsDemo = () => (
  <DemoPage title="Toasts y alertas" subtitle="Notificaciones efímeras (toast) y banners inline (alert).">
    <KapiuaraToastContainer />
    <DemoCard title="Toasts">
      <div className="kapiuara-cluster">
        <KapiuaraButton variant="success" onClick={() => kapiuaraToast.success("Guardado")}>
          success
        </KapiuaraButton>
        <KapiuaraButton variant="danger" onClick={() => kapiuaraToast.error("Algo falló")}>
          error
        </KapiuaraButton>
        <KapiuaraButton variant="info" onClick={() => kapiuaraToast.info("Dato útil")}>
          info
        </KapiuaraButton>
        <KapiuaraButton variant="warning" onClick={() => kapiuaraToast.warning("Revisá los datos", 4000)}>
          warning
        </KapiuaraButton>
        <KapiuaraButton
          onClick={() =>
            kapiuaraToast.success("Trámite creado", {
              action: { label: "Ver trámite", onClick: () => kapiuaraToast.info("Abrirías el trámite") }
            })
          }
        >
          con acción
        </KapiuaraButton>
      </div>
      <span className="kapiuara-muted">
        Se disparan desde cualquier lado con <code>kapiuaraToast</code> y se apilan en una esquina. Con{" "}
        <code>{"{ action: { label, onClick } }"}</code> suman un botón que ejecuta la acción y cierra el
        toast.
      </span>
    </DemoCard>

    <DemoCard title="Alertas">
      <div className="kapiuara-stack">
        {ALERTS.map((a) => (
          <KapiuaraAlert
            key={a.variant}
            variant={a.variant}
            title={a.title}
            action={<KapiuaraButton size="sm">Ver</KapiuaraButton>}
          >
            {a.msg}
          </KapiuaraAlert>
        ))}
      </div>
    </DemoCard>
  </DemoPage>
);

/** Placeholders de carga. */
export const SkeletonDemo = () => (
  <DemoPage title="Skeleton" subtitle="Placeholders animados mientras llega el contenido.">
    <DemoCard title="Formas">
      <div className="kapiuara-stack">
        <KapiuaraSkeleton width="60%" height={16} />
        <KapiuaraSkeleton height={36} radius={11} />
        <KapiuaraSkeleton width={48} height={48} radius={999} />
      </div>
      <span className="kapiuara-muted">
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
        <div className="kapiuara-cluster">
          <KapiuaraCountdown to={countdowns.far} prefix="Cierra en" />
          <KapiuaraCountdown to={countdowns.near} prefix="Cierra en" />
          <KapiuaraCountdown to={countdowns.overdue} prefix="Cierra en" />
          <KapiuaraCountdown
            to={countdowns.near}
            prefix="Inscripción"
            tones={{ near: "danger" }}
            nearThresholdMs={5 * 60 * 1000}
            detail="Umbral de 5 minutos con tono personalizado"
            badgeTone="solid"
            size="sm"
          />
        </div>
        <span className="kapiuara-muted">
          Lejos (más de 24 h) usa tono info, cerca usa warning y vencido usa danger. Con <code>tones</code> y{" "}
          <code>nearThresholdMs</code> se ajustan los colores y el umbral; pasá el mouse para ver el detalle.
        </span>
      </DemoCard>
    </DemoPage>
  );
};

/** Botón flotante: posición, arrastre y speed-dial. */
export const FabDemo = () => {
  const [fabPos, setFabPos] = useState<KapiuaraFabPlacement>("br");
  const [fabDrag, setFabDrag] = useState<FabDrag>("draggable");
  const [fabMode, setFabMode] = useState<FabMode>("dial");

  return (
    <DemoPage
      title="Flotantes (FAB)"
      subtitle="Botón de acción flotante con posición, arrastre y speed-dial."
    >
      <KapiuaraToastContainer />
      <DemoCard title="Controles">
        <div className="kapiuara-stack">
          <div className="kapiuara-cluster">
            <KapiuaraSegmented
              items={FAB_POSITIONS}
              value={fabPos}
              onChange={setFabPos}
              aria-label="Posición"
            />
            <KapiuaraSegmented items={FAB_DRAG} value={fabDrag} onChange={setFabDrag} aria-label="Arrastre" />
            <KapiuaraSegmented items={FAB_MODES} value={fabMode} onChange={setFabMode} aria-label="Modo" />
          </div>
          <span className="kapiuara-muted">
            El FAB aparece en la esquina elegida. <code>position</code> (br, bl, tr, tl) y{" "}
            <code>draggable</code> son props simples. Con Draggable podés moverlo, siempre dentro de la
            pantalla; en modo Fijo no se arrastra.
          </span>
          <span className="kapiuara-muted">
            Botón único: sin <code>actions</code>, ejecuta <code>onClick</code>. Speed-dial: al pasar{" "}
            <code>actions</code>, tocá el + para desplegar las acciones (se cierra con Escape o al hacer click
            afuera).
          </span>
        </div>
      </DemoCard>

      <KapiuaraFab
        key={`${fabPos}-${fabDrag}-${fabMode}`}
        position={fabPos}
        draggable={fabDrag === "draggable"}
        label="Acciones"
        onClick={() => kapiuaraToast.info("Botón único")}
        actions={
          fabMode === "dial"
            ? [
                { label: "Editar", icon: <Pencil size={18} />, onClick: () => kapiuaraToast.info("Editar") },
                { label: "Copiar", icon: <Copy size={18} />, onClick: () => kapiuaraToast.info("Copiar") },
                {
                  label: "Compartir",
                  icon: <Share2 size={18} />,
                  onClick: () => kapiuaraToast.info("Compartir")
                }
              ]
            : undefined
        }
      />
    </DemoPage>
  );
};

/** Tour guiado paso a paso; los selectores inexistentes se saltean. */
export const TourDemo = () => {
  const tour = useKapiuaraTour();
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
      <KapiuaraTour steps={steps} open={tour.open} onClose={tour.close} />
      <DemoCard title="Recorrido">
        <div className="kapiuara-cluster">
          <KapiuaraButton variant="primary" onClick={tour.start}>
            Iniciar tour
          </KapiuaraButton>
        </div>
        <div className="kapiuara-cluster" style={{ marginTop: 12 }}>
          <span id="tour-a" className="kapiuara-chip">
            Punto A
          </span>
          <span id="tour-b" className="kapiuara-chip">
            Punto B
          </span>
        </div>
        <span className="kapiuara-muted">
          Cada paso apunta a un selector. Si el elemento no existe (como el tercer paso), el tour lo salta sin
          romperse.
        </span>
      </DemoCard>
    </DemoPage>
  );
};
