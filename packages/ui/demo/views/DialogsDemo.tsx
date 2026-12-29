import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  KapiBadge,
  KapiButton,
  KapiSegmented,
  kapiAlertDialog,
  kapiConfirm,
  kapiLoading,
  useUnsavedGuard,
  type KapiSegmentedItem
} from "@kapiuara/ui";
// TODO(ensamblado): cuando overlays/index.ts exporte estos nombres, importar todo desde "@kapiuara/ui".
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiConfirm, type KapiConfirmTone } from "../../src/components/overlays/KapiConfirm";
import { KapiLoading } from "../../src/components/overlays/KapiLoading";
import { originFromRect } from "../../src/components/overlays/dialogUtils";
import { KapiModal, type KapiModalSize } from "../../src/components/overlays/KapiModal";
import { KapiOffcanvas } from "../../src/components/overlays/KapiOffcanvas";
import type { OffcanvasSide } from "../../src/components/overlays/offcanvasSide";
import {
  KapiOffcanvasStack,
  useKapiOffcanvasPanel,
  useKapiOffcanvasStack
} from "../../src/components/overlays/KapiOffcanvasStack";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const LOREM =
  "Contenido de ejemplo. El cuerpo del panel hace scroll por su cuenta; header y footer quedan fijos.";

/** Cuerpo que siempre desborda (en cualquier tamaño): hace aparecer la señal de «sigue más abajo». */
const LongBody = () => (
  <>
    {Array.from({ length: 30 }, (_, i) => (
      <p key={i} className="demo-doc">
        {i + 1}. {LOREM}
      </p>
    ))}
  </>
);

/* ------------------------- paneles encadenados (stack) ------------------------- */

const Level = ({ n }: { n: number }) => {
  const panel = useKapiOffcanvasPanel(); // handle del panel que contiene este componente
  return (
    <>
      <p className="demo-doc">Nivel {panel.level + 1}. Cada panel nuevo empuja al anterior hacia atrás.</p>
      {n < 4 && (
        <KapiButton
          tone="primary"
          onClick={() =>
            panel.push({
              title: `Panel ${n + 1}`,
              subtitle: `Apilado sobre el nivel ${n}`,
              width: 520 - n * 30,
              content: <Level n={n + 1} />,
              footer: <KapiButton onClick={() => panel.close()}>Cerrar este</KapiButton>
            })
          }
        >
          Abrir panel {n + 1}
        </KapiButton>
      )}
      {Array.from({ length: 10 }, (_, i) => (
        <p key={i} className="demo-doc">
          {LOREM}
        </p>
      ))}
    </>
  );
};

const StackButtons = () => {
  const stack = useKapiOffcanvasStack();
  const [dirty, setDirty] = useState(false);
  // beforeClose se captura al hacer push; un ref evita el stale closure y lee el dirty actual.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  return (
    <div className="kapi-cluster">
      <KapiButton
        tone="primary"
        onClick={() =>
          stack.push({ title: "Panel 1", subtitle: "Stack imperativo", content: <Level n={1} /> })
        }
      >
        Abrir stack (hasta 4 niveles)
      </KapiButton>
      <KapiButton
        onClick={() =>
          stack.push({
            title: "Con guarda",
            subtitle: "beforeClose cancela el cierre",
            width: "min(640px, 90vw)",
            beforeClose: () => !dirtyRef.current || window.confirm("Hay cambios sin guardar. ¿Cerrar igual?"),
            content: (
              <KapiButton onClick={() => setDirty((d) => !d)}>
                {dirty ? "Marcar limpio" : "Marcar con cambios"}
              </KapiButton>
            )
          })
        }
      >
        Panel con guarda (ancho string)
      </KapiButton>
      <KapiButton tone="danger" variant="tonal" onClick={stack.closeAll} disabled={stack.size === 0}>
        Cerrar todos ({stack.size})
      </KapiButton>
    </div>
  );
};

/* ------------------------- ancho regulable ------------------------- */

type WidthId = "compact" | "normal" | "wide" | "xwide" | "full";

const WIDTH_OPTIONS: Array<KapiSegmentedItem<WidthId> & { width: number | string }> = [
  { id: "compact", label: "Compacto (420)", width: 420 },
  { id: "normal", label: "Normal (520)", width: 520 },
  { id: "wide", label: "Ancho (760)", width: 760 },
  { id: "xwide", label: "Muy ancho (1100)", width: 1100 },
  { id: "full", label: "Casi pantalla completa", width: "100vw" }
];

