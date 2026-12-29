import { useMemo, useState } from "react";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { KapiFacetedSearch } from "../../src/components/inputs/KapiFacetedSearch";
import {
  parseDateRangeValue,
  type KapiFacet,
  type KapiFacetChip,
  type KapiFacetOperator
} from "../../src/components/inputs/facetedSearchLogic";
import { DemoCard } from "./DemoCard";
import { formatIsoDay } from "./isoDate";
import { DemoPage } from "./DemoPage";

type Tramite = {
  id: number;
  participante: string;
  tipo: string;
  estado: string;
  fecha: string;
  urgente: boolean;
};

const TIPOS = ["Equivalencia", "Constancia", "Reválida", "Baja", "Cambio de especialidad"];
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
  participante: NOMBRES[i % NOMBRES.length] ?? "",
  tipo: TIPOS[i % TIPOS.length] ?? "",
  estado: ESTADOS[(i * 3) % ESTADOS.length] ?? "",
  fecha: `2026-${String(1 + (i % 10)).padStart(2, "0")}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`,
  urgente: i % 4 === 0
}));

const COLUMNS: KapiTableColumn<Tramite>[] = [
  { key: "id", label: "N°", width: 70 },
  { key: "participante", label: "Participante", flex: true, minWidth: 160 },
  { key: "tipo", label: "Tipo", width: 170 },
  { key: "estado", label: "Estado", width: 130 },
  // El dato es ISO porque es contra lo que filtran y ordenan las facetas; a la vista va `dd/mm/aaaa`.
  { key: "fecha", label: "Fecha", width: 120, render: (r) => formatIsoDay(r.fecha) },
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
const CARRERAS_REMOTAS = [
  { value: "inf", label: "Tecnología de la Información" },
  { value: "civ", label: "Tecnología Civil" },
  { value: "psi", label: "Especialización en Atención" },
  { value: "der", label: "Cumplimiento" },
  { value: "con", label: "Administración" }
];

type Condicion = { campo: "participante" | "fecha"; operador: KapiFacetOperator; valor: string };

/** Un registro cumple la condición según su comparación (sólo las que usa el demo). */
const cumple = (r: Tramite, c: Condicion): boolean => {
  const dato = r[c.campo].toLowerCase();
  const valor = c.valor.toLowerCase();
  if (c.operador === "contains") return dato.includes(valor);
  if (c.operador === "startsWith") return dato.startsWith(valor);
  if (c.operador === "gte") return dato >= valor;
  if (c.operador === "lte") return dato <= valor;
  return dato === valor;
};

type Consulta = { id: number; asunto: string; solicitante: string };

const CONSULTAS: Consulta[] = [
  { id: 1, asunto: "Beca de excelencia", solicitante: "Ana Pérez" },
  { id: 2, asunto: "Constancia de participante regular", solicitante: "Bruno Díaz" },
  { id: 3, asunto: "Equivalencia de materias", solicitante: "Carla Gómez" },
  { id: 4, asunto: "Beca de movilidad", solicitante: "Diego Ruiz" },
  { id: 5, asunto: "Baja de especialidad", solicitante: "Ana Pérez" },
  { id: 6, asunto: "Constancia de evaluación", solicitante: "Elena Suárez" }
];

const CONSULTAS_COLUMNS: KapiTableColumn<Consulta>[] = [
  { key: "id", label: "N°", width: 70 },
  { key: "asunto", label: "Asunto", flex: true, minWidth: 200 },
  { key: "solicitante", label: "Solicitante", width: 180 }
];

type CondicionTexto = { campo: "asunto" | "solicitante"; operador: KapiFacetOperator; valor: string };

const cumpleTexto = (r: Consulta, c: CondicionTexto): boolean => {
  const dato = r[c.campo].toLowerCase();
  const valor = c.valor.toLowerCase();
  if (c.operador === "contains") return dato.includes(valor);
  if (c.operador === "startsWith") return dato.startsWith(valor);
  return dato === valor;
};

export const FacetedSearchDemo = () => {
  const [f, setF] = useState<Filtros>(SIN_FILTROS);
  const set = (patch: Partial<Filtros>) => setF((prev) => ({ ...prev, ...patch }));

  const facets: KapiFacet[] = [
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

  const chips: KapiFacetChip[] = [
    ...(f.texto ? [{ key: "texto", label: `Texto: ${f.texto}`, onRemove: () => set({ texto: "" }) }] : []),
    ...(f.tipo ? [{ key: "tipo", label: `Tipo: ${f.tipo}`, onRemove: () => set({ tipo: null }) }] : []),
    ...(f.estado
      ? [{ key: "estado", label: `Estado: ${f.estado}`, onRemove: () => set({ estado: null }) }]
      : []),
    ...(f.desde
      ? [{ key: "desde", label: `Desde: ${formatIsoDay(f.desde)}`, onRemove: () => set({ desde: null }) }]
      : []),
    ...(f.rango
      ? [
          {
            key: "rango",
            label: `Fecha: ${formatIsoDay(f.rango.from)} – ${formatIsoDay(f.rango.to)}`,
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

  const [condiciones, setCondiciones] = useState<Condicion[]>([]);
  const agregar = (campo: Condicion["campo"], valor: string, operador: KapiFacetOperator) =>
    setCondiciones((prev) => [...prev, { campo, operador, valor }]);
  const FACETAS_OPERADORES: KapiFacet[] = [
    {
      key: "participante",
      label: "Participante",
      kind: "list",
      options: NOMBRES.map((n) => ({ value: n, label: n })),
      operators: ["contains", "startsWith"],
      apply: (v, op) => agregar("participante", v, op)
    },
    {
      key: "fecha",
      label: "Fecha",
      kind: "date",
      operators: ["gte", "lte"],
      apply: (v, op) => agregar("fecha", v, op)
    }
  ];
  const chipsOperadores: KapiFacetChip[] = condiciones.map((c, i) => ({
    key: `${c.campo}:${c.operador}:${c.valor}`,
    label: c.campo === "participante" ? "Participante" : "Fecha",
    operator: c.operador,
    // La faceta emite ISO y el filtro sigue comparando contra ISO (`c.valor`); sólo el chip lo formatea.
    value: c.campo === "fecha" ? formatIsoDay(c.valor) : c.valor,
    onRemove: () => setCondiciones((prev) => prev.filter((_, j) => j !== i))
  }));
  const filasOperadores = ROWS.filter((r) => condiciones.every((c) => cumple(r, c)));

  const [textos, setTextos] = useState<CondicionTexto[]>([]);
  const agregarTexto = (campo: CondicionTexto["campo"], valor: string, operador: KapiFacetOperator) =>
    setTextos((prev) => [...prev, { campo, operador, valor }]);
  const FACETAS_TEXTO: KapiFacet[] = [
    {
      key: "asunto",
      label: "Asunto",
      kind: "text",
      operators: ["contains", "eq", "startsWith"],
      apply: (v, op) => agregarTexto("asunto", v, op)
    },
    {
      key: "solicitante",
      label: "Solicitante",
      kind: "text",
      operators: ["contains", "eq", "startsWith"],
      apply: (v, op) => agregarTexto("solicitante", v, op)
    }
  ];
  const chipsTexto: KapiFacetChip[] = textos.map((c, i) => ({
    key: `${c.campo}:${c.operador}:${c.valor}`,
    label: c.campo === "asunto" ? "Asunto" : "Solicitante",
    operator: c.operador,
    value: c.valor,
    onRemove: () => setTextos((prev) => prev.filter((_, j) => j !== i))
  }));
  const filasTexto = CONSULTAS.filter((r) => textos.every((c) => cumpleTexto(r, c)));

  const [remotos, setRemotos] = useState<{ key: string; label: string; value: string }[]>([]);

  const FACETAS_REMOTAS = useMemo(
    () => [
      {
        key: "especialidad",
        label: "Especialidad",
        kind: "list" as const,
        loadOptions: async (query: string, { signal }: { signal: AbortSignal }) => {
          // Un servidor de mentira: demora y filtra él, como haría el de verdad.
          await new Promise((r) => setTimeout(r, 450));
          if (signal.aborted) return [];
          const q = query.trim().toLowerCase();
          return CARRERAS_REMOTAS.filter((c) => !q || c.label.toLowerCase().includes(q));
        },
        apply: (value: string) => {
          const op = CARRERAS_REMOTAS.find((c) => c.value === value);
          if (op)
            setRemotos((prev) => [...prev, { key: "especialidad", label: "Especialidad", value: op.label }]);
        }
      },
      {
        key: "caido",
        label: "Servicio caído",
        kind: "list" as const,
        loadOptions: () => Promise.reject(new Error("502")),
        apply: () => {}
      }
    ],
    []
  );

  return (
    <DemoPage
      title="Búsqueda facetada"
      subtitle="KapiFacetedSearch: texto libre (Enter) o faceta + valor (lista con conteos, fecha, rango o flag); cada filtro queda como chip y «Limpiar todo» los quita de una. No está dentro de la tabla."
    >
      <DemoCard title="Trámites filtrados desde la pantalla">
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
          <KapiFacetedSearch
            facets={facets}
            chips={chips}
            onText={(q) => set({ texto: q })}
            onClearAll={() => setF(SIN_FILTROS)}
          />
          <KapiTable columns={COLUMNS} rows={rows} filter={{ text: f.texto, column: null }} />
        </div>
      </DemoCard>

      <DemoCard title="Elegir cómo comparar (operators)">
        <p className="demo-doc">
          Una faceta con <code>operators</code> pregunta la comparación antes del valor y se la pasa a{" "}
          <code>apply(value, operator)</code>; el chip la dice. Prueba <strong>Participante</strong> (contiene
          o empieza con) y <strong>Fecha</strong> (mayor o menor que). Backspace con el campo vacío suelta
          primero la comparación y después la faceta. Sin <code>operators</code> nada cambia.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
          <KapiFacetedSearch
            facets={FACETAS_OPERADORES}
            chips={chipsOperadores}
            onText={() => {}}
            onClearAll={() => setCondiciones([])}
            aria-label="Búsqueda con operadores"
          />
          <KapiTable columns={COLUMNS} rows={filasOperadores} />
        </div>
      </DemoCard>

      <DemoCard title="Buscar texto en un campo elegido (kind: text)">
        <p className="demo-doc">
          Una faceta <code>kind: "text"</code> es búsqueda libre sobre un campo: eliges{" "}
          <strong>Asunto</strong> o <strong>Solicitante</strong>, la comparación y escribes; Enter la aplica
          como chip (<code>apply(texto, operator)</code>). El texto sin campo sigue saliendo por{" "}
          <code>onText</code>.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
          <KapiFacetedSearch
            facets={FACETAS_TEXTO}
            chips={chipsTexto}
            onText={() => {}}
            onClearAll={() => setTextos([])}
            aria-label="Búsqueda de texto por campo"
          />
          <KapiTable columns={CONSULTAS_COLUMNS} rows={filasTexto} />
        </div>
      </DemoCard>

      <DemoCard title="Valores que vienen del servidor (loadOptions)">
        <p className="demo-doc">
          Una faceta con cientos de valores no se manda entera al navegador: <code>loadOptions</code> los pide
          según lo tipeado, con espera tras la última tecla. El pedido anterior se aborta, y una respuesta que
          llega tarde no pisa a la nueva. Elige <strong>Especialidad</strong> y escribe;
          <strong> Servicio caído</strong> muestra qué pasa cuando la carga falla.
        </p>
        <KapiFacetedSearch
          facets={FACETAS_REMOTAS}
          // `value` hace que el chip diga faceta Y valor: con sólo `label`, dos especialidades elegidas dan dos
          // chips idénticos que dicen "Especialidad". La key lleva el valor por el mismo motivo: `key` sola se
          // repite entre chips de la misma faceta.
          chips={remotos.map((c) => ({
            key: `${c.key}:${c.value}`,
            label: c.label,
            value: c.value,
            onRemove: () => setRemotos((prev) => prev.filter((x) => x.value !== c.value))
          }))}
          onText={() => {}}
          aria-label="Búsqueda con valores remotos"
        />
      </DemoCard>
    </DemoPage>
  );
};
