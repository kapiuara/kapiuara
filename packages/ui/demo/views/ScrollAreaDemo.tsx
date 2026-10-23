import { useState } from "react";
import { KapiuaraScrollArea, KapiuaraTabs } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const CHIPS = Array.from({ length: 16 }, (_, i) => `Etiqueta ${i + 1}`);
const ROWS = Array.from({ length: 14 }, (_, i) => `Fila ${i + 1}`);
const TABS = [
  "Resumen",
  "Documentos",
  "Historial",
  "Pagos",
  "Comentarios",
  "Adjuntos",
  "Auditoría",
  "Ajustes"
].map((label) => ({ id: label.toLowerCase(), label }));

export const ScrollAreaDemo = () => {
  const [tab, setTab] = useState("resumen");
  return (
    <DemoPage
      title="Scroll area"
      subtitle="KapiuaraScrollArea: desvanece sólo el borde con más contenido; click en el borde para paginar."
    >
      <DemoCard title="Horizontal">
        <KapiuaraScrollArea aria-label="Etiquetas" style={{ maxWidth: 420 }}>
          <div style={{ display: "flex", gap: 8, padding: 8, width: "max-content" }}>
            {CHIPS.map((c) => (
              <span key={c} className="kapiuara-badge" style={{ whiteSpace: "nowrap" }}>
                {c}
              </span>
            ))}
          </div>
        </KapiuaraScrollArea>
      </DemoCard>
      <DemoCard title="Vertical">
        <KapiuaraScrollArea axis="y" aria-label="Filas" style={{ height: 160, maxWidth: 260 }}>
          <ul style={{ margin: 0, padding: "8px 12px", listStyle: "none" }}>
            {ROWS.map((r) => (
              <li key={r} style={{ padding: "6px 0" }}>
                {r}
              </li>
            ))}
          </ul>
        </KapiuaraScrollArea>
      </DemoCard>
      <DemoCard title="KapiuaraTabs: la pestaña activa se revela">
        <div style={{ maxWidth: 360 }}>
          <KapiuaraTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones" />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
