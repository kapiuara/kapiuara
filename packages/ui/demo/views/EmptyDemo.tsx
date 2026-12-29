import { useState } from "react";
import { Inbox, SearchX } from "lucide-react";
import { KapiButton, KapiEmpty, KapiTable } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

/** El reintento simula una carga que tarda y vuelve a fallar. */
const ErrorConReintento = () => {
  const [reintentando, setReintentando] = useState(false);
  return (
    <KapiEmpty
      tone="danger"
      title="No se pudieron cargar los trámites"
      description="Revisa tu conexión y vuelve a intentarlo."
      retrying={reintentando}
      onRetry={() => {
        setReintentando(true);
        setTimeout(() => setReintentando(false), 1200);
      }}
    />
  );
};

export const EmptyDemo = () => (
  <DemoPage title="Estado vacío" subtitle="KapiEmpty: ícono, título, descripción y acción opcionales.">
    <SectionTitle>Completo</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty
        icon={<Inbox size={26} strokeWidth={1.8} />}
        title="Todavía no hay trámites"
        description="Cuando inicies un trámite, vas a poder seguirlo desde acá."
        action={<KapiButton tone="primary">Iniciar trámite</KapiButton>}
      />
    </div>

    <SectionTitle>Sin resultados de búsqueda</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty
        icon={<SearchX size={26} strokeWidth={1.8} />}
        title="Sin resultados"
        description="Prueba con otro término o quita algún filtro."
      />
    </div>

    <SectionTitle>Mínimo (sólo título)</SectionTitle>
    <div className="kapi-card">
      <KapiEmpty title="No hay nada para mostrar" />
    </div>

    <SectionTitle>Dentro de una tabla</SectionTitle>
    <KapiTable<{ id: number; curso: string; docente: string; cupo: number }>
      rows={[]}
      keyField="id"
      columns={[
        { key: "curso", label: "Curso" },
        { key: "docente", label: "Docente" },
        { key: "cupo", label: "Cupo" }
      ]}
      emptyMessage={
        <KapiEmpty
          title="Sin cursos"
          description="No hay cursos en el período elegido. Prueba con otro período o quita alguno de los filtros aplicados."
        />
      }
    />

    <SectionTitle>Error con reintento</SectionTitle>
    <div className="kapi-card">
      <ErrorConReintento />
    </div>
  </DemoPage>
);
