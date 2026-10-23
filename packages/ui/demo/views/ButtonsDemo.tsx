import { Plus, Trash2 } from "lucide-react";
import { KapiuaraButton, type KapiuaraButtonVariant } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const VARIANTS: KapiuaraButtonVariant[] = [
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
  <DemoPage title="Botones" subtitle="KapiuaraButton · variantes, tamaños e íconos (lucide-react).">
    <DemoCard title="Variantes">
      <div className="kapiuara-cluster">
        {VARIANTS.map((v) => (
          <KapiuaraButton key={v} variant={v}>
            {v}
          </KapiuaraButton>
        ))}
      </div>
    </DemoCard>
    <DemoCard title="Tamaños">
      <div className="kapiuara-cluster">
        <KapiuaraButton variant="primary" size="sm">
          Chico
        </KapiuaraButton>
        <KapiuaraButton variant="primary">Mediano</KapiuaraButton>
        <KapiuaraButton variant="primary" size="lg">
          Grande
        </KapiuaraButton>
      </div>
    </DemoCard>
    <DemoCard title="Íconos y estados">
      <div className="kapiuara-cluster">
        <KapiuaraButton variant="primary" icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </KapiuaraButton>
        <KapiuaraButton variant="tonal-danger" iconOnly aria-label="Eliminar">
          <Trash2 size={16} strokeWidth={2} />
        </KapiuaraButton>
        <KapiuaraButton disabled>Deshabilitado</KapiuaraButton>
      </div>
    </DemoCard>
  </DemoPage>
);
