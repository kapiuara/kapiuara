import { Inbox, SearchX } from "lucide-react";
import { KapiuaraButton, KapiuaraEmpty } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="kapiuara-subtitle">{children}</h2>
);

export const EmptyDemo = () => (
  <DemoPage title="Estado vacío" subtitle="KapiuaraEmpty: ícono, título, descripción y acción opcionales.">
    <SectionTitle>Completo</SectionTitle>
    <div className="kapiuara-card">
      <KapiuaraEmpty
        icon={<Inbox size={26} strokeWidth={1.8} />}
        title="Todavía no hay trámites"
        description="Cuando inicies un trámite, vas a poder seguirlo desde acá."
        action={<KapiuaraButton variant="primary">Iniciar trámite</KapiuaraButton>}
      />
    </div>

    <SectionTitle>Sin resultados de búsqueda</SectionTitle>
    <div className="kapiuara-card">
      <KapiuaraEmpty
        icon={<SearchX size={26} strokeWidth={1.8} />}
        title="Sin resultados"
        description="Probá con otro término o quitá algún filtro."
      />
    </div>

    <SectionTitle>Mínimo (sólo título)</SectionTitle>
    <div className="kapiuara-card">
      <KapiuaraEmpty title="No hay nada para mostrar" />
    </div>
  </DemoPage>
);
