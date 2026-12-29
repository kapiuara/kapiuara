import { useMemo, useState } from "react";
import { Copy, Pencil, Share2 } from "lucide-react";
import { KapiButton, KapiDescriptionList, KapiGrid, KapiModal, KapiPagination, KapiStat } from "@kapiuara/ui";
import { KapiSegmented, type KapiSegmentedItem } from "../../src/components/inputs/KapiSegmented";
// Imports directos hasta que el barrel de feedback exporte estos componentes.
import { KapiAlert, type KapiAlertTone } from "../../src/components/feedback/KapiAlert";
import { KapiFab, type KapiFabPlacement } from "../../src/components/feedback/KapiFab";
import { KapiCountdown } from "../../src/components/feedback/KapiCountdown";
import { KapiFormSkeleton } from "../../src/components/feedback/KapiFormSkeleton";
import { KapiSkeleton } from "../../src/components/feedback/KapiSkeleton";
import { KapiToastContainer } from "../../src/components/feedback/KapiToastContainer";
import { KapiTour, useKapiTour } from "../../src/components/feedback/KapiTour";
import { kapiToast } from "../../src/components/feedback/toastStore";
import type { TourStep } from "../../src/components/feedback/tourLogic";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const ALERTS: { tone: KapiAlertTone; title: string; msg: string }[] = [
  { tone: "info", title: "Información", msg: "Los cambios se aplican al guardar." },
  { tone: "success", title: "Listo", msg: "La inscripción se registró correctamente." },
  { tone: "warning", title: "Atención", msg: "Faltan documentos por presentar." },
  { tone: "danger", title: "Error", msg: "No se pudo completar la operación." },
  { tone: "neutral", title: "Nota", msg: "El plazo se cuenta en días hábiles." }
];

type FabMode = "single" | "dial";
type FabDrag = "draggable" | "fixed";

const FAB_POSITIONS: KapiSegmentedItem<KapiFabPlacement>[] = [
  { id: "br", label: "Abajo der." },
  { id: "bl", label: "Abajo izq." },
  { id: "tr", label: "Arriba der." },
  { id: "tl", label: "Arriba izq." }
];
const FAB_DRAG: KapiSegmentedItem<FabDrag>[] = [
  { id: "draggable", label: "Draggable" },
  { id: "fixed", label: "Fijo" }
];
const FAB_MODES: KapiSegmentedItem<FabMode>[] = [
  { id: "single", label: "Botón único" },
  { id: "dial", label: "Speed-dial" }
];

/** Un toast disparado DESDE un modal abierto: tiene que verse encima y su acción, clickearse. */
const ToastFromModal = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <KapiButton onClick={() => setOpen(true)}>toast desde un modal</KapiButton>
      <KapiModal open={open} title="Editar trámite" size="sm" onClose={() => setOpen(false)}>
        <div className="kapi-stack">
          <span>El aviso aparece arriba del modal y su acción sigue siendo clickeable.</span>
          <KapiButton
            tone="success"
            onClick={() =>
              kapiToast.success("Guardado", {
                action: { label: "Deshacer", onClick: () => kapiToast.info("Cambio deshecho") }
              })
            }
          >
            Guardar
          </KapiButton>
        </div>
      </KapiModal>
    </>
  );
};

/** Promesa de ejemplo: resuelve con `value` (o rechaza con `error`) después de `ms`. */
const wait = <T,>(ms: number, value: T, error?: Error): Promise<T> =>
  new Promise((resolve, reject) => setTimeout(() => (error ? reject(error) : resolve(value)), ms));

/** Toasts (disparadores globales) y alertas inline, cada uno en su card. */

/** Aviso descartable (`onClose`) sin ícono (`icon={false}`); «Mostrar de nuevo» lo vuelve a poner. */
const DismissibleAlert = () => {
  const [shown, setShown] = useState(true);
  return shown ? (
    <KapiAlert tone="info" icon={false} title="Aviso descartable" onClose={() => setShown(false)}>
      Con <code>onClose</code> aparece la X; <code>icon={"{false}"}</code> oculta el ícono del tono.
    </KapiAlert>
  ) : (
    <KapiButton size="sm" variant="outline" onClick={() => setShown(true)}>
      Mostrar de nuevo
    </KapiButton>
  );
};

