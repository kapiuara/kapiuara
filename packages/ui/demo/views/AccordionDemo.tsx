import { useState } from "react";
import { KapiAccordion, type KapiAccordionItem } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const ITEMS: KapiAccordionItem[] = [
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

const ITEMS_MULTI: KapiAccordionItem[] = [
  {
    id: "beca",
    title: "¿Cómo pido una beca?",
    content: "Desde Trámites > Becas, adjuntá la documentación y seguí el estado desde el mismo trámite."
  },
  {
    id: "constancia",
    title: "Constancias y certificados",
    content:
      "Las constancias de participante regular se emiten en el momento; los analíticos tardan 72 horas."
  },
  {
    id: "equivalencias",
    title: "Equivalencias de otra institución",
    content: "Presentá el programa sellado de cada materia. La sección responde dentro del cuatrimestre."
  }
];

const ITEMS_CONTROLLED: KapiAccordionItem[] = [
  {
    id: "clave",
    title: "Olvidé mi clave de acceso",
    content: "Usá «Recuperar clave» con tu correo institucional; el enlace vence a las dos horas."
  },
  {
    id: "mail",
    title: "No me llegan los avisos por correo",
    content: "Revisá la carpeta de no deseados y confirmá tu dirección en Configuración > Notificaciones."
  },
  {
    id: "soporte",
    title: "Contactar a soporte",
    content: "Evaluación de ayuda responde de lunes a viernes de 9 a 18; dejá tu número de trámite."
  }
];

export const AccordionDemo = () => {
  const [open, setOpen] = useState<string[]>(["soporte"]);
  return (
    <DemoPage
      title="Acordeón"
      subtitle="KapiAccordion: un ítem abierto a la vez o varios; interno o controlado."
    >
      <DemoCard title="Un ítem abierto (por defecto)">
        <div style={{ maxWidth: 560 }}>
          <KapiAccordion items={ITEMS} defaultOpenIds={["inscripcion"]} />
        </div>
      </DemoCard>

      <DemoCard title="Varios ítems abiertos">
        <div style={{ maxWidth: 560 }}>
          <KapiAccordion items={ITEMS_MULTI} single={false} defaultOpenIds={["beca", "constancia"]} />
        </div>
      </DemoCard>

      <DemoCard title="Controlado">
        <div style={{ maxWidth: 560 }}>
          <KapiAccordion items={ITEMS_CONTROLLED} openIds={open} onOpenIdsChange={setOpen} />
          <p className="kapi-muted" style={{ marginTop: 8 }}>
            Abiertos: {open.length ? open.join(", ") : "ninguno"}
          </p>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
