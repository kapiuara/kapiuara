import { useCallback, useEffect, useRef, useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import {
  KapiTable,
  type KapiTableColumn,
  type KapiTableSelectionPreset
} from "../../src/components/data/KapiTable";
import { KapiBulkBar } from "../../src/components/feedback/KapiBulkBar";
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
  { key: "career", label: "Especialidad", width: 180 },
  { key: "year", label: "Año", width: 80, align: "right" }
];

/** Condiciones del menú de la cabecera: tildan, entre las filas que recibe la tabla, las que las cumplen. */
const PRESETS: KapiTableSelectionPreset<Person>[] = [
  { id: "derecho", label: "Legales", match: (p) => p.career === "Legales" },
  { id: "primero", label: "Primer año", match: (p) => p.year === 1 },
  { id: "sin-coincidencias", label: "Sexto año", match: (p) => p.year === 6 }
];

const PAGE_SIZE = 5;

/* El «servidor» del demo: contesta siempre lo mismo (sin azar ni reloj) tras una espera fija. */
const SERVER_TOTAL = 1240;
const SERVER_DELAY_MS = 1200;

export const TableSelectionDemo = () => {
  const [selected, setSelected] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSelected, setPageSelected] = useState<number[]>([]);
  /* «Todas» es un modo del consumidor: no es una lista de ids, y selectedIds no lo refleja. */
  const [allSelected, setAllSelected] = useState(false);
  /* Condición remota: el número lo da el «servidor» y resolverla también es del consumidor. */
  const [serverTotal, setServerTotal] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /* El contador llega con retraso: mientras `serverTotal` es null el ítem va `pending` (sin número). */
  const requestTotal = useCallback(() => {
    clearTimeout(timer.current);
    setServerTotal(null);
    timer.current = setTimeout(() => setServerTotal(SERVER_TOTAL), SERVER_DELAY_MS);
  }, []);
  useEffect(() => {
    requestTotal();
    return () => clearTimeout(timer.current);
  }, [requestTotal]);
  const remotePresets: KapiTableSelectionPreset<Person>[] = [
    ...PRESETS,
    {
      id: "servidor",
      label: "Todas las inscriptas",
      count: serverTotal ?? 0,
      pending: serverTotal === null,
      onSelect: () => setResolved(true)
    }
  ];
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
      <DemoCard title="Condición que resuelve el servidor">
        <p className="kapi-muted">
          El número de «Todas las inscriptas» ({SERVER_TOTAL}) no sale de las {ROWS.length} filas de la tabla,
          así que pedirlo y resolverlo es de esta vista. Mientras el número no llegó, el ítem va en{" "}
          <code className="kapi-code">pending</code>: deshabilitado, cargando y sin contador. Sólo se ve con
          el menú abierto, porque elegir un ítem lo cierra. Al llegar el número, elegirlo llama a{" "}
          <code className="kapi-code">onSelect</code> y no toca <code className="kapi-code">selectedIds</code>
          .
        </p>
        <div className="kapi-row" style={{ alignItems: "center", gap: 12 }}>
          <KapiButton onClick={requestTotal} disabled={serverTotal === null}>
            Volver a pedir el total
          </KapiButton>
          {resolved && <strong>Resuelta en el servidor: {SERVER_TOTAL} seleccionadas</strong>}
        </div>
        <KapiTable
          columns={COLUMNS}
          rows={ROWS}
          selectable
          selectionPresets={remotePresets}
          selectedIds={[]}
          onSelectedIdsChange={() => setResolved(false)}
        />
      </DemoCard>
      <DemoCard title="Seleccionar todo el dataset">
        <p className="kapi-muted">
          La tabla sólo recibe la página actual ({PAGE_SIZE} de {ROWS.length}). Tilda la cabecera y acepta la
          oferta: la tabla avisa con <code className="kapi-code">dataset.onSelect</code> y no toca{" "}
          <code className="kapi-code">selectedIds</code>; «todas» es un estado de esta vista.
        </p>
        {(allSelected || pageSelected.length > 0) && (
          <KapiBulkBar
            placement="top"
            count={allSelected ? ROWS.length : pageSelected.length}
            countLabel={(n) => (allSelected ? `Todas: ${n} seleccionadas` : `${n} seleccionadas`)}
            onClear={() => {
              setPageSelected([]);
              setAllSelected(false);
            }}
          />
        )}
        <KapiTable
          columns={COLUMNS}
          rows={ROWS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          selectable
          selectedIds={pageSelected}
          onSelectedIdsChange={(ids) => {
            setPageSelected(ids as number[]);
            setAllSelected(false);
          }}
          pagination={{ page, pageSize: PAGE_SIZE, total: ROWS.length, onPageChange: setPage }}
          dataset={{
            total: ROWS.length,
            selected: allSelected,
            onSelect: () => setAllSelected(true),
            onClear: () => setAllSelected(false)
          }}
        />
      </DemoCard>
    </DemoPage>
  );
};

export default TableSelectionDemo;
