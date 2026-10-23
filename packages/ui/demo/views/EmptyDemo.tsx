import { Inbox, SearchX } from "lucide-react";
import { KapiButton, KapiEmpty } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

export const EmptyDemo = () => (
  <DemoPage title="Estado vacío" subtitle="KapiEmpty: ícono, título, descripción y acción opcionales.">
    <SectionTitle>Completo</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty
        icon={<Inbox size={26} strokeWidth={1.8} />}
        title="Todavía no hay trámites"
        description="Cuando inicies un trámite, vas a poder seguirlo desde acá."
        action={<KapiButton variant="primary">Iniciar trámite</KapiButton>}
      />
    </div>

    <SectionTitle>Sin resultados de búsqueda</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty
        icon={<SearchX size={26} strokeWidth={1.8} />}
        title="Sin resultados"
        description="Probá con otro término o quitá algún filtro."
      />
    </div>

    <SectionTitle>Mínimo (sólo título)</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty title="No hay nada para mostrar" />
    </div>
  </DemoPage>
);
