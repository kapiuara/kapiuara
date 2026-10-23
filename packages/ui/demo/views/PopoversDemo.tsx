import { useRef, useState } from "react";
import { Filter } from "lucide-react";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraDropdown } from "../../src/components/overlays/KapiuaraDropdown";
import { KapiuaraPopover } from "../../src/components/overlays/KapiuaraPopover";
import type { KapiuaraPopoverAlign, KapiuaraPopoverSide } from "../../src/components/overlays/popoverLogic";
import { KapiuaraPhotoView } from "../../src/components/overlays/KapiuaraPhotoView";
import { KapiuaraShapeSheet } from "../../src/components/overlays/KapiuaraShapeSheet";
import { KapiuaraTooltip } from "../../src/components/overlays/KapiuaraTooltip";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const PopoverExample = ({
  side,
  align,
  label
}: {
  side: KapiuaraPopoverSide;
  align: KapiuaraPopoverAlign;
  label: string;
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <KapiuaraButton ref={anchorRef} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
      </KapiuaraButton>
      <KapiuaraPopover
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
          <KapiuaraButton size="sm" onClick={() => setOpen(false)}>
            Listo
          </KapiuaraButton>
        </div>
      </KapiuaraPopover>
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
      subtitle="KapiuaraDropdown, KapiuaraPopover (primitiva anclada), KapiuaraTooltip (auto-flip), KapiuaraPhotoView (FLIP) y KapiuaraShapeSheet (cierra con click fuera y Escape)."
    >
      <DemoCard title="Dropdown">
        <div className="kapiuara-filters">
          <KapiuaraDropdown
            value={estado}
            options={ESTADOS}
            onChange={setEstado}
            label="Estado"
            icon={<Filter size={14} />}
          />
          <KapiuaraDropdown
            value={porPagina}
            options={PAGINAS}
            onChange={setPorPagina}
            label="Filas"
            drop="up"
            minWidth={120}
          />
        </div>
      </DemoCard>

      <DemoCard title="Popover anclado (KapiuaraPopover)">
        <div className="kapiuara-filters">
          <PopoverExample side="bottom" align="start" label="Abajo · inicio" />
          <PopoverExample side="top" align="center" label="Arriba · centro" />
          <PopoverExample side="right" align="start" label="Derecha" />
          <PopoverExample side="bottom" align="end" label="Abajo · fin" />
        </div>
      </DemoCard>

      <DemoCard title="Tooltip">
        <div className="kapiuara-filters">
          <KapiuaraTooltip label="A la derecha (flipea a la izquierda en el borde)">
            <KapiuaraButton iconOnly aria-label="Derecha">
              <Filter size={16} />
            </KapiuaraButton>
          </KapiuaraTooltip>
          <KapiuaraTooltip label="Arriba (flipea abajo en el borde)" prefer="top">
            <KapiuaraButton iconOnly aria-label="Arriba">
              <Filter size={16} />
            </KapiuaraButton>
          </KapiuaraTooltip>
        </div>
      </DemoCard>

      <DemoCard title="Visor de foto">
        <KapiuaraPhotoView content="MG" label="Ver foto de María García">
          <span className="kapiuara-ptbl__av">MG</span>
        </KapiuaraPhotoView>
      </DemoCard>

      <DemoCard title="Hoja de acción">
        <KapiuaraShapeSheet title="Acción rápida" label="Abrir acción rápida">
          Hacé click fuera o presioná Escape para cerrar.
        </KapiuaraShapeSheet>
      </DemoCard>
    </DemoPage>
  );
};
