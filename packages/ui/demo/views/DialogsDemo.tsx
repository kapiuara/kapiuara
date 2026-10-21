import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  CapyBadge,
  CapyButton,
  CapySegmented,
  capyAlert,
  capyConfirm,
  capyLoading,
  type CapySegmentedItem
} from "@capy/ui";
// TODO(ensamblado): cuando overlays/index.ts exporte estos nombres, importar todo desde "@capy/ui".
import { CapyTable, type CapyTableColumn } from "../../src/components/data/CapyTable";
import { CapyConfirm, type CapyConfirmVariant } from "../../src/components/overlays/CapyConfirm";
import { CapyLoading } from "../../src/components/overlays/CapyLoading";
import { originFromRect } from "../../src/components/overlays/dialogUtils";
import { CapyModal, type CapyModalSize } from "../../src/components/overlays/CapyModal";
import { CapyOffcanvas } from "../../src/components/overlays/CapyOffcanvas";
import type { OffcanvasSide } from "../../src/components/overlays/offcanvasSide";
import {
  CapyOffcanvasStack,
  useCapyOffcanvasPanel,
  useCapyOffcanvasStack
} from "../../src/components/overlays/CapyOffcanvasStack";
import { CapyTabs, type CapyTabItem } from "../../src/components/navigation/CapyTabs";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const LOREM =
  "Contenido de ejemplo. El cuerpo del panel hace scroll por su cuenta; header y footer quedan fijos.";

/* ------------------------- paneles encadenados (stack) ------------------------- */

const Level = ({ n }: { n: number }) => {
  const panel = useCapyOffcanvasPanel(); // handle del panel que contiene este componente
  return (
    <>
      <p className="demo-doc">Nivel {panel.level + 1}. Cada panel nuevo empuja al anterior hacia atrás.</p>
      {n < 4 && (
        <CapyButton
          variant="primary"
          onClick={() =>
            panel.push({
              title: `Panel ${n + 1}`,
              subtitle: `Apilado sobre el nivel ${n}`,
              width: 520 - n * 30,
              content: <Level n={n + 1} />,
              footer: <CapyButton onClick={() => panel.close()}>Cerrar este</CapyButton>
            })
          }
        >
          Abrir panel {n + 1}
        </CapyButton>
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
  const stack = useCapyOffcanvasStack();
  const [dirty, setDirty] = useState(false);
  // beforeClose se captura al hacer push; un ref evita el stale closure y lee el dirty actual.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  return (
    <div className="capy-cluster">
      <CapyButton
        variant="primary"
        onClick={() =>
          stack.push({ title: "Panel 1", subtitle: "Stack imperativo", content: <Level n={1} /> })
        }
      >
        Abrir stack (hasta 4 niveles)
      </CapyButton>
      <CapyButton
        onClick={() =>
          stack.push({
            title: "Con guarda",
            subtitle: "beforeClose cancela el cierre",
            width: "min(640px, 90vw)",
            beforeClose: () => !dirtyRef.current || window.confirm("Hay cambios sin guardar. ¿Cerrar igual?"),
            content: (
              <CapyButton onClick={() => setDirty((d) => !d)}>
                {dirty ? "Marcar limpio" : "Marcar con cambios"}
              </CapyButton>
            )
          })
        }
      >
        Panel con guarda (ancho string)
      </CapyButton>
      <CapyButton variant="tonal-danger" onClick={stack.closeAll} disabled={stack.size === 0}>
        Cerrar todos ({stack.size})
      </CapyButton>
    </div>
  );
};

/* ------------------------- ancho regulable ------------------------- */

type WidthId = "compact" | "normal" | "wide" | "xwide" | "full";

const WIDTH_OPTIONS: Array<CapySegmentedItem<WidthId> & { width: number | string }> = [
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
      <div className="capy-cluster">
        <CapySegmented
          items={WIDTH_OPTIONS}
          value={widthId}
          onChange={setWidthId}
          aria-label="Ancho del offcanvas"
        />
        <CapyButton variant="primary" onClick={() => setOpen(true)}>
          Abrir con este ancho
        </CapyButton>
      </div>
      <CapyOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Ancho regulable"
        subtitle={`width = ${JSON.stringify(width)}`}
        width={width}
        footer={
          <CapyButton variant="primary" onClick={() => setOpen(false)}>
            Cerrar
          </CapyButton>
        }
      >
        <p className="demo-doc">
          Este panel usa <code>width={`{${JSON.stringify(width)}}`}</code>. Probá otro ancho y volvé a abrirlo
          para comparar.
        </p>
        <p className="demo-doc">{LOREM}</p>
      </CapyOffcanvas>
    </>
  );
};

/* ------------------------- lado de apertura ------------------------- */

const SIDE_OPTIONS: Array<CapySegmentedItem<OffcanvasSide>> = [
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
      <div className="capy-cluster">
        <CapySegmented
          items={SIDE_OPTIONS}
          value={side}
          onChange={setSide}
          aria-label="Lado de apertura del offcanvas"
        />
        <CapyButton variant="primary" onClick={() => setOpen(true)}>
          Abrir
        </CapyButton>
      </div>
      <CapyOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Lado de apertura"
        subtitle={`side = "${side}"`}
        side={side}
        height="50vh"
        footer={
          <CapyButton variant="primary" onClick={() => setOpen(false)}>
            Cerrar
          </CapyButton>
        }
      >
        <p className="demo-doc">
          {vertical
            ? "Este panel ocupa todo el ancho y se desliza en vertical. Los paneles apilados en arriba o abajo no se empujan entre sí."
            : "Este panel se desliza en horizontal. Si abrís otro encima, éste se empuja hacia atrás."}
        </p>
      </CapyOffcanvas>
    </>
  );
};