const WidthDemo = () => {
  const [open, setOpen] = useState(false);
  const [widthId, setWidthId] = useState<WidthId>("wide");
  const width = WIDTH_OPTIONS.find((o) => o.id === widthId)?.width ?? 520;
  return (
    <>
      <p className="demo-doc">
        La prop <code>width</code> acepta un número (px) o cualquier tamaño CSS (<code>"100vw"</code>,{" "}
        <code>"min(900px, 90vw)"</code>). El panel nunca toca los bordes: siempre deja un margen, y en mobile
        ocupa casi todo el ancho de forma automática.
      </p>
      <div className="kapi-cluster">
        <KapiSegmented
          items={WIDTH_OPTIONS}
          value={widthId}
          onChange={setWidthId}
          aria-label="Ancho del offcanvas"
        />
        <KapiButton tone="primary" onClick={() => setOpen(true)}>
          Abrir con este ancho
        </KapiButton>
      </div>
      <KapiOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Ancho regulable"
        subtitle={`width = ${JSON.stringify(width)}`}
        width={width}
        footer={
          <KapiButton tone="primary" onClick={() => setOpen(false)}>
            Cerrar
          </KapiButton>
        }
      >
        <p className="demo-doc">
          Este panel usa <code>width={`{${JSON.stringify(width)}}`}</code>. Prueba otro ancho y vuelve a
          abrirlo para comparar.
        </p>
        <p className="demo-doc">{LOREM}</p>
      </KapiOffcanvas>
    </>
  );
};

/* ------------------------- lado de apertura ------------------------- */

const SIDE_OPTIONS: Array<KapiSegmentedItem<OffcanvasSide>> = [
  { id: "right", label: "Derecha" },
  { id: "left", label: "Izquierda" },
  { id: "top", label: "Arriba" },
  { id: "bottom", label: "Abajo" }
];

const SideDemo = () => {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<OffcanvasSide>("right");
  const vertical = side === "top" || side === "bottom";
  return (
    <>
      <p className="demo-doc">
        La prop <code>side</code> define desde qué borde se abre el panel. En izquierda y derecha manda{" "}
        <code>width</code>; en arriba y abajo el panel ocupa todo el ancho y manda <code>height</code> (por
        defecto <code>"60vh"</code>).
      </p>
      <div className="kapi-cluster">
        <KapiSegmented
          items={SIDE_OPTIONS}
          value={side}
          onChange={setSide}
          aria-label="Lado de apertura del offcanvas"
        />
        <KapiButton tone="primary" onClick={() => setOpen(true)}>
          Abrir
        </KapiButton>
      </div>
      <KapiOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Lado de apertura"
        subtitle={`side = "${side}"`}
        side={side}
        height="50vh"
        footer={
          <KapiButton tone="primary" onClick={() => setOpen(false)}>
            Cerrar
          </KapiButton>
        }
      >
        <p className="demo-doc">
          {vertical
            ? "Este panel ocupa todo el ancho y se desliza en vertical. Los paneles apilados en arriba o abajo no se empujan entre sí."
            : "Este panel se desliza en horizontal. Si abres otro encima, éste se empuja hacia atrás."}
        </p>
      </KapiOffcanvas>
    </>
  );
};

/* ------------------------- ancho en el celular ------------------------- */

const MobileWidthDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="demo-doc">
        En el celular (≤768px) la tarjeta ocupa todo el ancho por defecto. Con{" "}
        <code>fullWidthBelow={"{false}"}</code> manda <code>width</code> también ahí; <code>"sm"</code> baja
        el corte a 480px.
      </p>
      <KapiButton tone="primary" onClick={() => setOpen(true)}>
        Abrir menú al 80 %
      </KapiButton>
      <KapiOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Menú"
        width="80%"
        fullWidthBelow={false}
      >
        <p className="demo-doc">Al 80 % del ancho, también en el celular.</p>
      </KapiOffcanvas>
    </>
  );
};

/* ------------------------- desglose (offcanvas) ------------------------- */

type Arancel = { id: number; concepto: string; detalle: string; monto: number };

const ARANCELES: Arancel[] = [
  { id: 1, concepto: "Cuota 2026", detalle: "Pago único anual", monto: 18500 },
  { id: 2, concepto: "Cuota 1 de 10", detalle: "Vence el 10/03", monto: 14200 },
  { id: 3, concepto: "Cuota 2 de 10", detalle: "Vence el 10/04", monto: 14200 },
  { id: 4, concepto: "Seguro estudiantil", detalle: "Cobertura anual", monto: 2350 },
  { id: 5, concepto: "Bonificación por pago anticipado", detalle: "-10 % sobre cuotas", monto: -2840 }
];

