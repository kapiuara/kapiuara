import { useEffect, useMemo, useRef, useState } from "react";
import {
  KapiTable,
  type KapiTableColumn,
  type KapiTableContext,
  type KapiTableFilterState
} from "../../src/components/data/KapiTable";
import { CalendarDays, Eye, FileDown, GraduationCap, MapPin, Plus, Tag, Users } from "lucide-react";
import { KapiTableFilter } from "../../src/components/data/KapiTableFilter";
import {
  filterRows,
  filterSearchColumns,
  type KapiTableColumnPinning
} from "../../src/components/data/tableLogic";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiSegmented } from "../../src/components/inputs/KapiSegmented";
import { KapiDateRangePicker } from "../../src/components/inputs/KapiDateRangePicker";
import { KapiFilterBar } from "../../src/components/inputs/KapiFilterBar";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiSelect } from "../../src/components/inputs/KapiSelect";
import { KapiSearchChip } from "../../src/components/inputs/KapiSearchChip";
import { KapiSwitch } from "../../src/components/inputs/KapiSwitch";
import { usePersistentState } from "../../src/hooks/usePersistentState";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";

type Persona = {
  id: number;
  expediente: string;
  nombre: string;
  documento: string;
  especialidad: string;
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
const ESPECIALIDADES = ["Operaciones", "Arquitectura", "Legales", "Tecnología", "Atención"];
const SEDES = ["Montevideo", "Salto", "Maldonado"];
const ESTADOS = ["Activo", "Preinscripto", "Finalizado", "Libre"];

const makeRows = (n: number): Persona[] =>
  Array.from({ length: n }, (_, i) => {
    const nombre = `${NOMBRES[i % NOMBRES.length] ?? ""} ${i + 1}`;
    return {
      id: i + 1,
      expediente: `A${1000 + i}`,
      nombre,
      documento: `${4000000 + i * 137}-${i % 10}`,
      especialidad: ESPECIALIDADES[i % ESPECIALIDADES.length] ?? "",
      sede: SEDES[i % SEDES.length] ?? "",
      estado: ESTADOS[i % ESTADOS.length] ?? "",
      ingreso: `${2018 + (i % 8)}-0${1 + (i % 9)}-15`,
      email: `${nombre.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      telefono: `09${(1000000 + i * 4231) % 10000000}`,
      observaciones: OBSERVACIONES[i % OBSERVACIONES.length] ?? ""
    };
  });

/* Cortas a propósito. Con una frase larga, esta columna —que es `flex` y cae a su `minWidth` de
   160px cuando la tabla no entra— envolvía en cinco renglones y estiraba la fila a 134px para
   mostrar una sola línea de texto. Peor: a 842px de ancho la columna queda FUERA DE CUADRO, así
   que se veían filas tres veces más altas de lo necesario sin nada visible que lo explicara. */
const OBSERVACIONES = [
  "Pendiente de Administración",
  "Al día",
  "Falta analítico",
  "En revisión",
  "Expediente completo"
];

const COLUMNS: KapiTableColumn<Persona>[] = [
  { key: "expediente", label: "Expediente", width: 110, sticky: true, copyable: true, hideable: false },
  { key: "nombre", label: "Nombre", width: 200, sticky: true, hideable: false, sortable: true },
  { key: "documento", label: "Documento", width: 140 },
  { key: "especialidad", label: "Especialidad", width: 160, sortable: true },
  { key: "sede", label: "Sede", width: 130 },
  { key: "estado", label: "Estado", width: 130 },
  { key: "ingreso", label: "Ingreso", width: 120 },
  { key: "email", label: "Email", width: 260, copyable: true },
  { key: "telefono", label: "Teléfono", width: 130 },
  { key: "observaciones", label: "Observaciones", flex: true, minWidth: 160 }
];

type Asiento = {
  numero: number;
  libro: string | null;
  fecha: string;
  estado: string;
  debe: string;
  haber: string;
  detalle: string;
};
const ASIENTOS: Asiento[] = [
  {
    numero: 4757,
    libro: null,
    fecha: "27/12/2026",
    estado: "En proceso",
    debe: "1.250.000,00",
    haber: "1.250.000,00",
    detalle: "Pago a proveedores de la semana"
  },
  {
    numero: 4756,
    libro: "312",
    fecha: "26/12/2026",
    estado: "Cerrado",
    debe: "84.300,50",
    haber: "84.300,50",
    detalle: ""
  }
];
const ASIENTO_COLUMNS: KapiTableColumn<Asiento>[] = [
  { key: "libro", label: "Nº libro", width: 90 },
  { key: "numero", label: "Número", width: 90, card: "title", render: (r) => `Asiento ${r.numero}` },
  { key: "fecha", label: "Fecha", width: 110 },
  { key: "debe", label: "Debe", width: 120, align: "end" },
  { key: "haber", label: "Haber", width: 120, align: "end" },
  { key: "estado", label: "Estado", width: 110, cardOrder: -1 },
  { key: "detalle", label: "Detalle", flex: true, card: "full" }
];

const SHORT_COLUMNS: KapiTableColumn<Persona>[] = [
  { key: "expediente", label: "Expediente", width: 110, sticky: true, sortable: true },
  { key: "nombre", label: "Nombre", width: 180, sortable: true },
  { key: "especialidad", label: "Especialidad", width: 150, sortable: true },
  { key: "sede", label: "Sede", width: 120 },
  {
    key: "estado",
    label: "Estado",
    width: 130,
    // La celda muestra un badge: el filtro compara contra el texto del estado.
    render: (r) => <KapiBadge dot>{r.estado}</KapiBadge>,
    filterValue: (r) => r.estado
  },
  { key: "email", label: "Email", flex: true, minWidth: 200, filterable: false }
];

type Tab = "columnas" | "filtrar" | "servidor";

const TABS: KapiTabItem<Tab>[] = [
  { id: "columnas", label: "Columnas y resize" },
  { id: "filtrar", label: "Filtrar y exportar" },
  { id: "servidor", label: "Servidor y volumen" }
];

/* Una sede restaurada (de `localStorage`, en la app) en una barra justa: el chip activo queda a la
   vista y la búsqueda cede su mínimo; «Limpiar» vuelve a repartir la fila sin montar la pantalla. */
const RestoredSedeBar = () => {
  const [sede, setSede] = useState("norte");
  const [campo, setCampo] = useState("nombre");
  return (
    <div style={{ maxWidth: 720 }}>
      <KapiFilterBar
        search={<KapiSearchChip placeholder="Buscar por nombre o apellido…" />}
        activeCount={sede ? 1 : 0}
        onClear={() => setSede("")}
        // The tight row this card shows: by default one or two leftover filters would wrap instead.
        minOverflow={1}
      >
        <KapiSelect
          variant="chip"
          chipLabel="Sede"
          value={sede}
          options={[
            { value: "", label: "Todas" },
            { value: "norte", label: "Sede Norte" },
            { value: "sur", label: "Sede Sur" }
          ]}
          onChange={(v) => setSede(v ?? "")}
        />
        <KapiSelect
          variant="chip"
          chipLabel="Buscar por"
          value={campo}
          options={[
            { value: "nombre", label: "Nombre" },
            { value: "nrodoc", label: "DNI" }
          ]}
          onChange={(v) => setCampo(v ?? "nombre")}
        />
        <KapiSelect variant="chip" chipLabel="Carrera" value="" options={[{ value: "", label: "Todas" }]} />
      </KapiFilterBar>
    </div>
  );
};

const MANY_FILTERS = [
  "Sede",
  "Carrera",
  "Plan",
  "Materia",
  "Año",
  "Turno",
  "Modalidad",
  "Condición",
  "Libro",
  "Folio",
  "Tribunal",
  "Aula",
  "Origen",
  "Estado"
];

export const TableToolsDemo = () => {
  const rows = useMemo(() => makeRows(30), []);
  const many = useMemo(() => makeRows(5000), []);
  const [width, setWidth] = useState<"full" | "narrow">("full");
  const [serverFilter, setServerFilter] = useState<KapiTableFilterState>({ text: "", column: null });
  const [emitted, setEmitted] = useState(0);
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(searchTimer.current), []);
  // Filtro manejado por la pantalla: la tabla no muestra barra propia, sólo recibe `filter`.
  const [extFilter, setExtFilter] = useState<KapiTableFilterState>({ text: "", column: null });
  const [estado, setEstado] = useState("todos");
  const porEstado = useMemo(
    () => (estado === "todos" ? rows : rows.filter((r) => r.estado === estado)),
    [rows, estado]
  );
  // La misma lógica de coincidencia, usada fuera de la tabla (p. ej. para un resumen).
  const searchIn = filterSearchColumns(SHORT_COLUMNS, extFilter.column);
  const coinciden = filterRows(
    porEstado,
    (r) => searchIn.map((c) => (c.filterValue ? c.filterValue(r) : r[c.key as keyof Persona])),
    extFilter.text
  ).length;
  // Visibilidad y anchos persistidos en localStorage: la preferencia de cada persona
  // sobrevive al refresh (igual que las tablas de una app real). Con key null quedarían en memoria.
  const [visibility, setVisibility, visReset] = usePersistentState<Record<string, boolean>>(
    "kapi-demo:table-cols",
    { telefono: false, documento: false }
  );
  const [widths, setWidths, widthsReset] = usePersistentState<Record<string, number>>(
    "kapi-demo:table-widths",
    {}
  );
  // Fijadas por borde: arrancan con Expediente y Nombre a la izquierda y se cambian desde "Columnas"
  // o con click derecho en el encabezado. Clave nueva: la anterior guardaba la forma de lista.
  const [pinned, setPinned, pinnedReset] = usePersistentState<KapiTableColumnPinning>(
    "kapi-demo:table-pinning",
    { left: ["expediente", "nombre"], right: [] }
  );

  // Acciones async de la barra: simulan un llamado a la API con lo que la persona ve.
  const [lastExport, setLastExport] = useState<string | null>(null);
  const fakeApi = (ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      const id = window.setTimeout(resolve, ms);
      signal.addEventListener("abort", () => {
        window.clearTimeout(id);
        reject(new DOMException("aborted", "AbortError"));
      });
    });
  const exportWith =
    (format: string) =>
    async (ctx: KapiTableContext<(typeof rows)[number]>, { signal }: { signal: AbortSignal }) => {
      await fakeApi(900, signal);
      setLastExport(
        `${format}: ${ctx.rows.length} filas, columnas ${ctx.columns.map((c) => c.key).join(", ")}` +
          (ctx.filter.text ? `, filtro “${ctx.filter.text}”` : "") +
          (ctx.selectedIds.length ? `, ${ctx.selectedIds.length} seleccionadas` : "")
      );
    };

  // Cinco demos de tabla en una vista eran 3,4 pantallas de scroll: se agrupan por lo que muestran.
  const [tab, setTab] = useState<Tab>("columnas");

  // Acción asíncrona del `toolbar`: arranca sin cargar (captura estable) y vuelve sola.
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    if (!syncing) return;
    const id = window.setTimeout(() => setSyncing(false), 1500);
    return () => window.clearTimeout(id);
  }, [syncing]);

  return (
    <DemoPage
      title="Columnas: mostrar/ocultar y redimensionar"
      subtitle="Arma una tabla con mucha información y deja que cada persona elija qué ver. Expediente y Nombre no se pueden ocultar. Lo que eliges se guarda y vuelve tras recargar."
    >
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Herramientas de la tabla" />
      {tab === "columnas" && (
        <DemoCard title="Menú “Columnas” (mostrar y fijar), click derecho en el encabezado y arrastre de bordes (preferencia persistida)">
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <KapiButton
              size="sm"
              variant="ghost"
              onClick={() => {
                visReset.clear();
                widthsReset.clear();
                pinnedReset.clear();
              }}
            >
              Restablecer columnas
            </KapiButton>
          </div>
          <KapiTable
            columns={COLUMNS}
            rows={rows}
            columnToggle
            toolbar={
              <KapiButton
                size="sm"
                tone="primary"
                variant="tonal"
                loading={syncing}
                onClick={() => setSyncing(true)}
              >
                Sincronizar
              </KapiButton>
            }
            resizableColumns
            columnVisibility={visibility}
            onColumnVisibilityChange={setVisibility}
            columnPinning
            headerMenu
            pinnedColumns={pinned}
            onPinnedColumnsChange={setPinned}
            columnWidths={widths}
            onColumnWidthsChange={setWidths}
            maxHeight="52vh"
          />
        </DemoCard>
      )}

      {tab === "filtrar" && (
        <>
          <DemoCard title="Filtro de la tabla, recargar, exportar (CSV y async con contexto) y modo tarjeta (mobileCards)">
            <p style={{ margin: "0 0 10px" }}>
              Atajo: `filterable` muestra la barra integrada. El filtro busca cada palabra en todas las
              columnas visibles o en la elegida, sin mayúsculas ni acentos (“ana medicina”). Email queda fuera
              del filtro y Estado (badge) filtra por su texto. El CSV baja lo filtrado y ordenado. Bajo 600px
              de ancho la tabla pasa sola a tarjetas.
            </p>
            <div style={{ marginBottom: 10 }}>
              <KapiSegmented
                aria-label="Ancho del contenedor"
                items={[
                  { id: "full", label: "Ancho completo" },
                  { id: "narrow", label: "Angosto (360px)" }
                ]}
                value={width}
                onChange={setWidth}
              />
            </div>
            <div style={{ maxWidth: width === "narrow" ? 360 : undefined }}>
              <KapiTable
                columns={SHORT_COLUMNS}
                rows={rows}
                filterable
                labels={{ region: "Filtro de la tabla de participantes" }}
                exportCsv={{ fileName: "participantes" }}
                onRefresh={(_ctx, { signal }) => fakeApi(1200, signal)}
                toolbarActions={[
                  {
                    id: "export",
                    label: "Exportar",
                    icon: <FileDown size={14} strokeWidth={2.2} />,
                    items: [
                      { header: "Lo que ves en la tabla" },
                      { id: "pdf", label: "PDF", onAction: exportWith("PDF") },
                      { id: "xlsx", label: "Excel", onAction: exportWith("Excel") }
                    ]
                  }
                ]}
                mobileCards
                selectable
                renderSubComponent={(r) => <span>{r.observaciones}</span>}
                maxHeight="52vh"
              />
            </div>
            <p className="kapi-muted" style={{ margin: "10px 0 0" }} aria-live="polite">
              {lastExport ? `Pedido a la API · ${lastExport}` : "Exportar arma el pedido con lo que ves."}
            </p>
          </DemoCard>
          <DemoCard title="Filtro desde la UI de la pantalla (sin la barra de la tabla)">
            <p style={{ margin: "0 0 10px" }}>
              La pantalla arma su filtro: un segmentado propio por estado y la barra `KapiTableFilter` puesta
              afuera, conectada al `filter` controlado de la tabla. Coinciden {coinciden} de {rows.length}.
            </p>
            <div
              style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 12, marginBottom: 12 }}
            >
              <KapiSegmented
                aria-label="Estado"
                items={[{ id: "todos", label: "Todos" }, ...ESTADOS.map((e) => ({ id: e, label: e }))]}
                value={estado}
                onChange={setEstado}
              />
              {/* Sin `label`: con él el filtro se envuelve en `KapiField` y el texto flotaba sobre un solo
                  control, ya que el segmentado de al lado no tiene prop de label. El nombre accesible
                  queda en `aria-label`. */}
              <KapiTableFilter
                aria-label="Buscar participante"
                value={extFilter}
                onChange={setExtFilter}
                columns={SHORT_COLUMNS}
                count={{ shown: coinciden, total: porEstado.length }}
              />
            </div>
            <KapiTable columns={SHORT_COLUMNS} rows={porEstado} filter={extFilter} maxHeight="40vh" />
          </DemoCard>
        </>
      )}

      {tab === "servidor" && (
        <>
          <DemoCard title="KapiFilterBar + KapiTable · herramientas en la fila de la barra">
            <p style={{ margin: "0 0 10px" }}>
              La tabla va justo después de la barra y no tiene filtro propio: «Columnas» se acopla al final de
              la fila de la barra (<code>dockTools</code>) en vez de quedar solo en un renglón. En un celular
              la búsqueda comparte la fila con «Filtros» (sólo el ícono y el contador), la acción principal
              queda en su ícono y «Exportar» pasa al menú ⋯. En tarjeta, «Ver» va en la cabecera de cada
              tarjeta y el «seleccionar todo» comparte renglón con «Ordenar por».
            </p>
            <KapiFilterBar
              search={<KapiSearchChip placeholder="Nombre o documento…" />}
              activeCount={1}
              actions={
                <>
                  <KapiButton variant="outline" icon={<FileDown size={15} />}>
                    Exportar
                  </KapiButton>
                  <KapiButton tone="primary" icon={<Plus size={15} />}>
                    Nuevo docente
                  </KapiButton>
                </>
              }
            >
              <KapiSelect
                variant="chip"
                chipLabel="Sede"
                defaultValue="todas"
                options={[{ value: "todas", label: "Todas" }]}
              />
            </KapiFilterBar>
            <KapiTable
              card
              mobileCards
              selectable
              columnToggle
              rows={rows.slice(0, 4)}
              maxHeight={260}
              columns={[
                { key: "nombre", label: "Nombre", sortable: true },
                { key: "sede", label: "Sede" },
                {
                  key: "estado",
                  label: "Estado",
                  render: (r) => (
                    <KapiBadge tone={r.estado === "Activo" ? "success" : "neutral"}>{r.estado}</KapiBadge>
                  )
                },
                {
                  key: "id",
                  label: "Acciones",
                  shrink: true,
                  render: () => (
                    <KapiButton size="sm" variant="tonal" icon={<Eye size={14} />}>
                      Ver
                    </KapiButton>
                  )
                }
              ]}
            />
          </DemoCard>
          <DemoCard title="KapiFilterBar · barra cargada: lo que no entra va a «Más filtros»">
            <p style={{ margin: "0 0 10px" }}>
              La búsqueda conserva un ancho mínimo y crece; la acción queda al final de la primera fila; los
              filtros entran en orden y los que no caben pasan a «Más filtros» en vez de bajar a un segundo
              renglón. Achica la ventana para verlos pasar; en un celular todos van detrás de «Filtros».
            </p>
            <KapiFilterBar
              search={<KapiSearchChip placeholder="Buscar docente (apellido, nombre, documento o legajo)…" />}
              actions={<KapiButton tone="primary">Nuevo docente</KapiButton>}
              activeCount={1}
              onClear={() => {}}
            >
              <KapiSelect
                variant="chip"
                chipLabel="Estado"
                defaultValue="activo"
                options={[
                  { value: "activo", label: "Activo" },
                  { value: "baja", label: "De baja" }
                ]}
              />
              <KapiSelect
                variant="chip"
                chipLabel="Categoría"
                defaultValue="todas"
                options={[{ value: "todas", label: "Todas" }]}
              />
              <KapiSelect
                variant="chip"
                chipLabel="Unidad académica"
                defaultValue="todas"
                options={[{ value: "todas", label: "Todas" }]}
              />
              <KapiSwitch label="Sólo con designación vigente" />
              <KapiSelect
                variant="chip"
                chipLabel="Sede"
                defaultValue="todas"
                options={[{ value: "todas", label: "Todas" }]}
              />
            </KapiFilterBar>
          </DemoCard>
          <DemoCard title='KapiFilterBar layout="grid" · todos los filtros a la vista, del mismo ancho'>
            <p style={{ margin: "0 0 10px" }}>
              Arriba la búsqueda y las acciones, cada una en su zona; abajo los filtros en columnas del mismo
              ancho (las que entren, con un mínimo de 14rem) y, al final de los filtros, «Más filtros» y
              «Limpiar». En un celular, un filtro por renglón a lo ancho detrás de «Filtros», salvo los fijos.
            </p>
            <KapiFilterBar
              layout="grid"
              search={<KapiSearchChip placeholder="Buscar mesa o materia…" />}
              actions={
                <>
                  <KapiButton variant="outline" icon={<FileDown size={15} />}>
                    Exportar
                  </KapiButton>
                  <KapiButton tone="primary" icon={<Plus size={15} />}>
                    Agregar mesa
                  </KapiButton>
                </>
              }
              pinned={
                <KapiSelect
                  variant="chip"
                  chipLabel="Carrera"
                  icon={<GraduationCap size={15} strokeWidth={1.9} />}
                  defaultValue="lic"
                  options={[
                    { value: "lic", label: "Licenciatura en Gestión de la Educación" },
                    { value: "der", label: "Derecho" }
                  ]}
                />
              }
              more={
                <>
                  <KapiSelect
                    variant="chip"
                    chipLabel="Libro"
                    icon={<Tag size={15} strokeWidth={1.9} />}
                    defaultValue="todos"
                    options={[{ value: "todos", label: "Todos" }]}
                  />
                  <KapiSelect
                    variant="chip"
                    chipLabel="Tribunal"
                    icon={<Users size={15} strokeWidth={1.9} />}
                    defaultValue="todos"
                    options={[{ value: "todos", label: "Todos" }]}
                  />
                </>
              }
              activeCount={1}
              onClear={() => {}}
            >
              <KapiSelect
                variant="chip"
                chipLabel="Estado"
                icon={<Eye size={15} strokeWidth={1.9} />}
                defaultValue="activa"
                options={[
                  { value: "activa", label: "Activa" },
                  { value: "cerrada", label: "Cerrada" }
                ]}
              />
              <KapiSelect
                variant="chip"
                chipLabel="Sede"
                icon={<MapPin size={15} strokeWidth={1.9} />}
                defaultValue="todas"
                options={[{ value: "todas", label: "Todas" }]}
              />
              <KapiSelect
                variant="chip"
                chipLabel="Turno"
                icon={<CalendarDays size={15} strokeWidth={1.9} />}
                defaultValue="todos"
                options={[{ value: "todos", label: "Todos los turnos" }]}
              />
              <KapiSegmented
                aria-label="Mesas"
                defaultValue="todas"
                items={[
                  { id: "todas", label: "Todas" },
                  { id: "mias", label: "Mías" }
                ]}
              />
            </KapiFilterBar>
          </DemoCard>
          <DemoCard title='KapiFilterBar layout="grid" · muchos filtros'>
            <p style={{ margin: "0 0 10px" }}>
              Quedan a la vista los que entran en dos renglones; el resto pasa solo a «Más filtros».
            </p>
            <KapiFilterBar layout="grid" search={<KapiSearchChip placeholder="Buscar expediente…" />}>
              {MANY_FILTERS.slice(0, 7).map((label) => (
                <KapiSelect
                  key={label}
                  variant="chip"
                  chipLabel={label}
                  placeholder="Todas"
                  options={[
                    { value: "a", label: "Primera" },
                    { value: "b", label: "Segunda" }
                  ]}
                />
              ))}
              {/* Octavo a propósito: con cuatro columnas ocupa dos y no entra en el segundo renglón. */}
              <KapiDateRangePicker variant="chip" label="Fechas" />
              {MANY_FILTERS.slice(7).map((label) => (
                <KapiSelect
                  key={label}
                  variant="chip"
                  chipLabel={label}
                  placeholder="Todas"
                  options={[
                    { value: "a", label: "Primera" },
                    { value: "b", label: "Segunda" }
                  ]}
                />
              ))}
            </KapiFilterBar>
          </DemoCard>
          <DemoCard title="KapiFilterBar · un filtro restaurado en una barra justa">
            <p style={{ margin: "0 0 10px" }}>
              La sede viene puesta al montar (en la app, recordada en <code>localStorage</code>) y con la
              búsqueda a su mínimo no entra: el chip activo queda a la vista y la búsqueda cede su mínimo, en
              vez de esconderlo detrás de «Más filtros 1». «Limpiar» vuelve a repartir la fila al momento.
            </p>
            <RestoredSedeBar />
          </DemoCard>
          <DemoCard title="KapiFilterBar · filtros obligatorios fijos (pinned)">
            <p style={{ margin: "0 0 10px" }}>
              Carrera y Plan van en <code>pinned</code>: el listado no muestra nada sin ellos, así que se ven
              en todo ancho. Cada uno toma el ancho de su rótulo y su valor, con un techo y puntos suspensivos
              (el texto entero queda en el <code>title</code>); un <code>KapiField minWidth</code> alrededor
              de un chip ya no lo ensancha. En un celular el resto de los filtros se guarda detrás de
              «Filtros»; los fijos no.
            </p>
            <div style={{ display: "grid", gap: 12 }}>
              {(["", "lic"] as const).map((carrera) => (
                <KapiFilterBar
                  key={carrera}
                  pinned={
                    <>
                      <KapiField minWidth="md">
                        <KapiSelect
                          variant="chip"
                          chipLabel="Carrera"
                          icon={<GraduationCap size={15} strokeWidth={1.9} />}
                          defaultValue={carrera}
                          options={[
                            { value: "", label: "Elige una" },
                            { value: "lic", label: "Licenciatura en Gestión de la Educación" },
                            { value: "der", label: "Derecho" }
                          ]}
                        />
                      </KapiField>
                      <KapiSelect
                        variant="chip"
                        chipLabel="Plan"
                        defaultValue="2020"
                        options={[
                          { value: "", label: "Elige uno" },
                          { value: "2020", label: "Plan 2020" },
                          { value: "2024", label: "Plan 2024" }
                        ]}
                      />
                    </>
                  }
                >
                  <KapiSegmented
                    aria-label="Sede"
                    defaultValue="todas"
                    items={[
                      { id: "todas", label: "Todas las sedes" },
                      { id: "centro", label: "Centro" },
                      { id: "norte", label: "Norte" }
                    ]}
                  />
                </KapiFilterBar>
              ))}
            </div>
          </DemoCard>

          <DemoCard title="Modo servidor (manualFilter): sólo emite el filtro, con debounce">
            <p style={{ margin: "0 0 10px" }}>
              Emitido {emitted} {emitted === 1 ? "vez" : "veces"}: <code>{JSON.stringify(serverFilter)}</code>
            </p>
            <KapiTable
              columns={SHORT_COLUMNS}
              rows={rows.slice(0, 5)}
              filterable
              labels={{ region: "Filtro del ejemplo contra servidor" }}
              manualFilter
              filter={serverFilter}
              stale={searching}
              onFilterChange={(f) => {
                setServerFilter(f);
                setEmitted((n) => n + 1);
                // A fake server: the answer takes 900 ms. While it lasts the rows stay (dimmed), a thin bar
                // runs on the top edge and the search field swaps its magnifier for a spinner.
                setSearching(true);
                clearTimeout(searchTimer.current);
                searchTimer.current = setTimeout(() => setSearching(false), 900);
              }}
              maxHeight="30vh"
            />
          </DemoCard>
          <DemoCard title="Tarjetas compactas en el celular (mobileCards compact, card y cardOrder)">
            <div style={{ maxWidth: 340 }}>
              <KapiTable
                keyField="numero"
                columns={ASIENTO_COLUMNS}
                rows={ASIENTOS}
                mobileCards="compact"
                rowMenu={() => [{ label: "Ver", onClick: () => {} }]}
                maxHeight="none"
              />
            </div>
          </DemoCard>
          <DemoCard title="Filtro sobre la tabla virtual (5.000 filas)">
            <KapiTable
              columns={SHORT_COLUMNS}
              rows={many}
              filterable
              labels={{ region: "Filtro de la tabla virtualizada" }}
              exportCsv
              selectable
              virtual
              maxHeight="40vh"
            />
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};

export default TableToolsDemo;