/* ------------------------- desglose (offcanvas) ------------------------- */

type Arancel = { id: number; concepto: string; detalle: string; monto: number };

const ARANCELES: Arancel[] = [
  { id: 1, concepto: "Matrícula 2026", detalle: "Pago único anual", monto: 18500 },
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

const ARANCEL_COLUMNS: CapyTableColumn<Arancel>[] = [
  { key: "concepto", label: "Concepto", flex: true },
  { key: "detalle", label: "Detalle", width: 190 },
  { key: "monto", label: "Monto", width: 130, align: "right", render: (r) => money.format(r.monto) }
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
        vez, sin que uno tape al otro. Es la prop <code>companion</code> de <code>CapyOffcanvas</code>.
      </p>
      <div className="capy-cluster">
        <CapyButton variant="primary" onClick={() => setOpen(true)}>
          Nuevo movimiento
        </CapyButton>
      </div>
      <CapyOffcanvas
        open={open}
        onClose={cerrarTodo}
        title="Nuevo movimiento de caja"
        subtitle="Recibo N.° 34213"
        width={460}
        footer={
          <>
            <CapyButton onClick={() => setDesglose((d) => !d)}>
              {desglose ? "Ocultar desglose" : "Desglose"}
            </CapyButton>
            <CapyButton variant="primary" onClick={cerrarTodo}>
              Registrar
            </CapyButton>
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
              <h4 className="capy-title">Detalle por concepto</h4>
              <CapyTable columns={ARANCEL_COLUMNS} rows={ARANCELES} card />
              <p className="demo-doc">
                <strong>Total: {money.format(total)}</strong>
              </p>
            </>
          )
        }}
      >
        <h4 className="capy-title">Resumen</h4>
        <div className="capy-cluster">
          <CapyBadge variant="primary">{ARANCELES.length} conceptos</CapyBadge>
          <CapyBadge variant="success" dot>
            Bonificación aplicada
          </CapyBadge>
          <CapyBadge variant="warning" dot>
            2 cuotas pendientes
          </CapyBadge>
        </div>
        <p className="demo-doc">
          Tocá <strong>Desglose</strong> abajo y el panel compañero entra pegado al costado, los dos a la vez.
        </p>
      </CapyOffcanvas>
    </>
  );
};

/* ------------------------------- modales ------------------------------- */

type ModalChoice = CapyModalSize | "offcanvas";

