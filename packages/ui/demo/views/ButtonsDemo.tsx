import { Plus, Trash2 } from "lucide-react";
import { KapiButton, type KapiButtonAppearance, type KapiButtonTone } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/* Color (`tone`) + forma (`variant`). El rótulo es el nombre combinado de antes, así la captura de la
   regresión visual no cambia. */
const VARIANTS: { label: string; tone?: KapiButtonTone; variant?: KapiButtonAppearance }[] = [
  { label: "default" },
  { label: "primary", tone: "primary" },
  { label: "tonal", tone: "primary", variant: "tonal" },
  { label: "ghost", variant: "ghost" },
  { label: "success", tone: "success" },
  { label: "warning", tone: "warning" },
  { label: "danger", tone: "danger" },
  { label: "info", tone: "info" },
  { label: "outline-primary", tone: "primary", variant: "outline" },
  { label: "outline-danger", tone: "danger", variant: "outline" },
  { label: "tonal-success", tone: "success", variant: "tonal" },
  { label: "tonal-warning", tone: "warning", variant: "tonal" }
];

export const ButtonsDemo = () => (
  <DemoPage title="Botones" subtitle="KapiButton · variantes, tamaños e íconos (lucide-react).">
    <DemoCard title="Variantes">
      <div className="kapi-cluster">
        {VARIANTS.map(({ label, tone, variant }) => (
          <KapiButton key={label} {...(tone && { tone })} {...(variant && { variant })}>
            {label}
          </KapiButton>
        ))}
      </div>
    </DemoCard>
    <DemoCard title="Tamaños">
      <div className="kapi-cluster">
        <KapiButton tone="primary" size="sm">
          Chico
        </KapiButton>
        <KapiButton tone="primary">Mediano</KapiButton>
        <KapiButton tone="primary" size="lg">
          Grande
        </KapiButton>
      </div>
    </DemoCard>
    <DemoCard title="Íconos y estados">
      <div className="kapi-cluster">
        <KapiButton tone="primary" icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </KapiButton>
        <KapiButton tone="danger" variant="tonal" iconOnly aria-label="Eliminar">
          <Trash2 size={16} strokeWidth={2} />
        </KapiButton>
        <KapiButton disabled>Deshabilitado</KapiButton>
        <KapiButton tone="primary" loading>
          Guardando
        </KapiButton>
        <KapiButton tone="primary" loading icon={<Plus size={16} strokeWidth={2} />}>
          Nuevo
        </KapiButton>
      </div>
    </DemoCard>
  </DemoPage>
);
