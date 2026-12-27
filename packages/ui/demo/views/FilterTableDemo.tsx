import { useEffect, useState } from "react";
import { Clock, Plus } from "lucide-react";
import {
  KapiButton,
  KapiFilterTable,
  type KapiFilterTableFilter,
  type KapiFilterTableQuery,
  type KapiTableColumn
} from "../../src";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Course = { id: number; name: string; teacher: string; room: string; shift: string };

const NAMES = ["Álgebra", "Anatomía", "Bioquímica", "Contabilidad", "Derecho civil", "Estadística"];
const TEACHERS = ["Ana Rossi", "Luis Pérez", "Eva Díaz", "Hugo Sosa", "Inés Paz"];
const COURSES: Course[] = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  name: `${NAMES[i % NAMES.length] ?? ""} ${1 + Math.floor(i / NAMES.length)}`,
  teacher: TEACHERS[i % TEACHERS.length] ?? "",
  room: `Aula ${1 + (i % 11)}`,
  shift: i % 3 === 0 ? "Noche" : "Mañana"
}));

const COLUMNS: KapiTableColumn<Course>[] = [
  { key: "name", label: "Materia", flex: true, minWidth: 180, sortable: true },
  { key: "teacher", label: "Docente", width: 180, sortable: true },
  { key: "room", label: "Aula", width: 120 },
  { key: "shift", label: "Turno", width: 120 }
];

const FILTERS: KapiFilterTableFilter<Course>[] = [
  { id: "shift", label: "Turno", allLabel: "Todos", icon: <Clock size={14} /> },
  { id: "room", label: "Aula" },
  { id: "teacher", label: "Docente", allLabel: "Todos" }
];

const SHIFT_FILTER: KapiFilterTableFilter<Course>[] = [
  {
    id: "shift",
    label: "Turno",
    allLabel: "Todos",
    options: ["Mañana", "Noche"].map((value) => ({ value, label: value }))
  }
];

const PAGE_SIZE = 5;

/** Lo que haría la API: filtra, cuenta y corta la página. */
const answer = ({ search, filters }: KapiFilterTableQuery, page: number) => {
  const found = COURSES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!filters.shift || c.shift === filters.shift)
  );
  return { rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: found.length };
};

const START: KapiFilterTableQuery = { search: "", filters: {} };

const ServerTable = () => {
  const [query, setQuery] = useState(START);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(() => answer(START, 1));
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!stale) return;
    const id = window.setTimeout(() => {
      setData(answer(query, page));
      setStale(false);
    }, 700);
    return () => window.clearTimeout(id);
  }, [stale, query, page]);

  return (
    <KapiFilterTable
      manual
      aria-label="Materias del servidor"
      searchPlaceholder="Buscar materia"
      columns={COLUMNS}
      rows={data.rows}
      filters={SHIFT_FILTER}
      query={query}
      onQueryChange={(next) => {
        setQuery(next);
        setPage(1);
        setStale(true);
      }}
      stale={stale}
      pagination={{
        page,
        pageSize: PAGE_SIZE,
        total: data.total,
        onPageChange: (next) => {
          setPage(next);
          setStale(true);
        }
      }}
      mobileCards
    />
  );
};

export const FilterTableDemo = () => (
  <DemoPage
    title="Tabla con buscador y filtros"
    subtitle="La barra y la tabla en un solo componente. Filtra las filas que recibe, o avisa para que filtre el servidor."
  >
    <DemoCard title="Local: las opciones de cada filtro salen de las filas">
      <KapiFilterTable
        aria-label="Materias"
        searchPlaceholder="Buscar materia o docente"
        columns={COLUMNS}
        rows={COURSES}
        filters={FILTERS}
        barActions={
          <KapiButton tone="primary" icon={<Plus size={16} />}>
            Agregar
          </KapiButton>
        }
        exportXlsx={{ fileName: "materias" }}
        pagination={{ mode: "client", defaultPageSize: 5 }}
        mobileCards
      />
    </DemoCard>
    <DemoCard title="Servidor (manual): avisa lo elegido y las filas viejas quedan atenuadas mientras responde">
      <ServerTable />
    </DemoCard>
  </DemoPage>
);