const MODAL_OPTIONS: Array<CapySegmentedItem<ModalChoice>> = [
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
        <div className="capy-cluster">
          <CapySegmented
            items={MODAL_OPTIONS}
            value={choice}
            onChange={setChoice}
            aria-label="Tamaño del modal"
          />
          <CapyButton variant="primary" onClick={() => setOpen(choice)}>
            Abrir
          </CapyButton>
        </div>
      </DemoCard>

      <DemoCard title="Modales · desde el botón (crece desde la posición del botón)">
        <p className="demo-doc">
          El modal usa como origen de la animación el lugar del botón que lo abrió (izquierda, centro o
          derecha, arriba o abajo), como un &quot;container transform&quot; aplicado a un modal real.
        </p>
        <div className="capy-cluster" style={{ justifyContent: "space-between", maxWidth: 760 }}>
          {ORIGIN_BUTTONS.map((b) => (
            <CapyButton key={b.id} variant="primary" onClick={openFrom}>
              {b.label}
            </CapyButton>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Modales · sin header, nombrado por el contenido">
        <p className="demo-doc">
          Con <code>hideHeader</code> el diálogo toma su nombre de <code>aria-labelledby</code> (o{" "}
          <code>aria-label</code>), atributos nativos que van directo al <code>&lt;dialog&gt;</code>.
        </p>
        <CapyButton onClick={() => setNamedOpen(true)}>Vista previa del comprobante</CapyButton>
      </DemoCard>
      <CapyModal
        open={namedOpen}
        hideHeader
        size="sm"
        aria-labelledby="demo-named-modal-title"
        onClose={() => setNamedOpen(false)}
      >
        <h3 id="demo-named-modal-title">Comprobante 0001-00045</h3>
        <p className="demo-doc">El lector de pantalla anuncia el diálogo con el título de este contenido.</p>
      </CapyModal>

      {open !== null && open !== "offcanvas" && (
        <CapyModal
          open
          title={`Modal ${MODAL_OPTIONS.find((o) => o.id === open)?.label.toLowerCase()}`}
          subtitle="Header fijo · cuerpo con scroll · footer fijo"
          size={open}
          onClose={close}
          footer={
            <>
              <CapyButton onClick={close}>Cancelar</CapyButton>
              <CapyButton variant="primary" onClick={close}>
                Guardar
              </CapyButton>
            </>
          }
        >
          <p className="demo-doc">{LOREM}</p>
          {(open === "lg" || open === "full") && (
            <p className="demo-doc">
              Los modales grandes y fullscreen sirven para flujos densos (una inscripción con muchas materias,
              una grilla de notas).
            </p>
          )}
        </CapyModal>
      )}
      <CapyOffcanvas
        open={open === "offcanvas"}
        onClose={close}
        title="Filtros"
        subtitle="Drawer lateral"
        footer={
          <CapyButton variant="primary" onClick={close}>
            Aplicar
          </CapyButton>
        }
      >
        <p className="demo-doc">{LOREM}</p>
      </CapyOffcanvas>
      {origin !== null && (
        <CapyModal
          open
          title="Se abrió desde el botón"
          subtitle={`transform-origin: ${origin}`}
          className="capy-modal--origin"
          style={{ transformOrigin: origin }}
          onClose={() => setOrigin(null)}
          footer={
            <CapyButton variant="primary" onClick={() => setOrigin(null)}>
              Listo
            </CapyButton>
          }
        >
          <p className="demo-doc">
            El modal crece desde la dirección del botón que lo disparó. Probá con cada uno de los tres.
          </p>
        </CapyModal>
      )}
    </>
  );
};

/* ------------------------------- demo principal ------------------------------- */

const CONFIRMS: CapyConfirmVariant[] = ["danger", "warning", "success", "info", "question"];

/* ------------------------- diálogos imperativos (capyConfirm…) ------------------------- */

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
    const ok = await capyConfirm({
      title: "¿Enviar la solicitud?",
      message: "La primera vez falla a propósito: reintenta o cancela.",
      variant: "question",
      onConfirm: () => fakeSend(++attempts.current)
    });
    setLast(ok ? `onConfirm → true (${attempts.current} intentos)` : "onConfirm → false");
  };

  const askDelete = async () => {
    const ok = await capyConfirm({
      title: "¿Eliminar a Ana?",
      message: "Esta acción no se puede deshacer.",
      variant: "danger"
    });
    setLast(ok ? "capyConfirm → true" : "capyConfirm → false");
  };

  const notify = async () => {
    await capyAlert({
      title: "No se pudo guardar",
      message: "Revisa la conexión.",
      variant: "error",
      acceptLabel: "Entendido"
    });
    setLast("capyAlert → cerrado");
  };

  const save = async () => {
    const who = await capyLoading.run(fakeSave, "Guardando cambios…");
    setLast(`capyLoading.run → ${who}`);
    await capyAlert({ title: "Guardado", message: `Se guardó a ${who}.`, variant: "success" });
  };

  const queue = () => {
    void capyAlert({ title: "Primero", variant: "info" });
    void capyAlert({ title: "Segundo", variant: "warning" });
    setLast("dos avisos en cola");
  };

  return (
    <DemoCard title="Imperativos · capyConfirm / capyAlert / capyLoading">
      <p className="demo-doc">
        Promesas en vez de estado: <code>await capyConfirm(…)</code> devuelve true/false,{" "}
        <code>capyAlert</code> se resuelve al cerrar y <code>capyLoading.run(tarea)</code> cierra la capa en
        el finally. Los muestra un único <code>&lt;CapyDialogHost /&gt;</code>, de a uno y en orden; abrir un
        diálogo cierra las cargas abiertas. Con <code>onConfirm</code> la confirmación espera la acción y, si
        falla, deja el error adentro para reintentar.
      </p>
      <div className="capy-cluster">
        <CapyButton variant="tonal-danger" onClick={askDelete}>
          capyConfirm
        </CapyButton>
        <CapyButton onClick={notify}>capyAlert (error)</CapyButton>
        <CapyButton variant="primary" onClick={save}>
          capyLoading.run (1,5 s)
        </CapyButton>
        <CapyButton onClick={queue}>Dos en cola</CapyButton>
        <CapyButton variant="tonal-primary" onClick={askSend}>
          onConfirm async (question)
        </CapyButton>
        <CapyBadge>{last}</CapyBadge>
      </div>
    </DemoCard>
  );
};

