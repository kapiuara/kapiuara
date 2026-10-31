import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiSegmented } from "../../src/components/inputs/KapiSegmented";
import { KapiSelect } from "../../src/components/inputs/KapiSelect";
import { kapiToast } from "../../src/components/feedback/toastStore";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Person = { id: number; name: string; career: string; year: number };

const CAREERS = ["Arquitectura", "Legales", "Operaciones", "Administración", "Atención"];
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
  { key: "career", label: "Especialidad", width: 180 },
  { key: "year", label: "Año", width: 80, align: "right" }
];

type Placement = "top" | "bottom";

/**
 * Catálogo que en una app real vive en el servidor. La acción masiva necesita elegir de acá, así
 * que el select de la barra carga sus opciones igual que cualquier otro: no hace falta nada nuevo
 * de la librería, porque `bulkActions` recibe cualquier contenido.
 */
const buscarEspecialidads = async (query: string, { signal }: { signal: AbortSignal }) => {
  await new Promise((r) => setTimeout(r, 400));
  if (signal.aborted) return [];
  const q = query.trim().toLowerCase();
  return CAREERS.filter((c) => !q || c.toLowerCase().includes(q)).map((c) => ({
    value: c,
    label: c
  }));
};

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
              {/* `size="sm"` en las tres acciones: la barra es densa y su botón "Limpiar" ya es
                  `sm`, así que un control en el tamaño por defecto queda 8px más alto que el resto. */}
              <KapiButton
                size="sm"
                onClick={() => {
                  window.alert(`Exportar ${ids.length} filas: ${ids.join(", ")}`);
                  clear();
                }}
              >
                Exportar
              </KapiButton>
              {/* Un select asíncrono DENTRO de la barra: elegir el destino de la acción masiva
                  pidiendo el catálogo al servidor. Es el mismo `loadOptions` de siempre. */}
              <KapiSelect
                value={null}
                onChange={(especialidad) => {
                  if (!especialidad) return;
                  kapiToast.success(`Pasé ${ids.length} participantes a ${especialidad}`);
                  clear();
                }}
                loadOptions={buscarEspecialidads}
                placeholder="Mover a la especialidad…"
                size="sm"
                aria-label="Especialidad destino de la selección"
              />
              <KapiButton
                size="sm"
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
