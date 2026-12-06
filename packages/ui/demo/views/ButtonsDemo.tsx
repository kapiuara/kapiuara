import { useEffect, useRef, useState } from "react";
import { ChevronRight, FileText, Plus, Save, Trash2, Users } from "lucide-react";
import {
  KapiButton,
  KapiDragHandle,
  KapiGrid,
  KapiList,
  KapiStack,
  KapiText,
  KapiUnstyledButton,
  KapiFieldset,
  type KapiButtonAppearance,
  type KapiButtonTone
} from "@kapiuara/ui";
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
    <DemoCard title="Carga animada">
      <LoadingSwap />
    </DemoCard>
    <DemoCard title="Link y ancho completo">
      <p>
        El trámite quedó guardado como borrador. <KapiButton variant="link">Ver el detalle</KapiButton> o{" "}
        <KapiButton variant="link" tone="danger">
          descartarlo
        </KapiButton>
        .
      </p>
      <div style={{ maxWidth: 320 }}>
        <KapiButton tone="primary" fullWidth>
          Ingresar
        </KapiButton>
      </div>
    </DemoCard>
    <DemoCard title="Lista vertical de accesos (fullWidth + justify)">
      <KapiGrid min={240} gap="lg">
        <KapiStack gap="xs">
          <KapiButton fullWidth justify="start" icon={<Users size={16} strokeWidth={2} />}>
            Personas
          </KapiButton>
          <KapiButton fullWidth justify="start" icon={<FileText size={16} strokeWidth={2} />}>
            Documentos pendientes de firma
          </KapiButton>
          <KapiButton fullWidth justify="start" icon={<Plus size={16} strokeWidth={2} />}>
            Nueva alta
          </KapiButton>
        </KapiStack>
        <KapiStack gap="xs">
          <KapiButton fullWidth justify="between" variant="tonal" endIcon={<ChevronRight size={16} />}>
            Ver solicitudes
          </KapiButton>
          <KapiButton fullWidth justify="between" variant="tonal" endIcon={<ChevronRight size={16} />}>
            Ver informes
          </KapiButton>
        </KapiStack>
      </KapiGrid>
    </DemoCard>
    <DemoCard title="KapiFieldset disabled · un grupo apagado de una vez">
      <KapiFieldset disabled legend="Sólo superadministración">
        <div className="kapi-cluster">
          <KapiButton tone="primary">Guardar</KapiButton>
          <KapiButton variant="outline">Restablecer</KapiButton>
        </div>
      </KapiFieldset>
    </DemoCard>
    <DemoCard title="KapiDragHandle · asa para reordenar">
      <KapiList aria-label="Aplicaciones favoritas">
        {["Agenda", "Correo"].map((app) => (
          <li key={app} className="kapi-cluster">
            <KapiDragHandle aria-label={`Reordenar ${app}`} />
            <KapiText as="span">{app}</KapiText>
          </li>
        ))}
      </KapiList>
    </DemoCard>
    <DemoCard title="Botón sin aspecto (KapiUnstyledButton)">
      <KapiList aria-label="Normas recientes">
        {["Reglamento de compras", "Uso de canales de comunicación"].map((titulo) => (
          <li key={titulo}>
            <KapiUnstyledButton fullWidth>
              <KapiText as="span" weight="semibold">
                {titulo}
              </KapiText>
            </KapiUnstyledButton>
          </li>
        ))}
      </KapiList>
      <KapiUnstyledButton fullWidth render={<a href="#fila" />}>
        <KapiText as="span" tone="primary" size="lg" className="kapi-unstyled-btn__title">
          Una fila entera que es un enlace (render)
        </KapiText>
        <KapiText as="span" muted size="sm">
          {" "}
          · Resolución 12/2026
        </KapiText>
      </KapiUnstyledButton>
    </DemoCard>
  </DemoPage>
);

/** Apretar simula un guardado de dos segundos: el texto baja y se va, el spinner entra desde arriba. */
const LoadingSwap = () => {
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = () => {
    setSaving(true);
    timer.current = setTimeout(() => setSaving(false), 2000);
  };
  return (
    <>
      <div className="kapi-cluster">
        <KapiButton tone="primary" loading={saving} onClick={save} icon={<Save size={16} strokeWidth={2} />}>
          Guardar cambios
        </KapiButton>
        <KapiButton variant="outline" tone="primary" loading={saving} onClick={save}>
          Enviar
        </KapiButton>
        <KapiButton variant="tonal" loading={saving} onClick={save}>
          Exportar
        </KapiButton>
      </div>
      <p className="demo-doc">
        Con <code>loading</code> el texto se desliza hacia abajo y se desvanece mientras el spinner entra
        desde arriba; al terminar hace el camino inverso. El ancho no cambia y con movimiento reducido el
        cambio es instantáneo.
      </p>
    </>
  );
};
