import { useMemo } from "react";
import { CapyTable, type Column } from "../../src/components/data/CapyTable";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { usePersistentState } from "../../src/hooks/usePersistentState";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Persona = {
  id: number;
  legajo: string;
  nombre: string;
  documento: string;
  carrera: string;
  sede: string;
  estado: string;
  ingreso: string;
  email: string;
  telefono: string;
  observaciones: string;
};

const NOMBRES = [
  "Ana Pérez",
  "Bruno Díaz",
  "Carla Gómez",
  "Diego Ruiz",
  "Eva Soto",
  "Fede Luna",
  "Gala Vera"
];
const CARRERAS = ["Medicina", "Arquitectura", "Derecho", "Ingeniería", "Psicología"];
const SEDES = ["Montevideo", "Salto", "Maldonado"];
const ESTADOS = ["Activo", "Preinscripto", "Egresado", "Libre"];

const makeRows = (n: number): Persona[] =>
  Array.from({ length: n }, (_, i) => {
    const nombre = `${NOMBRES[i % NOMBRES.length] ?? ""} ${i + 1}`;
    return {
      id: i + 1,
      legajo: `A${1000 + i}`,
      nombre,
      documento: `${4000000 + i * 137}-${i % 10}`,
      carrera: CARRERAS[i % CARRERAS.length] ?? "",
      sede: SEDES[i % SEDES.length] ?? "",
      estado: ESTADOS[i % ESTADOS.length] ?? "",
      ingreso: `${2018 + (i % 8)}-0${1 + (i % 9)}-15`,
      email: `${nombre.toLowerCase().replace(/[^a-z]+/g, ".")}@ucu.edu.uy`,
      telefono: `09${(1000000 + i * 4231) % 10000000}`,
      observaciones: "Trámite en curso; documentación pendiente de revisión por Bedelía."
    };
  });

const COLUMNS: Column<Persona>[] = [
  { key: "legajo", label: "Legajo", width: 110, sticky: true, copyable: true, hideable: false },
  { key: "nombre", label: "Nombre", width: 200, sticky: true, hideable: false, sortable: true },
  { key: "documento", label: "Documento", width: 140 },
  { key: "carrera", label: "Carrera", width: 160, sortable: true },
  { key: "sede", label: "Sede", width: 130 },
  { key: "estado", label: "Estado", width: 130 },
  { key: "ingreso", label: "Ingreso", width: 120 },
  { key: "email", label: "Email", width: 260, copyable: true },
  { key: "telefono", label: "Teléfono", width: 130 },
  { key: "observaciones", label: "Observaciones", flex: true, minWidth: 160 }
];

export const TableToolsDemo = () => {
  const rows = useMemo(() => makeRows(30), []);
  // Visibilidad y anchos persistidos en localStorage: la preferencia de cada persona
  // sobrevive al refresh (igual que las tablas de UCU). Con key null quedarían en memoria.
  const [visibility, setVisibility, visReset] = usePersistentState<Record<string, boolean>>(
    "capy-demo:table-cols",
    { telefono: false, documento: false }
  );
  const [widths, setWidths, widthsReset] = usePersistentState<Record<string, number>>(
    "capy-demo:table-widths",
    {}
  );

  return (
    <DemoPage
      title="Columnas: mostrar/ocultar y redimensionar"
      subtitle="Armá una tabla con mucha información y dejá que cada persona elija qué ver. Legajo y Nombre no se pueden ocultar. Lo que elegís se guarda y vuelve tras recargar."
    >
      <DemoCard title="Menú “Columnas” + arrastre de bordes (preferencia persistida)">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
          <CapyButton
            size="sm"
            variant="ghost"
            onClick={() => {
              visReset.clear();
              widthsReset.clear();
            }}
          >
            Restablecer columnas
          </CapyButton>
        </div>
        <CapyTable
          columns={COLUMNS}
          rows={rows}
          columnToggle
          resizableColumns
          columnVisibility={visibility}
          onColumnVisibilityChange={setVisibility}
          columnWidths={widths}
          onColumnWidthsChange={setWidths}
          maxHeight="52vh"
        />
      </DemoCard>
    </DemoPage>
  );
};

export default TableToolsDemo;