const money = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  maximumFractionDigits: 0
});

const ARANCEL_COLUMNS: KapiTableColumn<Arancel>[] = [
  { key: "concepto", label: "Concepto", flex: true },
  { key: "detalle", label: "Detalle", width: 190 },
  { key: "monto", label: "Monto", width: 130, align: "end", render: (r) => money.format(r.monto) }
];

const DesgloseDemo = () => {
  const [open, setOpen] = useState(false);
  const [desglose, setDesglose] = useState(false);
  const total = ARANCELES.reduce((acc, r) => acc + r.monto, 0);
  const cerrarTodo = () => {
    setDesglose(false);
    setOpen(false);
  };
  return (
    <>
      <p className="demo-doc">
        Patrón <strong>desglose</strong> (como en Aranceles): un drawer principal que, al tocar
        &quot;Desglose&quot;, abre un panel <strong>compañero pegado al lado</strong> — los dos visibles a la
        vez, sin que uno tape al otro. Es la prop <code>companion</code> de <code>KapiOffcanvas</code>.
      </p>
      <div className="kapi-cluster">
        <KapiButton tone="primary" onClick={() => setOpen(true)}>
          Nuevo movimiento
        </KapiButton>
      </div>
      <KapiOffcanvas
        open={open}
        onClose={cerrarTodo}
        title="Nuevo movimiento de caja"
        subtitle="Recibo N.° 34213"
        width={460}
        footer={
          <>
            <KapiButton onClick={() => setDesglose((d) => !d)}>
              {desglose ? "Ocultar desglose" : "Desglose"}
            </KapiButton>
            <KapiButton tone="primary" onClick={cerrarTodo}>
              Registrar
            </KapiButton>
          </>
        }
        companion={{
          open: desglose,
          onClose: () => setDesglose(false),
          title: "Desglose",
          subtitle: "Recibo N.° 34213",
          width: 480,
          children: (
            <>
              <h4 className="kapi-title">Detalle por concepto</h4>
              <KapiTable columns={ARANCEL_COLUMNS} rows={ARANCELES} card />
              <p className="demo-doc">
                <strong>Total: {money.format(total)}</strong>
              </p>
            </>
          )
        }}
      >
        <h4 className="kapi-title">Resumen</h4>
        <div className="kapi-cluster">
          <KapiBadge tone="primary">{ARANCELES.length} conceptos</KapiBadge>
          <KapiBadge tone="success" dot>
            Bonificación aplicada
          </KapiBadge>
          <KapiBadge tone="warning" dot>
            2 cuotas pendientes
          </KapiBadge>
        </div>
        <p className="demo-doc">
          Toca <strong>Desglose</strong> abajo y el panel compañero entra pegado al costado, los dos a la vez.
        </p>
      </KapiOffcanvas>
    </>
  );
};

/* ------------------------------- modales ------------------------------- */

type ModalChoice = KapiModalSize | "offcanvas";

const MODAL_OPTIONS: Array<KapiSegmentedItem<ModalChoice>> = [
  { id: "sm", label: "Chico" },
  { id: "md", label: "Normal" },
  { id: "lg", label: "Grande" },
  { id: "full", label: "Fullscreen" },
  { id: "offcanvas", label: "Offcanvas" }
];

const ORIGIN_BUTTONS = [
  { id: "left", label: "Desde la izquierda" },
  { id: "center", label: "Desde el centro" },
  { id: "right", label: "Desde la derecha" }
];

