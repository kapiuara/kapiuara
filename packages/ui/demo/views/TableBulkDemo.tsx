import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiSegmented } from "../../src/components/inputs/KapiSegmented";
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
  "Joaquín Ramos"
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

type Placement = "top" | "bottom";

export const TableBulkDemo = () => {
  const [selected, setSelected] = useState<number[]>([]);
  const [placement, setPlacement] = useState<Placement>("top");
  return (
    <DemoPage
      title="Acciones masivas"
      subtitle="Seleccioná filas: aparece una barra sticky con acciones sobre la selección"
    >
      <DemoCard title="Barra de acciones masivas">
        <KapiSegmented<Placement>
          aria-label="Posición de la barra de acciones"
          items={[
            { id: "top", label: "Arriba" },
            { id: "bottom", label: "Abajo" }
          ]}
          value={placement}
          onChange={setPlacement}
        />
        <KapiTable
          bulkActionsPlacement={placement}
          columns={COLUMNS}
          rows={ROWS}
          selectable
          selectedIds={selected}
          onSelectedIdsChange={(ids) => setSelected(ids as number[])}
          bulkActions={({ ids, clear }) => (
            <>
              <KapiButton
                onClick={() => {
                  window.alert(`Exportar ${ids.length} filas: ${ids.join(", ")}`);
                  clear();
                }}
              >
                Exportar
              </KapiButton>
              <KapiButton
                onClick={() => {
                  window.alert(`Cambiar estado de ${ids.length} filas: ${ids.join(", ")}`);
                  clear();
                }}
              >
                Cambiar estado
              </KapiButton>
              <KapiButton
                variant="danger"
                onClick={() => {
                  window.alert(`Eliminar ${ids.length} filas: ${ids.join(", ")}`);
                  clear();
                }}
              >
                Eliminar
              </KapiButton>
            </>
          )}
        />
      </DemoCard>
    </DemoPage>
  );
};

export default TableBulkDemo;
