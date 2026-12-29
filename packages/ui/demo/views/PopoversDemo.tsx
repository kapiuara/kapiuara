import { useRef, useState } from "react";
import { Download, Filter, Minus, Plus } from "lucide-react";
import { KapiIconButton } from "../../src/components/inputs/KapiIconButton";
import { KapiToolbar, KapiToolbarSeparator } from "../../src/components/layout/KapiToolbar";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiDatePicker } from "../../src/components/inputs/KapiDatePicker";
import { KapiDateRangePicker } from "../../src/components/inputs/KapiDateRangePicker";
import { KapiModal } from "../../src/components/overlays/KapiModal";
import { KapiTable } from "../../src/components/data/KapiTable";
import { KapiSelect } from "../../src/components/inputs/KapiSelect";
import { KapiPopover } from "../../src/components/overlays/KapiPopover";
import type { KapiPopoverAlign, KapiPopoverSide } from "../../src/components/overlays/popoverLogic";
import { KapiPhotoView } from "../../src/components/overlays/KapiPhotoView";
import { KapiShapeSheet } from "../../src/components/overlays/KapiShapeSheet";
import { KapiTooltip } from "../../src/components/overlays/KapiTooltip";
import { KapiViewport } from "../../src/components/overlays/KapiViewport";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const EXAMS = ["Álgebra", "Anatomía", "Bioquímica", "Contabilidad", "Derecho civil"].map((name, id) => ({
  id,
  name
}));

/** El calendario entero a la vista desde una caja que recorta: una tabla con scroll y un modal. */
const ClippedDates = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <KapiTable
        aria-label="Mesas"
        maxHeight={180}
        rows={EXAMS}
        columns={[
          { key: "name", label: "Materia" },
          {
            key: "date",
            label: "Fecha",
            width: 90,
            render: (row) => <KapiDatePicker aria-label={`Fecha de ${row.name}`} />
          }
        ]}
      />
      <p>
        <KapiButton onClick={() => setOpen(true)}>Fechas en un modal</KapiButton>
      </p>
      <KapiModal open={open} title="Período" size="sm" onClose={() => setOpen(false)}>
        <KapiDatePicker label="Cierre" mode="datetime" />
        <KapiDateRangePicker label="Inscripción" />
      </KapiModal>
    </>
  );
};

const PopoverExample = ({
  side,
  align,
  label
}: {
  side: KapiPopoverSide;
  align: KapiPopoverAlign;
  label: string;
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <KapiButton ref={anchorRef} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
      </KapiButton>
      <KapiPopover
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        side={side}
        align={align}
        aria-label={label}
      >
        <div style={{ display: "grid", gap: 8, maxWidth: 240 }}>
          <strong>
            {side} / {align}
          </strong>
          <span>Se da vuelta si no entra y se acota al viewport. Escape o click afuera cierra.</span>
          <KapiButton size="sm" onClick={() => setOpen(false)}>
            Listo
          </KapiButton>
        </div>
      </KapiPopover>
    </>
  );
};

/** Popover con alto acotado y contenido que lo desborda: muestra la señal de «sigue más abajo». */
const ScrollingPopoverExample = () => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <KapiButton ref={anchorRef} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Con scroll
      </KapiButton>
      <KapiPopover
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        aria-label="Popover con scroll"
        style={{ maxHeight: 180 }}
      >
        <div style={{ display: "grid", gap: 8, maxWidth: 240 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i}>Línea {i + 1} del contenido del popover.</span>
          ))}
          {/* Una región que scrollea necesita contenido enfocable (axe: scrollable-region-focusable). */}
          <KapiButton size="sm" onClick={() => setOpen(false)}>
            Listo
          </KapiButton>
        </div>
      </KapiPopover>
    </>
  );
};

const ESTADOS = ["Todos", "Activos", "Pendientes", "Finalizados"].map((e) => ({ value: e, label: e }));
const PAGINAS = ["10", "25", "50"].map((n) => ({ value: n, label: n }));
const FACULTADES = [{ value: "todas", label: "Todas" }];

