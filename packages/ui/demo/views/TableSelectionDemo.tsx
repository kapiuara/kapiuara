import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Person = { id: number; name: string; career: string; year: number };

const CAREERS = ["Arquitectura", "Derecho", "Medicina", "Contador Público", "Psicología"];
const NAMES = [
  "Ana Pérez",
  "Bruno Silva",
  "Carla Gómez",
  "Diego Rodríguez",
  "Elena Martínez",
  "Facundo López",
  "Gabriela Díaz",
  "Hugo Fernández",
  "Inés Castro",
  "Joaquín Ramos",
  "Karina Vega",
  "Lucas Méndez",
  "Marina Suárez",
  "Nicolás Acosta",
  "Valeria Núñez"
];

const ROWS: Person[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  career: CAREERS[i % CAREERS.length] ?? "",
  year: (i % 5) + 1
}));

const COLUMNS: KapiTableColumn<Person>[] = [
  { key: "name", label: "Nombre", flex: true },
  { key: "career", label: "Carrera", width: 180 },
  { key: "year", label: "Año", width: 80, align: "right" }
];

export const TableSelectionDemo = () => {
  const [selected, setSelected] = useState<number[]>([]);
  return (
    <DemoPage
      title="Selección por rango"
      subtitle="Tildá una fila, después Shift+clic en otra para seleccionar el rango"
    >
      <DemoCard title="Tabla con selección">
        <div className="kapi-row" style={{ alignItems: "center", gap: 12 }}>
          <strong>{selected.length} seleccionadas</strong>
          <KapiButton onClick={() => setSelected([])} disabled={selected.length === 0}>
            Limpiar selección
          </KapiButton>
        </div>
        <KapiTable
          columns={COLUMNS}
          rows={ROWS}
          selectable
          selectedIds={selected}
          onSelectedIdsChange={(ids) => setSelected(ids as number[])}
        />
      </DemoCard>
    </DemoPage>
  );
};

export default TableSelectionDemo;
