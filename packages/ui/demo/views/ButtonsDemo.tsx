import { Plus, Trash2 } from "lucide-react";
import { KapiButton, type KapiButtonVariant } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const VARIANTS: KapiButtonVariant[] = [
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
  <DemoPage title="Botones" subtitle="KapiButton · variantes, tamaños e íconos (lucide-react).">
    <DemoCard title="Variantes">
      <div className="kapi-cluster">
        {VARIANTS.map((v) => (
          <KapiButton key={v} variant={v}>
            {v}
          </KapiButton>
        ))}
      </div>
    </DemoCard>
    <DemoCard title="Tamaños">
      <div className="kapi-cluster">
        <KapiButton variant="primary" size="sm">
          Chico
        </KapiButton>
        <KapiButton variant="primary">Mediano</KapiButton>
        <KapiButton variant="primary" size="lg">
          Grande
        </KapiButton>
      </div>
    </DemoCard>
    <DemoCard title="Íconos y estados">
      <div className="kapi-cluster">
        <KapiButton variant="primary" icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </KapiButton>
        <KapiButton variant="tonal-danger" iconOnly aria-label="Eliminar">
          <Trash2 size={16} strokeWidth={2} />
        </KapiButton>
        <KapiButton disabled>Deshabilitado</KapiButton>
        <KapiButton variant="primary" loading>
          Guardando
        </KapiButton>
        <KapiButton variant="primary" loading icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </KapiButton>
      </div>
    </DemoCard>
  </DemoPage>
);
