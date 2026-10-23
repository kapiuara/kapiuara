import { useState } from "react";
import { BookOpen } from "lucide-react";
import { KapiuaraDescriptionList, KapiuaraTag, type KapiuaraTagTone } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: KapiuaraTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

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
      subtitle="KapiuaraDescriptionList (clave/valor) y KapiuaraTag (chip removible)."
    >
      <DemoCard title="KapiuaraDescriptionList · apilada">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraDescriptionList items={DATOS.slice(0, 4)} />
        </div>
      </DemoCard>

      <DemoCard title="KapiuaraDescriptionList · 3 columnas">
        <KapiuaraDescriptionList items={DATOS} columns={3} />
      </DemoCard>

      <DemoCard title="KapiuaraDescriptionList · inline">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraDescriptionList items={DATOS.slice(0, 4)} inline />
        </div>
      </DemoCard>

      <DemoCard title="KapiuaraTag · tonos">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {TONES.map((t) => (
            <KapiuaraTag key={t} tone={t}>
              {t}
            </KapiuaraTag>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="KapiuaraTag · tamaño sm e ícono">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <KapiuaraTag size="sm" tone="primary">
            Pequeño
          </KapiuaraTag>
          <KapiuaraTag tone="info" icon={<BookOpen size={13} />}>
            Con ícono
          </KapiuaraTag>
          <KapiuaraTag size="sm" tone="success" icon={<BookOpen size={11} />} onRemove={() => {}}>
            Sm + ícono + ×
          </KapiuaraTag>
        </div>
      </DemoCard>

      <DemoCard title="KapiuaraTag · removibles">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {tags.map((t) => (
            <KapiuaraTag key={t} tone="primary" onRemove={() => setTags((p) => p.filter((x) => x !== t))}>
              {t}
            </KapiuaraTag>
          ))}
          {tags.length === 0 && <span className="kapiuara-muted">Sin tags</span>}
        </div>
      </DemoCard>
    </DemoPage>
  );
};
