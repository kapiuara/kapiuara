import { Plus, Trash2 } from "lucide-react";
import { CapyButton, type CapyButtonVariant } from "@capy/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const VARIANTS: CapyButtonVariant[] = [
  "default",
  "primary",
  "tonal",
  "ghost",
  "success",
  "warning",
  "danger",
  "info",
  "outline-primary",
  "outline-danger",
  "tonal-success",
  "tonal-warning"
];

export const ButtonsDemo = () => (
  <DemoPage title="Botones" subtitle="CapyButton · variantes, tamaños e íconos (lucide-react).">
    <DemoCard title="Variantes">
      <div className="capy-cluster">
        {VARIANTS.map((v) => (
          <CapyButton key={v} variant={v}>
            {v}
          </CapyButton>
        ))}
      </div>
    </DemoCard>
    <DemoCard title="Tamaños">
      <div className="capy-cluster">
        <CapyButton variant="primary" size="sm">
          Chico
        </CapyButton>
        <CapyButton variant="primary">Mediano</CapyButton>
        <CapyButton variant="primary" size="lg">
          Grande
        </CapyButton>
      </div>
    </DemoCard>
    <DemoCard title="Íconos y estados">
      <div className="capy-cluster">
        <CapyButton variant="primary" icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </CapyButton>
        <CapyButton variant="tonal-danger" iconOnly aria-label="Eliminar">
          <Trash2 size={16} strokeWidth={2} />
        </CapyButton>
        <CapyButton disabled>Deshabilitado</CapyButton>
      </div>
    </DemoCard>
  </DemoPage>
);