const ModalesDemo = () => {
  const [choice, setChoice] = useState<ModalChoice>("md");
  const [open, setOpen] = useState<ModalChoice | null>(null);
  // Origin of the "from the button" modal; null while that variant is closed.
  const [origin, setOrigin] = useState<string | null>(null);
  const [namedOpen, setNamedOpen] = useState(false);
  const close = () => setOpen(null);

  const openFrom = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin(originFromRect(rect, { width: window.innerWidth, height: window.innerHeight }));
  };

  return (
    <>
      <DemoCard title="Modales · tamaños">
        <p className="demo-doc">
          Entra con animación (scale + fade). Se cierra con la X, con Escape o haciendo click afuera. Tamaños:
          chico, normal, grande, fullscreen y offcanvas (drawer lateral).
        </p>
        <div className="kapi-cluster">
          <KapiSegmented
            items={MODAL_OPTIONS}
            value={choice}
            onChange={setChoice}
            aria-label="Tamaño del modal"
          />
          <KapiButton tone="primary" onClick={() => setOpen(choice)}>
            Abrir
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Modales · desde el botón (crece desde la posición del botón)">
        <p className="demo-doc">
          El modal usa como origen de la animación el lugar del botón que lo abrió (izquierda, centro o
          derecha, arriba o abajo), como un &quot;container transform&quot; aplicado a un modal real.
        </p>
        <div className="kapi-cluster" style={{ justifyContent: "space-between", maxWidth: 760 }}>
          {ORIGIN_BUTTONS.map((b) => (
            <KapiButton key={b.id} tone="primary" onClick={openFrom}>
              {b.label}
            </KapiButton>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Modales · sin header, nombrado por el contenido">
        <p className="demo-doc">
          Con <code>hideHeader</code> el diálogo toma su nombre de <code>aria-labelledby</code> (o{" "}
          <code>aria-label</code>), atributos nativos que van directo al <code>&lt;dialog&gt;</code>.
        </p>
        <KapiButton onClick={() => setNamedOpen(true)}>Vista previa del comprobante</KapiButton>
      </DemoCard>
      <KapiModal
        open={namedOpen}
        hideHeader
        size="sm"
        aria-labelledby="demo-named-modal-title"
        onClose={() => setNamedOpen(false)}
      >
        <h3 id="demo-named-modal-title">Comprobante 0001-00045</h3>
        <p className="demo-doc">El lector de pantalla anuncia el diálogo con el título de este contenido.</p>
      </KapiModal>

      {open !== null && open !== "offcanvas" && (
        <KapiModal
          open
          title={`Modal ${MODAL_OPTIONS.find((o) => o.id === open)?.label.toLowerCase()}`}
          subtitle="Header fijo · cuerpo con scroll · footer fijo"
          size={open}
          onClose={close}
          footer={
            <>
              <KapiButton onClick={close}>Cancelar</KapiButton>
              <KapiButton tone="primary" onClick={close}>
                Guardar
              </KapiButton>
            </>
          }
        >
          <LongBody />
          {(open === "lg" || open === "full") && (
            <p className="demo-doc">
              Los modales grandes y fullscreen sirven para flujos densos (una inscripción con muchas materias,
              una grilla de notas).
            </p>
          )}
        </KapiModal>
      )}
      <KapiOffcanvas
        open={open === "offcanvas"}
        onClose={close}
        title="Filtros"
        subtitle="Drawer lateral"
        footer={
          <KapiButton tone="primary" onClick={close}>
            Aplicar
          </KapiButton>
        }
      >
        <LongBody />
      </KapiOffcanvas>
      {origin !== null && (
        <KapiModal
          open
          title="Se abrió desde el botón"
          subtitle={`transform-origin: ${origin}`}
          className="kapi-modal--origin"
          style={{ transformOrigin: origin }}
          onClose={() => setOrigin(null)}
          footer={
            <KapiButton tone="primary" onClick={() => setOrigin(null)}>
              Listo
            </KapiButton>
          }
        >
          <p className="demo-doc">
            El modal crece desde la dirección del botón que lo disparó. Prueba con cada uno de los tres.
          </p>
        </KapiModal>
      )}
    </>
  );
};

/* --------------------------- modal bloqueante --------------------------- */

/**
 * Formulario que no se cierra sin querer: `dismissible={false}` apaga Escape, el click afuera y la X.
 * Solo salen Cancelar (con aviso si hay cambios) y Guardar.
 */
const BlockingModalDemo = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const guard = useUnsavedGuard(name !== "");
  const finish = () => {
    setName("");
    setOpen(false);
  };
  const cancel = async () => {
    if (await guard.confirmLeave()) finish();
  };
  return (
    <DemoCard title="Modales · bloqueante (solo cierran sus botones)">
      <p className="demo-doc">
        Con <code>dismissible=&#123;false&#125;</code> ni Escape ni el click afuera cierran, y no hay X.
        Escribe algo y prueba Cancelar: <code>useUnsavedGuard().confirmLeave()</code> pide confirmación.
      </p>
      <KapiButton onClick={() => setOpen(true)}>Nueva inscripción</KapiButton>
      <KapiModal
        open={open}
        title="Nueva inscripción"
        size="sm"
        dismissible={false}
        onClose={() => void cancel()}
        footer={
          <>
            <KapiButton onClick={() => void cancel()}>Cancelar</KapiButton>
            <KapiButton tone="primary" onClick={finish}>
              Guardar
            </KapiButton>
          </>
        }
      >
        <KapiInput
          aria-label="Nombre"
          placeholder="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </KapiModal>
      <KapiConfirm {...guard.dialogProps} />
    </DemoCard>
  );
};

/* ------------------------------- demo principal ------------------------------- */

const CONFIRMS: KapiConfirmTone[] = ["danger", "warning", "success", "info", "question"];

/* ------------------------- diálogos imperativos (kapiConfirm…) ------------------------- */

const fakeSave = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("Ana Pérez"), 1500));

