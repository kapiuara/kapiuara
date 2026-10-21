import { useRef, useState } from "react";
import { Filter } from "lucide-react";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyDropdown } from "../../src/components/overlays/CapyDropdown";
import { CapyPopover } from "../../src/components/overlays/CapyPopover";
import type { CapyPopoverAlign, CapyPopoverSide } from "../../src/components/overlays/popoverLogic";
import { CapyPhotoView } from "../../src/components/overlays/CapyPhotoView";
import { CapyShapeSheet } from "../../src/components/overlays/CapyShapeSheet";
import { CapyTooltip } from "../../src/components/overlays/CapyTooltip";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const PopoverExample = ({
  side,
  align,
  label
}: {
  side: CapyPopoverSide;
  align: CapyPopoverAlign;
  label: string;
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <CapyButton ref={anchorRef} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
      </CapyButton>
      <CapyPopover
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
          <CapyButton size="sm" onClick={() => setOpen(false)}>
            Listo
          </CapyButton>
        </div>
      </CapyPopover>
    </>
  );
};

const ESTADOS = ["Todos", "Activos", "Pendientes", "Egresados"];
const PAGINAS = [10, 25, 50];

export const PopoversDemo = () => {
  const [estado, setEstado] = useState("Todos");
  const [porPagina, setPorPagina] = useState(25);

  return (
    <DemoPage
      title="Popovers y visores"
      subtitle="CapyDropdown, CapyPopover (primitiva anclada), CapyTooltip (auto-flip), CapyPhotoView (FLIP) y CapyShapeSheet (cierra con click fuera y Escape)."
    >
      <DemoCard title="Dropdown">
        <div className="capy-filters">
          <CapyDropdown
            value={estado}
            options={ESTADOS}
            onChange={setEstado}
            label="Estado"
            icon={<Filter size={14} />}
          />
          <CapyDropdown
            value={porPagina}
            options={PAGINAS}
            onChange={setPorPagina}
            label="Filas"
            drop="up"
            minWidth={120}
          />
        </div>
      </DemoCard>

      <DemoCard title="Popover anclado (CapyPopover)">
        <div className="capy-filters">
          <PopoverExample side="bottom" align="start" label="Abajo · inicio" />
          <PopoverExample side="top" align="center" label="Arriba · centro" />
          <PopoverExample side="right" align="start" label="Derecha" />
          <PopoverExample side="bottom" align="end" label="Abajo · fin" />
        </div>
      </DemoCard>

      <DemoCard title="Tooltip">
        <div className="capy-filters">
          <CapyTooltip label="A la derecha (flipea a la izquierda en el borde)">
            <CapyButton iconOnly aria-label="Derecha">
              <Filter size={16} />
            </CapyButton>
          </CapyTooltip>
          <CapyTooltip label="Arriba (flipea abajo en el borde)" prefer="top">
            <CapyButton iconOnly aria-label="Arriba">
              <Filter size={16} />
            </CapyButton>
          </CapyTooltip>
        </div>
      </DemoCard>

      <DemoCard title="Visor de foto">
        <CapyPhotoView content="MG" label="Ver foto de María García">
          <span className="capy-ptbl__av">MG</span>
        </CapyPhotoView>
      </DemoCard>

      <DemoCard title="Hoja de acción">
        <CapyShapeSheet title="Acción rápida" label="Abrir acción rápida">
          Hacé click fuera o presioná Escape para cerrar.
        </CapyShapeSheet>
      </DemoCard>
    </DemoPage>
  );
};
