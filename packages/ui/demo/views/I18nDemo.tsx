import { useState } from "react";
import {
  KapiBreadcrumb,
  KapiCalendar,
  KapiField,
  KapiInput,
  KapiLocaleProvider,
  KapiPagination,
  KapiSegmented,
  KapiTabs,
  type KapiLabelOverrides
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

// Fuera del render: un objeto nuevo por render re-renderizaría a todos los consumidores.
const ENGLISH: KapiLabelOverrides = {
  calendar: { prevMonth: "Previous month", nextMonth: "Next month" },
  pagination: {
    rowsPerPage: "Rows per page",
    firstPage: "First page",
    prevPage: "Previous page",
    nextPage: "Next page",
    lastPage: "Last page",
    of: "of",
    nav: "Pagination"
  }
};

// Mes fijo (el de la fecha congelada de la regresión visual): la captura no depende del día.
const MONTH = new Date(2026, 0, 1);

const TABS = [
  { id: "datos", label: "Datos" },
  { id: "notas", label: "Notas", count: 14760 },
  { id: "docs", label: "Documentos" }
];

const SEGMENTS = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bajas", label: "Bajas" }
];

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const RtlBlock = () => {
  const [tab, setTab] = useState("datos");
  const [seg, setSeg] = useState("todos");
  const [page, setPage] = useState(2);
  return (
    <div className="kapi-card kapi-stack" dir="rtl" style={{ padding: "16px 18px" }}>
      <KapiBreadcrumb
        items={[
          { label: "Inicio", onClick: () => {} },
          { label: "Personas", onClick: () => {} },
          { label: "Ana Pérez" }
        ]}
      />
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Secciones (RTL)" />
      <KapiSegmented items={SEGMENTS} value={seg} onChange={setSeg} aria-label="Filtro (RTL)" />
      <KapiField label="Monto">
        <KapiInput inputMode="decimal" prefix="$" placeholder="0,00" />
      </KapiField>
      <KapiPagination
        aria-label="Paginación (RTL)"
        page={page}
        pageSize={10}
        total={248}
        onPageChange={setPage}
      />
      <KapiCalendar defaultMonth={MONTH} aria-label="Calendario (RTL)" />
    </div>
  );
};

/** Locale de formatos, primer día de la semana y dirección del texto (RTL). */
export const I18nDemo = () => (
  <DemoPage
    title="Idioma, semana y RTL"
    subtitle="KapiLocaleProvider: locale de los formatos, weekStartsOn y dir. Sin provider: castellano, lunes y LTR."
  >
    <SectionTitle>Semana: lunes (default) y domingo (en-US)</SectionTitle>
    <div className="kapi-cluster" style={{ alignItems: "flex-start" }}>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiCalendar defaultMonth={MONTH} aria-label="Calendario en castellano" />
      </div>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiLocaleProvider locale="en-US" labels={ENGLISH}>
          <KapiCalendar defaultMonth={MONTH} aria-label="Calendar in English" />
        </KapiLocaleProvider>
      </div>
    </div>

    <SectionTitle>Números con el locale del provider</SectionTitle>
    <div className="kapi-card kapi-stack" style={{ padding: "12px 18px 16px" }}>
      <KapiTabs items={TABS} defaultValue="datos" aria-label="Contador en castellano" />
      <KapiLocaleProvider locale="en-US" labels={ENGLISH}>
        <KapiTabs items={TABS} defaultValue="datos" aria-label="Counter in English" />
      </KapiLocaleProvider>
    </div>

    <SectionTitle>Dirección de derecha a izquierda (dir=&quot;rtl&quot;)</SectionTitle>
    <RtlBlock />
  </DemoPage>
);