export const ToastsAlertsDemo = () => (
  <DemoPage title="Toasts y alertas" subtitle="Notificaciones efímeras (toast) y banners inline (alert).">
    <DemoCard title="Alerta con titleAs · el título es un encabezado">
      <KapiAlert tone="warning" title="Inscripción cerrada" titleAs="h3">
        La inscripción a exámenes cerró el viernes. Escribe a la secretaría si necesitas una excepción.
      </KapiAlert>
    </DemoCard>
    <DemoCard title="Alerta con acción · en un aviso angosto la acción baja bajo el texto">
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr) minmax(0, 360px)" }}>
        {[0, 1].map((i) => (
          <KapiAlert
            key={i}
            tone="info"
            title="Hay libros de actas sin cerrar"
            action={
              <KapiButton size="sm" variant="tonal">
                Ver libros
              </KapiButton>
            }
          >
            Ciérralos antes de abrir el turno siguiente.
          </KapiAlert>
        ))}
      </div>
    </DemoCard>
    <KapiToastContainer />
    <DemoCard title="Toasts">
      <div className="kapi-cluster">
        <KapiButton tone="success" onClick={() => kapiToast.success("Guardado")}>
          success
        </KapiButton>
        <KapiButton tone="danger" onClick={() => kapiToast.danger("Algo falló")}>
          error
        </KapiButton>
        <KapiButton tone="info" onClick={() => kapiToast.info("Dato útil")}>
          info
        </KapiButton>
        <KapiButton tone="warning" onClick={() => kapiToast.warning("Revisa los datos", 4000)}>
          warning
        </KapiButton>
        <KapiButton
          onClick={() =>
            kapiToast.success("Trámite creado", {
              action: { label: "Ver trámite", onClick: () => kapiToast.info("Abrirías el trámite") }
            })
          }
        >
          con acción
        </KapiButton>
        <ToastFromModal />
      </div>
      <span className="kapi-muted">
        Se disparan desde cualquier lado con <code>kapiToast</code> y se apilan en una esquina. Con{" "}
        <code>{"{ action: { label, onClick } }"}</code> suman un botón que ejecuta la acción y cierra el
        toast. Con un modal abierto, la pila se muda adentro del modal de arriba y queda encima.
      </span>
    </DemoCard>

    <DemoCard title="Toasts: forma objeto, persistente, update y promise">
      <div className="kapi-cluster">
        <KapiButton
          onClick={() =>
            kapiToast.show({
              tone: "warning",
              title: "Sesión por vencer",
              description: "Guarda los cambios antes de 5 minutos."
            })
          }
        >
          título y descripción
        </KapiButton>
        <KapiButton onClick={() => kapiToast.info("Queda hasta que lo cierres", { duration: null })}>
          persistente
        </KapiButton>
        <KapiButton
          onClick={() => {
            const id = kapiToast.info("Sincronizando legajos…", { duration: null });
            setTimeout(
              () => kapiToast.update(id, { tone: "success", title: "Legajos al día", duration: 3000 }),
              1500
            );
          }}
        >
          update
        </KapiButton>
        <KapiButton
          onClick={() =>
            void kapiToast.promise(wait(1500, 12), {
              loading: "Exportando…",
              success: (n) => ({ title: "Exportado", description: `${n} filas` }),
              error: "No se pudo exportar"
            })
          }
        >
          promise
        </KapiButton>
        <KapiButton
          tone="danger"
          onClick={() =>
            kapiToast
              .promise(wait(1500, 0, new Error("Sin conexión")), {
                loading: "Enviando…",
                success: "Enviado",
                error: (e) => ({ title: "No se pudo enviar", description: (e as Error).message })
              })
              .catch(() => {})
          }
        >
          promise con error
        </KapiButton>
      </div>
      <span className="kapi-muted">
        <code>kapiToast.show</code> y los atajos aceptan <code>{"{ title, description }"}</code>;{" "}
        <code>duration: null</code> lo deja hasta que se cierra; <code>update(id, …)</code> lo cambia y{" "}
        <code>promise</code> muestra la carga y después el resultado. Con el puntero encima o el foco adentro,
        el tiempo se pausa.
      </span>
    </DemoCard>

    <DemoCard title="Alertas">
      <div className="kapi-stack">
        {ALERTS.map((a) => (
          <KapiAlert
            key={a.tone}
            tone={a.tone}
            title={a.title}
            action={<KapiButton size="sm">Ver</KapiButton>}
          >
            {a.msg}
          </KapiAlert>
        ))}
        <DismissibleAlert />
      </div>
    </DemoCard>
  </DemoPage>
);