/** Tarea falsa de 1,2 s que falla la primera vez: muestra el error dentro del diálogo y el reintento. */
const fakeSend = (attempt: number) =>
  new Promise<void>((resolve, reject) =>
    window.setTimeout(
      () => (attempt === 1 ? reject(new Error("El servidor no respondió. Reintenta.")) : resolve()),
      1200
    )
  );

const ImperativeDemo = () => {
  const [last, setLast] = useState("—");
  const attempts = useRef(0);

  const askSend = async () => {
    attempts.current = 0;
    const ok = await kapiConfirm({
      title: "¿Enviar la solicitud?",
      message: "La primera vez falla a propósito: reintenta o cancela.",
      tone: "question",
      onConfirm: () => fakeSend(++attempts.current)
    });
    setLast(ok ? `onConfirm → true (${attempts.current} intentos)` : "onConfirm → false");
  };

  const askDelete = async () => {
    const ok = await kapiConfirm({
      title: "¿Eliminar a Ana?",
      message: "Esta acción no se puede deshacer.",
      tone: "danger"
    });
    setLast(ok ? "kapiConfirm → true" : "kapiConfirm → false");
  };

  const askReason = async () => {
    let outcome = "sin cambios";
    await kapiConfirm({
      title: "¿Rechazar la solicitud?",
      message: "Quien la envió va a leer el motivo.",
      tone: "warning",
      confirmLabel: "Rechazar",
      input: { label: "Motivo", required: true, multiline: true, maxLength: 200 },
      onConfirm: (reason) => {
        outcome = `rechazada: ${reason}`;
      },
      secondaryAction: {
        label: "Devolver",
        onClick: (reason) => {
          outcome = `devuelta: ${reason}`;
        }
      }
    });
    setLast(outcome);
  };

  const notify = async () => {
    await kapiAlertDialog({
      title: "No se pudo guardar",
      message: "Revisa la conexión.",
      tone: "danger",
      acceptLabel: "Entendido"
    });
    setLast("kapiAlertDialog → cerrado");
  };

  const save = async () => {
    const who = await kapiLoading.run(fakeSave, "Guardando cambios…");
    setLast(`kapiLoading.run → ${who}`);
    await kapiAlertDialog({ title: "Guardado", message: `Se guardó a ${who}.`, tone: "success" });
  };

  const queue = () => {
    void kapiAlertDialog({ title: "Primero", tone: "info" });
    void kapiAlertDialog({ title: "Segundo", tone: "warning" });
    setLast("dos avisos en cola");
  };

  return (
    <DemoCard title="Imperativos · kapiConfirm / kapiAlertDialog / kapiLoading">
      <p className="demo-doc">
        Promesas en vez de estado: <code>await kapiConfirm(…)</code> devuelve true/false,{" "}
        <code>kapiAlertDialog</code> se resuelve al cerrar y <code>kapiLoading.run(tarea)</code> cierra la
        capa en el finally. Los muestra un único <code>&lt;KapiDialogHost /&gt;</code>, de a uno y en orden;
        abrir un diálogo cierra las cargas abiertas. Con <code>onConfirm</code> la confirmación espera la
        acción y, si falla, deja el error adentro para reintentar.
      </p>
      <div className="kapi-cluster">
        <KapiButton tone="danger" variant="tonal" onClick={askDelete}>
          kapiConfirm
        </KapiButton>
        <KapiButton onClick={notify}>kapiAlertDialog (danger)</KapiButton>
        <KapiButton tone="primary" onClick={save}>
          kapiLoading.run (1,5 s)
        </KapiButton>
        <KapiButton onClick={queue}>Dos en cola</KapiButton>
        <KapiButton tone="primary" variant="tonal" onClick={askSend}>
          onConfirm async (question)
        </KapiButton>
        <KapiButton onClick={askReason}>Con motivo y segunda acción</KapiButton>
        <KapiBadge>{last}</KapiBadge>
      </div>
    </DemoCard>
  );
};

