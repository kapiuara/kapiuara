import { useState } from "react";
import {
  KapiBarChart,
  KapiBreadcrumb,
  KapiCalendar,
  KapiDataTable,
  KapiDatePicker,
  KapiDateRangePicker,
  KapiField,
  KapiHeatmap,
  KapiInput,
  KapiLineChart,
  KapiLocaleProvider,
  KapiPagination,
  KapiSegmented,
  KapiSlider,
  KapiTabs,
  KapiTooltip,
  type KapiLabelOverrides,
  type KapiTableColumn
} from "@kapiuara/ui";
import { Info } from "lucide-react";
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

// Datos fijos (regresión visual): categorías nominales (se espejan) y una serie en el tiempo (no).
const SEDES = ["Montevideo", "Salto", "Rivera", "Paysandú"];
const INSCRIPTOS = [{ id: "insc", label: "Inscriptos", values: [320, 180, 140, 95] }];
const MESES = ["Ene", "Feb", "Mar", "Abr", "May"];
const TENDENCIA = [{ id: "tr", label: "Trámites", values: [40, 55, 48, 70, 66] }];
const FRANJAS = ["8-10", "10-12", "12-14"];
const OCUPACION = [
  [2, 5, 3],
  [4, 1, 6]
];

type Persona = { id: number; nombre: string; legajo: number };
const PERSONAS: Persona[] = [
  { id: 1, nombre: "Ana Pérez", legajo: 10452 },
  { id: 2, nombre: "Bruno Díaz", legajo: 9871 }
];
const PERSONAS_COLS: KapiTableColumn<Persona>[] = [
  { key: "nombre", label: "Nombre" },
  { key: "legajo", label: "Legajo", align: "end" }
];

const FECHA = new Date(2026, 2, 9);
const RANGO = { from: new Date(2026, 2, 9), to: new Date(2026, 2, 20) };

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
      <KapiSlider label="Volumen" showValue defaultValue={30} />
      <KapiDataTable rows={PERSONAS} columns={PERSONAS_COLS} aria-label="Personas (RTL)" />
      <div className="kapi-cluster">
        <KapiTooltip label="Abre hacia el fin (izquierda en RTL)">
          <button type="button" className="kapi-btn kapi-btn--ghost" aria-label="Ayuda">
            <Info size={16} aria-hidden="true" />
          </button>
        </KapiTooltip>
      </div>
      <KapiBarChart title="Inscriptos por sede (barras: se espejan)" categories={SEDES} series={INSCRIPTOS} />
      <KapiBarChart
        title="Inscriptos por sede (acostado)"
        categories={SEDES}
        series={INSCRIPTOS}
        horizontal
      />
      <KapiLineChart
        title="Trámites por mes (el tiempo sigue de izquierda a derecha)"
        categories={MESES}
        series={TENDENCIA}
      />
      <KapiHeatmap title="Salas ocupadas" rows={["Lunes", "Martes"]} columns={FRANJAS} values={OCUPACION} />
    </div>
  );
};

/** El texto de las fechas sale del locale del provider: orden y separador de `Intl.DateTimeFormat`. */
const DateFormats = () => (
  <div className="kapi-cluster" style={{ alignItems: "flex-start" }}>
    <KapiField label="Castellano (sin provider)">
      <KapiDatePicker defaultValue={FECHA} />
    </KapiField>
    <KapiLocaleProvider locale="en-US">
      <KapiField label="en-US">
        <KapiDatePicker defaultValue={FECHA} />
      </KapiField>
    </KapiLocaleProvider>
    <KapiLocaleProvider locale="de">
      <KapiField label="de (rango)">
        <KapiDateRangePicker defaultValue={RANGO} />
      </KapiField>
    </KapiLocaleProvider>
  </div>
);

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

    <SectionTitle>Fechas escritas con el formato del locale</SectionTitle>
    <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
      <DateFormats />
    </div>

    <SectionTitle>Dirección de derecha a izquierda (dir=&quot;rtl&quot;)</SectionTitle>
    <RtlBlock />
  </DemoPage>
);