/** Placeholders de carga. */
export const SkeletonDemo = () => (
  <DemoPage title="Skeleton" subtitle="Placeholders animados mientras llega el contenido.">
    <DemoCard title="Formas">
      <div className="kapi-stack">
        <KapiSkeleton width="60%" height={16} />
        <KapiSkeleton height={36} radius={11} />
        <KapiSkeleton width={48} height={48} radius={999} />
      </div>
      <span className="kapi-muted">
        Ajusta <code>width</code>, <code>height</code> y <code>radius</code> para calcar la pieza que
        reemplaza.
      </span>
    </DemoCard>
    <DemoCard title="Cifras y datos: loading">
      <KapiGrid min="xs">
        <KapiStat label="Inscriptos" value="1.240" note="+12 esta semana" />
        <KapiStat label="Inscriptos" value={null} note="" loading />
      </KapiGrid>
      <KapiDescriptionList
        columns={3}
        loading
        items={[
          { label: "Carrera", value: null },
          { label: "Plan", value: null },
          { label: "Ingreso", value: null }
        ]}
      />
      <KapiPagination page={1} pageSize={25} total={0} loading onPageChange={() => {}} />
    </DemoCard>
    <DemoCard title="Formulario: KapiFormSkeleton">
      <KapiFormSkeleton fields={4} cols={2} />
    </DemoCard>
    <DemoCard title="KapiGrid stale: lo que hay queda, atenuado, mientras llega lo nuevo">
      <KapiGrid min="xs" stale>
        <KapiStat label="Mesas" value="18" />
        <KapiStat label="Actas" value="7" />
      </KapiGrid>
    </DemoCard>
  </DemoPage>
);

/** Cuenta regresiva en vivo con tono por umbral. */
export const CountdownDemo = () => {
  // Reloj FIJO, no `Date.now()`: con el reloj real cada corrida de la regresión visual fotografía
  // un número distinto de segundos y la baseline se mueve sola. Los tres estados se arman como
  // desplazamientos de ese instante, así siguen siendo demostrables.
  const AHORA = Date.UTC(2026, 2, 10, 12, 0, 0);
  const countdowns = useMemo(
    () => ({
      far: AHORA + 3 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000,
      near: AHORA + 2 * 60 * 1000 + 15 * 1000,
      overdue: AHORA - 90 * 60 * 1000
    }),
    [AHORA]
  );

  return (
    <DemoPage
      title="Cuenta regresiva"
      subtitle="Chip que tictaquea solo y cambia de tono según cuánto falta."
    >
      <DemoCard title="Estados por umbral">
        <div className="kapi-cluster">
          <KapiCountdown to={countdowns.far} now={AHORA} prefix="Cierra en" />
          <KapiCountdown to={countdowns.near} now={AHORA} prefix="Cierra en" />
          <KapiCountdown to={countdowns.overdue} now={AHORA} prefix="Cierra en" />
          <KapiCountdown
            to={countdowns.near}
            now={AHORA}
            prefix="Inscripción"
            tones={{ near: "danger" }}
            nearThresholdMs={5 * 60 * 1000}
            detail="Umbral de 5 minutos con tono personalizado"
            badgeVariant="solid"
            size="sm"
          />
        </div>
        <span className="kapi-muted">
          Lejos (más de 24 h) usa tono info, cerca usa warning y vencido usa danger. Con <code>tones</code> y{" "}
          <code>nearThresholdMs</code> se ajustan los colores y el umbral; pasa el mouse para ver el detalle.
        </span>
      </DemoCard>
    </DemoPage>
  );
};

