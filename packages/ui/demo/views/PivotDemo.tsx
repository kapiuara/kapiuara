import { useState } from "react";
import {
  applyColumnFilters,
  KapiButton,
  KapiColumnPicker,
  KapiPivot,
  KapiTable,
  type KapiColumnPickerColumn,
  type KapiColumnPickerItem,
  type KapiPivotValue
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/* Datos fijos: esta pantalla entra a la regresión visual. */
const SEDES = ["Montevideo", "Salto", "Punta del Este"];
const AREAS = ["Tecnología", "Atención", "Legales"];
const ESTADOS = ["Abierto", "En curso", "Cerrado", null];
const DATOS = Array.from({ length: 360 }, (_, i) => ({
  id: i + 1,
  sede: SEDES[i % 3],
  area: AREAS[(i * 7 + (i % 5)) % 3],
  anio: String(2024 + (Math.floor(i / 3) % 3)),
  estado: ESTADOS[(i * 3 + (i % 7)) % 4],
  pedidos: 1 + (i % 4),
  horas: ((i * 13) % 40) / 4
}));

const DIMENSIONES = [
  { key: "sede", label: "Sede" },
  { key: "area", label: "Área" },
  { key: "anio", label: "Año" },
  { key: "estado", label: "Estado" }
];
const MEDIDAS = [
  { key: "pedidos", label: "Pedidos" },
  { key: "horas", label: "Horas" }
];
const INICIAL: KapiPivotValue = {
  rows: ["sede", "area"],
  columns: ["anio"],
  measures: ["pedidos", "horas"],
  filters: { estado: ["Abierto", "En curso"] }
};

export const PivotDemo = () => (
  <DemoPage title="Tabla dinámica" subtitle="Repartir campos en filas, columnas, medidas y filtros.">
    <DemoCard title="Pedidos por sede y año">
      <KapiPivot
        data={DATOS}
        dimensions={DIMENSIONES}
        measures={MEDIDAS}
        defaultValue={INICIAL}
        defaultExpanded
        toolbarActions={<KapiButton size="sm">Exportar</KapiButton>}
      />
    </DemoCard>
  </DemoPage>
);

const COLUMNAS: KapiColumnPickerColumn[] = [
  { key: "sede", label: "Sede", type: "options", options: SEDES.map((s) => ({ value: s, label: s })) },
  { key: "area", label: "Área", type: "text" },
  {
    key: "anio",
    label: "Año",
    type: "options",
    options: ["2024", "2025", "2026"].map((a) => ({ value: a, label: a }))
  },
  { key: "estado", label: "Estado", type: "text" },
  { key: "horas", label: "Horas", type: "number" }
];

export const ColumnPickerDemo = () => {
  const [elegidas, setElegidas] = useState<KapiColumnPickerItem[]>([
    { key: "anio", filter: { values: ["2025", "2026"] } },
    { key: "sede" },
    { key: "horas", filter: { from: 8 } }
  ]);
  const filas = applyColumnFilters(DATOS, elegidas, COLUMNAS);
  return (
    <DemoPage title="Elegir columnas" subtitle="Elegir, ordenar y filtrar las columnas en el mismo lugar.">
      <DemoCard title="Columnas del listado">
        <KapiColumnPicker columns={COLUMNAS} value={elegidas} onChange={setElegidas} />
        <KapiTable
          keyField="id"
          rows={filas.slice(0, 8)}
          columns={elegidas.map(({ key }) => ({
            key: key as "sede",
            label: COLUMNAS.find((c) => c.key === key)!.label
          }))}
        />
      </DemoCard>
      <DemoCard title="«Agregar columna» en su propia línea (addPlacement start)">
        <KapiColumnPicker columns={COLUMNAS} addPlacement="start" />
      </DemoCard>
    </DemoPage>
  );
};