const TABS: KapiTabItem[] = [
  { id: "apilable", label: "Offcanvas apilable" },
  { id: "avanzado", label: "Offcanvas avanzado" },
  { id: "modales", label: "Modales" },
  { id: "confirmacion", label: "Confirmación y carga" }
];

export const DialogsDemo = () => {
  const [tab, setTab] = useState("apilable");
  const [simpleOpen, setSimpleOpen] = useState(false);
  const [declOpen, setDeclOpen] = useState(false);
  const [declChildOpen, setDeclChildOpen] = useState(false);
  const [confirm, setConfirm] = useState<KapiConfirmTone | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;
    const t = window.setTimeout(() => setLoading(false), 2200);
    return () => window.clearTimeout(t);
  }, [loading]);

  return (
    <DemoPage
      title="Diálogos"
      subtitle="Offcanvas apilable, Modal, Confirm y Loading, todos sobre <dialog> nativo (focus trap, Escape, scroll lock)."
    >
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Tipos de diálogo" />

      {tab === "apilable" && (
        <>
          <KapiOffcanvasStack>
            <DemoCard title="Offcanvas · stack imperativo">
              <StackButtons />
            </DemoCard>
          </KapiOffcanvasStack>

          <DemoCard title="Offcanvas · declarativo / anidado">
            <div className="kapi-cluster">
              <KapiButton onClick={() => setSimpleOpen(true)}>Simple (ancho 400)</KapiButton>
              <KapiButton onClick={() => setDeclOpen(true)}>Con hijo anidado</KapiButton>
            </div>
          </DemoCard>
        </>
      )}

      <KapiOffcanvas
        open={simpleOpen}
        onClose={() => setSimpleOpen(false)}
        title="Filtros"
        subtitle="Panel simple"
        width={400}
        footer={
          <KapiButton tone="primary" onClick={() => setSimpleOpen(false)}>
            Aplicar
          </KapiButton>
        }
      >
        <p className="demo-doc">{LOREM}</p>
      </KapiOffcanvas>

      <KapiOffcanvas
        open={declOpen}
        onClose={() => setDeclOpen(false)}
        title="Detalle"
        subtitle="El hijo se declara dentro del padre"
        pushRatio={0.06}
        pushOffset={20}
      >
        <p className="demo-doc">{LOREM}</p>
        <KapiButton tone="primary" onClick={() => setDeclChildOpen(true)}>
          Abrir hijo
        </KapiButton>
        <KapiOffcanvas open={declChildOpen} onClose={() => setDeclChildOpen(false)} title="Hijo" width={440}>
          <p className="demo-doc">El padre quedó empujado hacia atrás (pushRatio 0.06 / pushOffset 20).</p>
        </KapiOffcanvas>
      </KapiOffcanvas>

      {tab === "avanzado" && (
        <>
          <DemoCard title="Offcanvas · ancho regulable">
            <WidthDemo />
          </DemoCard>
          <DemoCard title="Offcanvas · lado de apertura">
            <SideDemo />
          </DemoCard>
          <DemoCard title="Offcanvas · ancho en el celular">
            <MobileWidthDemo />
          </DemoCard>
          <DemoCard title="Offcanvas · desglose">
            <DesgloseDemo />
          </DemoCard>
        </>
      )}

      {tab === "modales" && (
        <>
          <ModalesDemo />
          <BlockingModalDemo />
        </>
      )}

      {tab === "confirmacion" && (
        <>
          <DemoCard title="Confirm">
            <div className="kapi-cluster">
              {CONFIRMS.map((v) => (
                <KapiButton
                  key={v}
                  tone={v === "danger" ? "danger" : v === "warning" ? "warning" : "success"}
                  variant="tonal"
                  onClick={() => setConfirm(v)}
                >
                  {v}
                </KapiButton>
              ))}
            </div>
          </DemoCard>
          <DemoCard title="Loading">
            <KapiButton onClick={() => setLoading(true)}>Mostrar 2 s</KapiButton>
          </DemoCard>
          <ImperativeDemo />
        </>
      )}

      <KapiConfirm
        open={confirm !== null}
        tone={confirm ?? "danger"}
        title="¿Confirmas la acción?"
        message="Esta acción no se puede deshacer."
        onConfirm={() => setConfirm(null)}
        onClose={() => setConfirm(null)}
      />
      <KapiLoading open={loading} message="Guardando cambios…" />
    </DemoPage>
  );
};