/** Botón flotante: posición, arrastre y speed-dial. */
export const FabDemo = () => {
  const [fabPos, setFabPos] = useState<KapiFabPlacement>("br");
  const [fabDrag, setFabDrag] = useState<FabDrag>("draggable");
  const [fabMode, setFabMode] = useState<FabMode>("dial");

  return (
    <DemoPage
      title="Flotantes (FAB)"
      subtitle="Botón de acción flotante con posición, arrastre y speed-dial."
    >
      <KapiToastContainer />
      <DemoCard title="Controles">
        <div className="kapi-stack">
          <div className="kapi-cluster">
            <KapiSegmented items={FAB_POSITIONS} value={fabPos} onChange={setFabPos} aria-label="Posición" />
            <KapiSegmented items={FAB_DRAG} value={fabDrag} onChange={setFabDrag} aria-label="Arrastre" />
            <KapiSegmented items={FAB_MODES} value={fabMode} onChange={setFabMode} aria-label="Modo" />
          </div>
          <span className="kapi-muted">
            El FAB aparece en la esquina elegida. <code>position</code> (br, bl, tr, tl) y{" "}
            <code>draggable</code> son props simples. Con Draggable puedes moverlo, siempre dentro de la
            pantalla; en modo Fijo no se arrastra.
          </span>
          <span className="kapi-muted">
            Botón único: sin <code>actions</code>, ejecuta <code>onClick</code>. Speed-dial: al pasar{" "}
            <code>actions</code>, toca el + para desplegar las acciones (se cierra con Escape o al hacer click
            afuera).
          </span>
        </div>
      </DemoCard>

      <KapiFab
        key={`${fabPos}-${fabDrag}-${fabMode}`}
        position={fabPos}
        draggable={fabDrag === "draggable"}
        label="Acciones"
        onClick={() => kapiToast.info("Botón único")}
        actions={
          fabMode === "dial"
            ? [
                { label: "Editar", icon: <Pencil size={18} />, onClick: () => kapiToast.info("Editar") },
                { label: "Copiar", icon: <Copy size={18} />, onClick: () => kapiToast.info("Copiar") },
                {
                  label: "Compartir",
                  icon: <Share2 size={18} />,
                  onClick: () => kapiToast.info("Compartir")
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
  const tour = useKapiTour();
  const steps = useMemo<TourStep[]>(
    () => [
      { element: "#tour-a", title: "Primer punto", description: "El tour resalta este bloque y lo explica." },
      { element: "#tour-b", title: "Segundo punto", description: "Avanza con el botón o las flechas." },
      { element: "#tour-missing", title: "Este se saltea", description: "El selector no existe en el DOM." }
    ],
    []
  );

  return (
    <DemoPage
      title="Tour guiado"
      subtitle="Recorrido paso a paso que resalta elementos reales de la pantalla."
    >
      <KapiTour steps={steps} open={tour.open} onClose={tour.close} />
      <DemoCard title="Recorrido">
        <div className="kapi-cluster">
          <KapiButton tone="primary" onClick={tour.start}>
            Iniciar tour
          </KapiButton>
        </div>
        <div className="kapi-cluster" style={{ marginTop: 12 }}>
          <span id="tour-a" className="kapi-chip">
            Punto A
          </span>
          <span id="tour-b" className="kapi-chip">
            Punto B
          </span>
        </div>
        <span className="kapi-muted">
          Cada paso apunta a un selector. Si el elemento no existe (como el tercer paso), el tour lo salta sin
          romperse.
        </span>
      </DemoCard>
    </DemoPage>
  );
};
