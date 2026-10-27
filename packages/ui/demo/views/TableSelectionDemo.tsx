import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import {
  KapiTable,
  type KapiTableColumn,
  type KapiTableSelectionPreset
} from "../../src/components/data/KapiTable";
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

/** Condiciones del menú de la cabecera: tildan, entre las filas que recibe la tabla, las que las cumplen. */
const PRESETS: KapiTableSelectionPreset<Person>[] = [
  { id: "derecho", label: "Derecho", match: (p) => p.career === "Derecho" },
  { id: "primero", label: "Primer año", match: (p) => p.year === 1 },
  { id: "sin-coincidencias", label: "Sexto año", match: (p) => p.year === 6 }
];

export const TableSelectionDemo = () => {
  const [selected, setSelected] = useState<number[]>([]);
  return (
    <DemoPage
      title="Selección por rango y por condición"
      subtitle="Tilda una fila y usa Shift+clic en otra para seleccionar el rango, o elige una condición en el menú de la cabecera"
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
          selectionPresets={PRESETS}
          selectedIds={selected}
          onSelectedIdsChange={(ids) => setSelected(ids as number[])}
        />
      </DemoCard>
    </DemoPage>
  );
};

export default TableSelectionDemo;
