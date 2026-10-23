import { useState } from "react";
import { KapiuaraAccordion, type KapiuaraAccordionItem } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const ITEMS: KapiuaraAccordionItem[] = [
  {
    id: "inscripcion",
    title: "¿Cómo me inscribo a una materia?",
    content: "Desde Trámites > Inscripciones, elegí la materia y confirmá el horario."
  },
  {
    id: "baja",
    title: "¿Puedo darme de baja?",
    content: "Sí, hasta la fecha límite del calendario académico. Pasada esa fecha se requiere autorización."
  },
  {
    id: "arancel",
    title: "Aranceles y vencimientos",
    content: "Las cuotas vencen el día 10 de cada mes. Consultá el detalle en Cuenta corriente."
  },
  { id: "bloqueado", title: "Sección deshabilitada", content: "No se puede abrir.", disabled: true }
];

export const AccordionDemo = () => {
  const [open, setOpen] = useState<string[]>(["arancel"]);
  return (
    <DemoPage
      title="Acordeón"
      subtitle="KapiuaraAccordion: un ítem abierto a la vez o varios; interno o controlado."
    >
      <DemoCard title="Un ítem abierto (por defecto)">
        <div style={{ maxWidth: 560 }}>
          <KapiuaraAccordion items={ITEMS} defaultOpenIds={["inscripcion"]} />
        </div>
      </DemoCard>

      <DemoCard title="Varios ítems abiertos">
        <div style={{ maxWidth: 560 }}>
          <KapiuaraAccordion items={ITEMS} single={false} defaultOpenIds={["inscripcion", "baja"]} />
        </div>
      </DemoCard>

      <DemoCard title="Controlado">
        <div style={{ maxWidth: 560 }}>
          <KapiuaraAccordion items={ITEMS} openIds={open} onOpenIdsChange={setOpen} />
          <p className="kapiuara-muted" style={{ marginTop: 8 }}>
            Abiertos: {open.length ? open.join(", ") : "ninguno"}
          </p>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
