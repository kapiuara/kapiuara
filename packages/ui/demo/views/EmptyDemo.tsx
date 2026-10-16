import { Inbox, SearchX } from "lucide-react";
import { CapyButton, CapyEmpty } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

export const EmptyDemo = () => (
  <DemoPage title="Estado vacío" subtitle="CapyEmpty: ícono, título, descripción y acción opcionales.">
    <SectionTitle>Completo</SectionTitle>
    <div className="capy-card">
      <CapyEmpty
        icon={<Inbox size={26} strokeWidth={1.8} />}
        title="Todavía no hay trámites"
        description="Cuando inicies un trámite, vas a poder seguirlo desde acá."
        action={<CapyButton variant="primary">Iniciar trámite</CapyButton>}
      />
    </div>

    <SectionTitle>Sin resultados de búsqueda</SectionTitle>
    <div className="capy-card">
      <CapyEmpty
        icon={<SearchX size={26} strokeWidth={1.8} />}
        title="Sin resultados"
        description="Probá con otro término o quitá algún filtro."
      />
    </div>

    <SectionTitle>Mínimo (sólo título)</SectionTitle>
    <div className="capy-card">
      <CapyEmpty title="No hay nada para mostrar" />
    </div>
  </DemoPage>
);
