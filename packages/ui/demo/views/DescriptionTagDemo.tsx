import { useState } from "react";
import { BookOpen } from "lucide-react";
import { KapiDescriptionList, KapiList, KapiTag, type KapiTagTone } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: KapiTagTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

const DATOS = [
  { label: "Nombre", value: "Ana Pérez" },
  { label: "Documento", value: "4.123.456-7" },
  { label: "Especialidad", value: "Especialización en Atención" },
  { label: "Estado", value: "Activo" },
  { label: "Correo", value: "ana.perez@example.com" },
  { label: "Ingreso", value: "01 mar 2025" }
];

export const DescriptionTagDemo = () => {
  const [tags, setTags] = useState(["Becado", "Intercambio", "Deportista", "Tutor"]);
  return (
    <DemoPage
      title="Descripción y tags"
      subtitle="KapiDescriptionList (clave/valor) y KapiTag (chip removible)."
    >
      <DemoCard title="KapiDescriptionList · apilada">
        <div style={{ maxWidth: 420 }}>
          <KapiDescriptionList items={DATOS.slice(0, 4)} />
        </div>
      </DemoCard>

      <DemoCard title="KapiDescriptionList · 3 columnas">
        <KapiDescriptionList items={DATOS} columns={3} />
      </DemoCard>

      <DemoCard title="KapiDescriptionList · inline">
        <KapiDescriptionList items={DATOS.slice(0, 4)} inline />
      </DemoCard>

      <DemoCard title="KapiTag · tonos">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {TONES.map((t) => (
            <KapiTag key={t} tone={t}>
              {t}
            </KapiTag>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="KapiTag · tamaño sm e ícono">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <KapiTag size="sm" tone="primary">
            Pequeño
          </KapiTag>
          <KapiTag tone="info" icon={<BookOpen size={13} />}>
            Con ícono
          </KapiTag>
          <KapiTag size="sm" tone="success" icon={<BookOpen size={11} />} onRemove={() => {}}>
            Sm + ícono + ×
          </KapiTag>
        </div>
      </DemoCard>

      <DemoCard title="KapiTag · removibles">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {tags.map((t) => (
            <KapiTag key={t} tone="primary" onRemove={() => setTags((p) => p.filter((x) => x !== t))}>
              {t}
            </KapiTag>
          ))}
          {tags.length === 0 && <span className="kapi-muted">Sin tags</span>}
        </div>
      </DemoCard>

      <DemoCard title="KapiList · lista simple con divided">
        <KapiList divided aria-label="Obligatorias pendientes">
          <li>Álgebra lineal</li>
          <li>Física II</li>
          <li>Taller de tesis</li>
        </KapiList>
        <KapiList marker="disc" aria-label="Motivos">
          <li>Contraseña vencida.</li>
          <li>Segundo factor de autenticación sin configurar.</li>
        </KapiList>
        <span className="kapi-muted">
          Sin viñetas ni relleno; <code>divided</code> suma relleno a cada fila y una línea entre filas.
        </span>
      </DemoCard>
      <DemoCard title='2.2 · KapiList divided density="relaxed": filas con avatar y dos renglones'>
        <KapiList divided density="relaxed" aria-label="Personas">
          <li>Fernández, Lucía · Ingeniería</li>
          <li>Pérez, Ana · Derecho</li>
          <li>Rodríguez, Beto · Medicina</li>
        </KapiList>
      </DemoCard>
    </DemoPage>
  );
};
