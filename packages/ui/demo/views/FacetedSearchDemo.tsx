import { useMemo, useState } from "react";
import { KapiuaraTable, type KapiuaraTableColumn } from "../../src/components/data/KapiuaraTable";
import { KapiuaraFacetedSearch } from "../../src/components/inputs/KapiuaraFacetedSearch";
import {
  parseDateRangeValue,
  type KapiuaraFacet,
  type KapiuaraFacetChip
} from "../../src/components/inputs/facetedSearchLogic";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Tramite = { id: number; alumno: string; tipo: string; estado: string; fecha: string; urgente: boolean };

const TIPOS = ["Equivalencia", "Constancia", "Reválida", "Baja", "Cambio de carrera"];
const ESTADOS = ["Pendiente", "En revisión", "Aprobado", "Rechazado"];
const NOMBRES = [
  "Ana Pérez",
  "Bruno Díaz",
  "Carla Gómez",
  "Diego Ruiz",
  "Elena Suárez",
  "Fabián Núñez",
  "Gimena Ríos"
];

const ROWS: Tramite[] = Array.from({ length: 28 }, (_, i) => ({
  id: i + 1,
  alumno: NOMBRES[i % NOMBRES.length] ?? "",
  tipo: TIPOS[i % TIPOS.length] ?? "",
  estado: ESTADOS[(i * 3) % ESTADOS.length] ?? "",
  fecha: `2026-${String(1 + (i % 10)).padStart(2, "0")}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`,
  urgente: i % 4 === 0
}));

const COLUMNS: KapiuaraTableColumn<Tramite>[] = [
  { key: "id", label: "N°", width: 70 },
  { key: "alumno", label: "Alumno", flex: true, minWidth: 160 },
  { key: "tipo", label: "Tipo", width: 170 },
  { key: "estado", label: "Estado", width: 130 },
  { key: "fecha", label: "Fecha", width: 120 },
  { key: "urgente", label: "Urgente", width: 100, render: (r) => (r.urgente ? "Sí" : "") }
];

type Filtros = {
  texto: string;
  tipo: string | null;
  estado: string | null;
  desde: string | null;
  rango: { from: string; to: string } | null;
  urgente: boolean;
};
const SIN_FILTROS: Filtros = {
  texto: "",
  tipo: null,
  estado: null,
  desde: null,
  rango: null,
  urgente: false
};

const countBy = (key: keyof Tramite, value: string) => ROWS.filter((r) => r[key] === value).length;

/** Búsqueda facetada manejando una tabla desde la pantalla (la barra no sabe de tablas). */
export const FacetedSearchDemo = () => {
  const [f, setF] = useState<Filtros>(SIN_FILTROS);
  const set = (patch: Partial<Filtros>) => setF((prev) => ({ ...prev, ...patch }));

  const facets: KapiuaraFacet[] = [
    {
      key: "tipo",
      label: "Tipo",
      kind: "list",
      options: TIPOS.map((t) => ({ value: t, label: t, count: countBy("tipo", t) })),
      apply: (v) => set({ tipo: v })
    },
    {
      key: "estado",
      label: "Estado",
      kind: "list",
      options: ESTADOS.map((e) => ({ value: e, label: e, count: countBy("estado", e) })),
      apply: (v) => set({ estado: v })
    },
    { key: "desde", label: "Fecha desde", kind: "date", apply: (v) => set({ desde: v }) },
    {
      key: "rango",
      label: "Fecha (rango)",
      kind: "dateRange",
      apply: (v) => set({ rango: parseDateRangeValue(v) })
    },
    { key: "urgente", label: "Sólo urgentes", kind: "flag", apply: () => set({ urgente: true }) }
  ];

  const chips: KapiuaraFacetChip[] = [
    ...(f.texto ? [{ key: "texto", label: `Texto: ${f.texto}`, onRemove: () => set({ texto: "" }) }] : []),
    ...(f.tipo ? [{ key: "tipo", label: `Tipo: ${f.tipo}`, onRemove: () => set({ tipo: null }) }] : []),
    ...(f.estado
      ? [{ key: "estado", label: `Estado: ${f.estado}`, onRemove: () => set({ estado: null }) }]
      : []),
    ...(f.desde ? [{ key: "desde", label: `Desde: ${f.desde}`, onRemove: () => set({ desde: null }) }] : []),
    ...(f.rango
      ? [
          {
            key: "rango",
            label: `Fecha: ${f.rango.from} – ${f.rango.to}`,
            onRemove: () => set({ rango: null })
          }
        ]
      : []),
    ...(f.urgente ? [{ key: "urgente", label: "Urgentes", onRemove: () => set({ urgente: false }) }] : [])
  ];

  /* Facetas filtradas por la pantalla; el texto libre lo filtra la tabla con su `filter` controlado. */
  const rows = useMemo(
    () =>
      ROWS.filter(
        (r) =>
          (!f.tipo || r.tipo === f.tipo) &&
          (!f.estado || r.estado === f.estado) &&
          (!f.desde || r.fecha >= f.desde) &&
          (!f.rango || (r.fecha >= f.rango.from && r.fecha <= f.rango.to)) &&
          (!f.urgente || r.urgente)
      ),
    [f.tipo, f.estado, f.desde, f.rango, f.urgente]
  );

  return (
    <DemoPage
      title="Búsqueda facetada"
      subtitle="KapiuaraFacetedSearch: texto libre (Enter) o faceta + valor (lista con conteos, fecha, rango o flag); cada filtro queda como chip y «Limpiar todo» los quita de una. No está dentro de la tabla."
    >
      <DemoCard title="Trámites filtrados desde la pantalla">
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
          <KapiuaraFacetedSearch
            facets={facets}
            chips={chips}
            onText={(q) => set({ texto: q })}
            onClearAll={() => setF(SIN_FILTROS)}
          />
          <KapiuaraTable columns={COLUMNS} rows={rows} filter={{ text: f.texto, column: null }} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
