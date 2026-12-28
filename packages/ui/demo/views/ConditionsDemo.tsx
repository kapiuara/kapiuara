import { useState } from "react";
import { ListFilter } from "lucide-react";
import {
  applyConditions,
  completeConditions,
  KapiButton,
  KapiCollapse,
  KapiConditionBuilder,
  KapiTable,
  type KapiCondition,
  type KapiConditionColumn
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/* Datos fijos: esta pantalla entra a la regresión visual. */
const NOMBRES = ["Ana Paz", "Luis Sosa", "Marta Ríos", "José Paz", "Inés Vidal", "Raúl Costa"];
const SEDES = ["Montevideo", "Salto", "Punta del Este"];
const FILAS = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  nombre: NOMBRES[i % NOMBRES.length]!,
  sede: SEDES[(i * 5) % 3]!,
  importe: 500 + ((i * 370) % 4000),
  alta: `2026-${String(1 + (i % 12)).padStart(2, "0")}-15`,
  activo: i % 4 !== 0
}));
const COLUMNAS: KapiConditionColumn[] = [
  { key: "nombre", label: "Nombre", type: "text" },
  { key: "sede", label: "Sede", type: "options", options: SEDES.map((s) => ({ value: s, label: s })) },
  { key: "importe", label: "Importe", type: "number" },
  { key: "alta", label: "Alta", type: "date" },
  { key: "activo", label: "Activo", type: "boolean" }
];

export const ConditionsDemo = () => {
  const [abierto, setAbierto] = useState(true);
  const [condiciones, setCondiciones] = useState<KapiCondition[]>([
    { id: "1", join: "and", column: "nombre", op: "contains", value: "paz" },
    { id: "2", join: "or", column: "sede", op: "in", values: ["Salto"] },
    { id: "3", join: "and", column: "importe", op: "between", value: 1000, to: 3000 }
  ]);
  const cuantas = completeConditions(condiciones, COLUMNAS).length;
  const filas = applyConditions(FILAS, condiciones, COLUMNAS);
  return (
    <DemoPage
      title="Filtro por condiciones"
      subtitle="Columna, comparación y valor; las que hagan falta, unidas con «y» u «o»."
    >
      <DemoCard title="Filtro avanzado de un listado">
        <KapiButton
          variant={cuantas > 0 ? "tonal" : "outline"}
          icon={<ListFilter size={15} />}
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          {cuantas > 0 ? `Condiciones (${cuantas})` : "Condiciones"}
        </KapiButton>
        <KapiCollapse open={abierto}>
          <KapiConditionBuilder columns={COLUMNAS} value={condiciones} onChange={setCondiciones} />
        </KapiCollapse>
        <KapiTable
          keyField="id"
          rows={filas}
          mobileCards="compact"
          columns={[
            { key: "nombre", label: "Nombre", flex: true },
            { key: "sede", label: "Sede" },
            { key: "importe", label: "Importe", align: "end" },
            { key: "alta", label: "Alta" },
            { key: "activo", label: "Activo", render: (f) => (f.activo ? "Sí" : "No") }
          ]}
        />
      </DemoCard>
      <DemoCard title="Vacío, con un tope de tres">
        <KapiConditionBuilder columns={COLUMNAS} max={3} labels={{ title: "Condiciones con tope" }} />
      </DemoCard>
    </DemoPage>
  );
};