const TABS: CapyTabItem[] = [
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
  const [confirm, setConfirm] = useState<CapyConfirmVariant | null>(null);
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
      <CapyTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Tipos de diálogo" />

      {tab === "apilable" && (
        <>
          <CapyOffcanvasStack>
            <DemoCard title="Offcanvas · stack imperativo">
              <StackButtons />
            </DemoCard>
          </CapyOffcanvasStack>

          <DemoCard title="Offcanvas · declarativo / anidado">
            <div className="capy-cluster">
              <CapyButton onClick={() => setSimpleOpen(true)}>Simple (ancho 400)</CapyButton>
              <CapyButton onClick={() => setDeclOpen(true)}>Con hijo anidado</CapyButton>
            </div>
          </DemoCard>
        </>
      )}

      <CapyOffcanvas
        open={simpleOpen}
        onClose={() => setSimpleOpen(false)}
        title="Filtros"
        subtitle="Panel simple"
        width={400}
        footer={
          <CapyButton variant="primary" onClick={() => setSimpleOpen(false)}>
            Aplicar
          </CapyButton>
        }
      >
        <p className="demo-doc">{LOREM}</p>
      </CapyOffcanvas>

      <CapyOffcanvas
        open={declOpen}
        onClose={() => setDeclOpen(false)}
        title="Detalle"
        subtitle="El hijo se declara dentro del padre"
        pushRatio={0.06}
        pushOffset={20}
      >
        <p className="demo-doc">{LOREM}</p>
        <CapyButton variant="primary" onClick={() => setDeclChildOpen(true)}>
          Abrir hijo
        </CapyButton>
        <CapyOffcanvas open={declChildOpen} onClose={() => setDeclChildOpen(false)} title="Hijo" width={440}>
          <p className="demo-doc">El padre quedó empujado hacia atrás (pushRatio 0.06 / pushOffset 20).</p>
        </CapyOffcanvas>
      </CapyOffcanvas>

      {tab === "avanzado" && (
        <>
          <DemoCard title="Offcanvas · ancho regulable">
            <WidthDemo />
          </DemoCard>
          <DemoCard title="Offcanvas · lado de apertura">
            <SideDemo />
          </DemoCard>
          <DemoCard title="Offcanvas · desglose">
            <DesgloseDemo />
          </DemoCard>
        </>
      )}

      {tab === "modales" && <ModalesDemo />}

      {tab === "confirmacion" && (
        <>
          <DemoCard title="Confirm">
            <div className="capy-cluster">
              {CONFIRMS.map((v) => (
                <CapyButton
                  key={v}
                  variant={
                    v === "danger" ? "tonal-danger" : v === "warning" ? "tonal-warning" : "tonal-success"
                  }
                  onClick={() => setConfirm(v)}
                >
                  {v}
                </CapyButton>
              ))}
            </div>
          </DemoCard>
          <DemoCard title="Loading">
            <CapyButton onClick={() => setLoading(true)}>Mostrar 2 s</CapyButton>
          </DemoCard>
          <ImperativeDemo />
        </>
      )}

      <CapyConfirm
        open={confirm !== null}
        variant={confirm ?? "danger"}
        title="¿Confirmás la acción?"
        message="Esta acción no se puede deshacer."
        onConfirm={() => setConfirm(null)}
        onClose={() => setConfirm(null)}
      />
      <CapyLoading open={loading} message="Guardando cambios…" />
    </DemoPage>
  );
};
