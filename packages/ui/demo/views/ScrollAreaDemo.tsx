import { useState } from "react";
import { KapiScrollArea, KapiTabs } from "@kapiuara/ui";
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

/** Nombres largos, como los de una pantalla de configuración real: en un teléfono no entran. */
const LONG_TABS = [
  "Vista general",
  "Configuración por nivel",
  "Vista efectiva de un plan",
  "Vencen pronto",
  "Catálogo"
].map((label, i) => ({ id: `t${i}`, label }));

export const ScrollAreaDemo = () => {
  const [tab, setTab] = useState("resumen");
  const [longTab, setLongTab] = useState("t2");
  return (
    <DemoPage
      title="Scroll area"
      subtitle="KapiScrollArea: desvanece sólo el borde con más contenido; click en el borde para paginar."
    >
      <DemoCard title="Horizontal">
        <KapiScrollArea aria-label="Etiquetas" style={{ maxWidth: 420 }}>
          <div style={{ display: "flex", gap: 8, padding: 8, width: "max-content" }}>
            {CHIPS.map((c) => (
              <span key={c} className="kapi-badge" style={{ whiteSpace: "nowrap" }}>
                {c}
              </span>
            ))}
          </div>
        </KapiScrollArea>
      </DemoCard>
      <DemoCard title="Vertical">
        <KapiScrollArea axis="y" aria-label="Filas" style={{ height: 160, maxWidth: 260 }}>
          <ul style={{ margin: 0, padding: "8px 12px", listStyle: "none" }}>
            {ROWS.map((r) => (
              <li key={r} style={{ padding: "6px 0" }}>
                {r}
              </li>
            ))}
          </ul>
        </KapiScrollArea>
      </DemoCard>
      <DemoCard title='KapiTabs overflow="scroll": la pestaña activa se revela'>
        <div style={{ maxWidth: 360 }}>
          <KapiTabs items={TABS} value={tab} onChange={setTab} overflow="scroll" aria-label="Secciones" />
        </div>
      </DemoCard>
      <DemoCard title="KapiTabs · desborde en un teléfono: chevrón y degradé en el borde con más">
        <p style={{ margin: "0 0 10px" }}>
          Una caja de 300px, como un teléfono: la activa (la tercera) se revela al montar, cada borde con más
          pestañas muestra su chevrón, y ninguna pestaña recorta su texto: la tira scrollea.
        </p>
        <div style={{ maxWidth: 300 }}>
          <KapiTabs
            items={LONG_TABS}
            value={longTab}
            onChange={setLongTab}
            overflow="scroll"
            aria-label="Vistas"
          />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