export const PopoversDemo = () => {
  const [estado, setEstado] = useState("Todos");
  const [porPagina, setPorPagina] = useState("25");
  const [hojaAbierta, setHojaAbierta] = useState(false);

  return (
    <DemoPage
      title="Popovers y visores"
      subtitle="KapiSelect en modo chip, KapiPopover (primitiva anclada), KapiTooltip (auto-flip), KapiPhotoView (FLIP) y KapiShapeSheet (cierra con click fuera y Escape)."
    >
      <DemoCard title="Select en modo chip">
        <div className="kapi-filters">
          <KapiSelect
            variant="chip"
            value={estado}
            options={ESTADOS}
            onChange={(v) => v !== null && setEstado(v)}
            chipLabel="Estado"
            icon={<Filter size={14} />}
          />
          <KapiSelect
            variant="chip"
            value={porPagina}
            options={PAGINAS}
            onChange={(v) => v !== null && setPorPagina(v)}
            chipLabel="Filas"
          />
          {/*
            DESHABILITADO, al lado de los otros dos y no en una tarjeta aparte: el caso real es
            justo éste —una fila de filtros donde uno queda inaplicable porque otro cambió—, y
            puesto solo no se ve que los tres chips se apagan igual.
          */}
          <KapiSelect variant="chip" value="todas" options={FACULTADES} chipLabel="Facultad" disabled />
        </div>
        <p className="kapi-muted">
          Es <code className="kapi-code">{'<KapiSelect variant="chip">'}</code> . El tercero está{" "}
          <code className="kapi-code">disabled</code>: sale del orden de tabulación y no abre por click ni
          teclado. Se apaga igual que un <code className="kapi-code">KapiDatePicker</code> en modo chip, que
          comparte su caja.
        </p>
      </DemoCard>

      <DemoCard title="Popover anclado (KapiPopover)">
        <div className="kapi-filters">
          <PopoverExample side="bottom" align="start" label="Abajo · inicio" />
          <PopoverExample side="top" align="center" label="Arriba · centro" />
          <PopoverExample side="right" align="start" label="Derecha" />
          <PopoverExample side="bottom" align="end" label="Abajo · fin" />
          <ScrollingPopoverExample />
        </div>
      </DemoCard>

      <DemoCard title="Tooltip">
        <div className="kapi-filters">
          <KapiTooltip label="A la derecha (flipea a la izquierda en el borde)">
            <KapiButton iconOnly aria-label="Derecha">
              <Filter size={16} />
            </KapiButton>
          </KapiTooltip>
          <KapiTooltip label="Arriba (flipea abajo en el borde)" prefer="top">
            <KapiButton iconOnly aria-label="Arriba">
              <Filter size={16} />
            </KapiButton>
          </KapiTooltip>
          <KapiTooltip
            label="Con multiline el texto corta en varias líneas en vez de estirar la burbuja a lo ancho de la pantalla"
            multiline
            prefer="bottom"
          >
            <KapiButton iconOnly aria-label="Texto largo">
              <Filter size={16} />
            </KapiButton>
          </KapiTooltip>
          <KapiTooltip label="Con flecha: sale del lado donde quedó la burbuja" arrow prefer="top">
            <KapiButton iconOnly aria-label="Con flecha">
              <Filter size={16} />
            </KapiButton>
          </KapiTooltip>
          <KapiTooltip label="Espera medio segundo" openDelay={500} prefer="bottom">
            <KapiButton iconOnly aria-label="Con espera">
              <Filter size={16} />
            </KapiButton>
          </KapiTooltip>
        </div>
      </DemoCard>

      <DemoCard title="Tooltip por id: no envuelve al disparador">
        <div className="kapi-filters">
          <KapiButton id="demo-tip-target" iconOnly aria-label="Apuntado por id">
            <Filter size={16} />
          </KapiButton>
          <KapiTooltip target="demo-tip-target" label="Apuntado por id, sin envolverlo" prefer="bottom" />
        </div>
        <p className="kapi-muted">
          Con <code className="kapi-code">target</code> el botón no queda dentro de ningún{" "}
          <code className="kapi-code">&lt;span&gt;</code> nuevo: el tooltip le cuelga los eventos y el{" "}
          <code className="kapi-code">aria-describedby</code>, y los limpia al desmontarse. Es la forma que
          necesita <code className="kapi-code">UncontrolledTooltip target={"{id}"}</code> al migrar.
        </p>
      </DemoCard>

      <DemoCard title="KapiToolbar floating · barra de un visor">
        <KapiToolbar floating aria-label="Controles del documento">
          <KapiIconButton aria-label="Alejar" icon={<Minus size={16} />} />
          <KapiIconButton aria-label="Acercar" icon={<Plus size={16} />} />
          <KapiToolbarSeparator />
          <KapiIconButton aria-label="Descargar" icon={<Download size={16} />} />
        </KapiToolbar>
      </DemoCard>

      <DemoCard title="KapiToolbar sticky · barra de un editor largo">
        <div
          role="region"
          aria-label="Documento"
          tabIndex={0}
          style={{ height: 180, overflowY: "auto", background: "var(--kapi-bg)" }}
        >
          <KapiToolbar sticky aria-label="Controles del editor">
            <KapiIconButton aria-label="Quitar" icon={<Minus size={16} />} />
            <KapiIconButton aria-label="Agregar" icon={<Plus size={16} />} />
          </KapiToolbar>
          {Array.from({ length: 8 }, (_, i) => (
            <p key={i}>Párrafo {i + 1}: la barra sigue a la vista mientras se recorre el documento.</p>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Visor con zoom (KapiViewport)">
        <KapiViewport
          contentWidth={320}
          contentHeight={180}
          defaultState={{ scale: 1, x: 0, y: 0 }}
          aria-label="Plano de ejemplo"
          height={200}
        >
          <svg width={320} height={180} viewBox="0 0 320 180" role="img" aria-label="Plano de ejemplo">
            <rect width="320" height="180" fill="var(--kapi-card)" />
            <rect
              x="24"
              y="24"
              width="120"
              height="80"
              fill="none"
              stroke="var(--kapi-primary)"
              strokeWidth="2"
            />
            <rect
              x="170"
              y="48"
              width="120"
              height="100"
              fill="none"
              stroke="var(--kapi-info)"
              strokeWidth="2"
            />
            <text x="30" y="140" fontSize="13" fill="var(--kapi-ink-2)">
              Planta baja
            </text>
          </svg>
        </KapiViewport>
        <p className="kapi-muted">
          Rueda, doble clic, arrastre y pellizco. La rueda usa <b>los mismos pasos</b> que los botones{" "}
          <code className="kapi-code">+</code>/<code className="kapi-code">−</code>: si no, un gesto de
          trackpad y tres clics dejarían escalas distintas y «Ajustar» volvería a un lugar que no coincide con
          ninguna. Acercar deja quieto el punto bajo el cursor.
        </p>
      </DemoCard>

      <DemoCard title="Visor de foto">
        <KapiPhotoView content="MG" label="Ver foto de María García">
          <span className="kapi-ptbl__av">MG</span>
        </KapiPhotoView>
      </DemoCard>

      <DemoCard title="Hoja de acción">
        <KapiShapeSheet
          title="Acción rápida"
          label="Abrir acción rápida"
          open={hojaAbierta}
          onOpenChange={setHojaAbierta}
        >
          Haz click fuera o presiona Escape para cerrar.
        </KapiShapeSheet>
      </DemoCard>

      <DemoCard title="Fechas dentro de una tabla y de un modal">
        <ClippedDates />
      </DemoCard>
    </DemoPage>
  );
};
