import { useState } from "react";
import { BookOpen } from "lucide-react";
import { CapyDescriptionList, CapyTag, type CapyTagTone } from "@capy/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: CapyTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

const DATOS = [
  { label: "Nombre", value: "Ana Pérez" },
  { label: "Documento", value: "4.123.456-7" },
  { label: "Carrera", value: "Licenciatura en Psicología" },
  { label: "Estado", value: "Activo" },
  { label: "Correo", value: "ana.perez@ucu.edu.uy" },
  { label: "Ingreso", value: "01 mar 2025" }
];

export const DescriptionTagDemo = () => {
  const [tags, setTags] = useState(["Becado", "Intercambio", "Deportista", "Tutor"]);
  return (
    <DemoPage
      title="Descripción y tags"
      subtitle="CapyDescriptionList (clave/valor) y CapyTag (chip removible)."
    >
      <DemoCard title="CapyDescriptionList · apilada">
        <div style={{ maxWidth: 420 }}>
          <CapyDescriptionList items={DATOS.slice(0, 4)} />
        </div>
      </DemoCard>

      <DemoCard title="CapyDescriptionList · 3 columnas">
        <CapyDescriptionList items={DATOS} columns={3} />
      </DemoCard>

      <DemoCard title="CapyDescriptionList · inline">
        <div style={{ maxWidth: 420 }}>
          <CapyDescriptionList items={DATOS.slice(0, 4)} inline />
        </div>
      </DemoCard>

      <DemoCard title="CapyTag · tonos">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {TONES.map((t) => (
            <CapyTag key={t} tone={t}>
              {t}
            </CapyTag>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="CapyTag · tamaño sm e ícono">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <CapyTag size="sm" tone="primary">
            Pequeño
          </CapyTag>
          <CapyTag tone="info" icon={<BookOpen size={13} />}>
            Con ícono
          </CapyTag>
          <CapyTag size="sm" tone="success" icon={<BookOpen size={11} />} onRemove={() => {}}>
            Sm + ícono + ×
          </CapyTag>
        </div>
      </DemoCard>

      <DemoCard title="CapyTag · removibles">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {tags.map((t) => (
            <CapyTag key={t} tone="primary" onRemove={() => setTags((p) => p.filter((x) => x !== t))}>
              {t}
            </CapyTag>
          ))}
          {tags.length === 0 && <span className="capy-muted">Sin tags</span>}
        </div>
      </DemoCard>
    </DemoPage>
  );
};
