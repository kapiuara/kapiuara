import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Carrera = { id: string; nombre: string; resolucion: string; tipo: string };
type Plan = { id: string; nombre: string; letra: string; estado: string };

const CARRERAS: Carrera[] = [
  {
    id: "c7",
    nombre: "Profesorado de Enseñanza Superior",
    resolucion: "1093/23",
    tipo: "Ciclo de profesorado"
  },
  {
    id: "c8",
    nombre: "Licenciatura en Gestión de la Educación",
    resolucion: "0412/19",
    tipo: "Licenciatura"
  },
  { id: "c9", nombre: "Abogacía", resolucion: "0791/88", tipo: "Grado" },
  { id: "c10", nombre: "Contador Público", resolucion: "1516/15", tipo: "Grado" },
  { id: "c11", nombre: "Tecnicatura en Gestión Universitaria", resolucion: "0638/03", tipo: "Pregrado" },
  { id: "c12", nombre: "Arquitectura", resolucion: "1034/07", tipo: "Grado" }
];

const PLANES: Plan[] = [
  { id: "219", nombre: "2021", letra: "B", estado: "Activo vigente" },
  { id: "205", nombre: "Plan 791", letra: "PV", estado: "Activo no vigente" },
  { id: "193", nombre: "2015", letra: "A", estado: "Activo no vigente" },
  { id: "137", nombre: "Sin plan", letra: "0", estado: "No implementada" }
];

const COLUMNS: KapiTableColumn<Carrera>[] = [
  { key: "nombre", label: "Carrera", flex: true },
  { key: "resolucion", label: "Resolución", width: 140 },
  { key: "tipo", label: "Tipo", width: 200 }
];

const PLAN_COLUMNS: KapiTableColumn<Plan>[] = [
  { key: "id", label: "Id plan", width: 100 },
  { key: "nombre", label: "Nombre", flex: true },
  { key: "letra", label: "Letra", width: 90 },
  { key: "estado", label: "Estado", width: 200 }
];

/**
 * Filas expandibles con una tabla anidada, abiertas la 1ª y la 3ª: sus paneles caen en una posición par
 * y en una impar del `<tbody>`, que es lo que antes los hacía verse distintos. Tienen que verse
 * iguales, y las filas de abajo seguir la cebra que tenían.
 */
export const TableExpandDemo = () => (
  <DemoPage
    title="Tabla: filas expandibles"
    subtitle="El detalle de una fila se abre en un panel propio, igual debajo de una fila par o impar, y una tabla anidada se ve como una tarjeta con su propia cebra."
  >
    <DemoCard title="Dos filas abiertas: el panel se ve igual en las dos">
      <KapiTable
        keyField="id"
        columns={COLUMNS}
        rows={CARRERAS}
        defaultExpandedIds={["c7", "c9"]}
        renderSubComponent={() => <KapiTable keyField="id" columns={PLAN_COLUMNS} rows={PLANES} />}
      />
    </DemoCard>
  </DemoPage>
);

export default TableExpandDemo;
