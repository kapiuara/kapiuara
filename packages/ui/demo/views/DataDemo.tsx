import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Copy, Eye, Pencil, Trash2 } from "lucide-react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiIconButton } from "../../src/components/inputs/KapiIconButton";
import {
  KapiTable,
  type KapiTableColumn,
  type KapiTableSortState
} from "../../src/components/data/KapiTable";
import { KapiDataTable } from "../../src/components/data/KapiDataTable";
import { KapiOffcanvas } from "../../src/components/overlays/KapiOffcanvas";
import { KapiDescriptionList } from "../../src/components/display/KapiDescriptionList";
import { paginateRows, sortRowsByColumn } from "../../src/components/data/tableLogic";
import type { KapiMenuItem } from "../../src/components/overlays/KapiContextMenu";
import { KapiSkeleton } from "../../src/components/feedback/KapiSkeleton";
import { KapiCluster } from "../../src/components/layout/KapiCluster";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { DemoPage } from "./DemoPage";

type Participante = {
  id: number;
  expediente: string;
  nombre: string;
  especialidad: string;
  ingreso: string;
  promedio: number | null;
  nota: string;
};

/* Contador de renders de celda (sólo demo): muestra que mover el scroll dentro del mismo rango no
   re-renderiza y que, al cambiar el rango, sólo se renderizan las filas que entran. */
const cellRenders = { count: 0 };

const ESPECIALIDADES = ["Operaciones", "Arquitectura", "Legales", "Tecnología", "Atención"];
const NOMBRES = [
  "Ana Pérez",
  "Bruno Díaz",
  "Carla Gómez",
  "Diego Ruiz",
  "Eva Soto",
  "Fede Luna",
  "Gala Vera",
  "Hugo Paz"
];

const makeRows = (n: number): Participante[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    expediente: `A${String(1000 + i)}`,
    nombre: `${NOMBRES[i % NOMBRES.length] ?? ""} ${i + 1}`,
    especialidad: ESPECIALIDADES[i % ESPECIALIDADES.length] ?? "",
    ingreso: `${2018 + (i % 8)}-0${1 + (i % 9)}-15`,
    promedio: i % 11 === 0 ? null : Math.round((5 + ((i * 37) % 50) / 10) * 10) / 10,
    nota: ""
  }));

/* Observación de largo variable y determinista (sale del id): filas de una, dos o tres líneas. */
const OBSERVATION =
  "Presentó la documentación completa. Pidió revisión del promedio y quedó pendiente la firma del tutor.";
const observationOf = (id: number) => OBSERVATION.repeat((id % 3) + 1);
const VARIABLE: KapiTableColumn<Participante>[] = [
  { key: "expediente", label: "Expediente", width: 110 },
  { key: "nombre", label: "Nombre", width: 200 },
  {
    key: "nota",
    label: "Observación",
    width: 420,
    render: (r) => <span style={{ whiteSpace: "normal" }}>{observationOf(r.id)}</span>
  }
];

const BASE: KapiTableColumn<Participante>[] = [
  { key: "expediente", label: "Expediente", width: 110, sticky: true, copyable: true },
  { key: "nombre", label: "Nombre", width: 200, sticky: true },
  { key: "especialidad", label: "Especialidad" },
  { key: "ingreso", label: "Ingreso" },
  {
    key: "promedio",
    label: "Promedio",
    align: "end",
    render: (r) => (r.promedio === null ? "—" : r.promedio.toFixed(1))
  }
];

type Detalle = { id: number; materia: string; estado: string; nota: number | null };

const DETAIL: KapiTableColumn<Detalle>[] = [
  { key: "materia", label: "Materia" },
  { key: "estado", label: "Estado" },
  { key: "nota", label: "Nota", align: "end", render: (r) => (r.nota === null ? "—" : r.nota) }
];

/* --- Expansión async: una cuenta que al abrirse consulta sus subcuentas --- */
type Cuenta = { id: number; codigo: string; nombre: string; hijas: number };

const CUENTAS: Cuenta[] = [
  { id: 1, codigo: "1.1", nombre: "Activo corriente", hijas: 3 },
  { id: 2, codigo: "1.2", nombre: "Activo no corriente", hijas: 2 },
  { id: 3, codigo: "2.1", nombre: "Pasivo corriente", hijas: 4 }
];

const CUENTA_COLS: KapiTableColumn<Cuenta>[] = [
  { key: "codigo", label: "Código", width: 120 },
  { key: "nombre", label: "Cuenta", flex: true },
  { key: "hijas", label: "Subcuentas", align: "end" }
];

type SubCuenta = { id: number; codigo: string; nombre: string; saldo: number };

const SUB_COLS: KapiTableColumn<SubCuenta>[] = [
  { key: "codigo", label: "Código", width: 120 },
  { key: "nombre", label: "Subcuenta", flex: true },
  {
    key: "saldo",
    label: "Saldo",
    align: "end",
    render: (r) => r.saldo.toLocaleString("es-UY")
  }
];

/** Simula la consulta al servidor: resuelve a los ~900 ms. */
const fetchSubcuentas = (cuenta: Cuenta): Promise<SubCuenta[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        Array.from({ length: cuenta.hijas }, (_, i) => ({
          id: i + 1,
          codigo: `${cuenta.codigo}.${i + 1}`,
          nombre: `${cuenta.nombre} · ítem ${i + 1}`,
          saldo: Math.round((i + 1) * 1375.5 + cuenta.id * 1000)
        }))
      );
    }, 900);
  });

/**
 * Sub-componente async de fila expandible: monta recién al abrir la fila (KapiTable llama a
 * `renderSubComponent` sólo cuando está expandida), dispara la consulta y muestra skeleton
 * hasta que resuelve. El control es del consumidor: cuándo consulta y qué muestra mientras tanto.
 */
const SubcuentasAsync = ({ cuenta }: { cuenta: Cuenta }) => {
  const [data, setData] = useState<SubCuenta[] | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    void fetchSubcuentas(cuenta).then((rows) => {
      if (alive) setData(rows);
    });
    return () => {
      alive = false;
    };
  }, [cuenta]);

  if (data === null) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "4px 2px" }}>
        {Array.from({ length: cuenta.hijas }, (_, i) => (
          <KapiSkeleton key={i} height={16} radius={6} />
        ))}
      </div>
    );
  }
  return <KapiTable columns={SUB_COLS} rows={data} maxHeight={240} />;
};

/* --- Tarjetas a ancho de celular (390px): la caja angosta activa el modo tarjeta por container query --- */
type Solicitud = { id: number; nombre: string; estado: string };

const SOLICITUDES: Solicitud[] = [
  { id: 1041, nombre: "Constancia de estudios con legalización para el exterior", estado: "Pendiente" },
  { id: 1042, nombre: "Reválida de materias", estado: "Aprobada" }
];

/* Tres columnas `shrink` de datos («ID», «Estado», «Ver»): sólo «Ver», que es un botón, sube a la
   cabecera de la tarjeta. «ID» y «Estado» quedan como campos con su rótulo. */
const SOLICITUD_COLS: KapiTableColumn<Solicitud>[] = [
  { key: "nombre", label: "Solicitud" },
  { key: "id", label: "ID", shrink: true },
  { key: "estado", label: "Estado", shrink: true, render: (r) => <KapiBadge>{r.estado}</KapiBadge> },
  {
    key: "ver",
    label: "Ver",
    shrink: true,
    render: (r) => (
      <KapiButton size="sm" variant="ghost" aria-label={`Ver ${r.nombre}`}>
        Ver
      </KapiButton>
    )
  }
];

/* Una columna de sólo un botón (borrar) sin expansor: comparte el renglón con el título. */
const BORRABLE_COLS: KapiTableColumn<Solicitud>[] = [
  { key: "nombre", label: "Solicitud" },
  { key: "id", label: "ID", shrink: true },
  {
    key: "borrar",
    label: "",
    shrink: true,
    render: (r) => (
      <KapiIconButton
        aria-label={`Borrar ${r.nombre}`}
        tone="danger"
        variant="ghost"
        icon={<Trash2 size={16} />}
      />
    )
  }
];

/* `KapiDataTable` que no entra en su área (720px): las celdas de datos parten líneas y la columna
   del botón queda a la vista, sin scroll horizontal (`kapi-table2--fit`, el mismo de KapiTable). */
type Unidad = { id: number; unidad: string; responsable: string; correo: string };

const UNIDADES: Unidad[] = [
  {
    id: 1,
    unidad: "Facultad de Humanidades y Ciencias de la Educación",
    responsable: "María Fernanda Rodríguez Etcheverry",
    correo: "secretaria.humanidades@ejemplo.edu"
  },
  {
    id: 2,
    unidad: "Departamento de Administración y Finanzas",
    responsable: "Juan Pablo Martínez",
    correo: "administracion@ejemplo.edu"
  }
];

const UNIDAD_COLS: KapiTableColumn<Unidad>[] = [
  { key: "unidad", label: "Unidad" },
  { key: "responsable", label: "Responsable" },
  { key: "correo", label: "Correo" }
];

/* Plan de cuentas: `indent` sangra la cuenta según su nivel y `rowTone` marca la fila de advertencia
   (y `neutral` la de grupo) y la de total; el badge largo usa `wrap` para partir en líneas en pantallas angostas. */
type PlanRow = {
  id: string;
  cuenta: string;
  nivel: number;
  saldo: string;
  estado: string;
  tono?: "neutral" | "warning" | "total";
};

const PLAN_ROWS: PlanRow[] = [
  { id: "1", cuenta: "Activo", nivel: 0, saldo: "1.250.000", estado: "Conciliada", tono: "neutral" },
  { id: "1.1", cuenta: "Caja y bancos", nivel: 1, saldo: "320.000", estado: "Conciliada" },
  {
    id: "1.1.1",
    cuenta: "Banco cuenta corriente",
    nivel: 2,
    saldo: "-12.500",
    estado: "Pendiente de conciliación bancaria",
    tono: "warning"
  },
  { id: "1.2", cuenta: "Créditos", nivel: 1, saldo: "942.500", estado: "Conciliada" },
  { id: "t", cuenta: "Total activo", nivel: 0, saldo: "1.250.000", estado: "—", tono: "total" }
];

const PLAN_COLS: KapiTableColumn<PlanRow>[] = [
  { key: "cuenta", label: "Cuenta", indent: (r) => r.nivel },
  { key: "saldo", label: "Saldo", align: "end" },
  {
    key: "estado",
    label: "Estado",
    wrap: true,
    render: (r) =>
      r.estado === "—" ? (
        r.estado
      ) : (
        <KapiBadge wrap tone={r.tono === "warning" ? "warning" : "success"}>
          {r.estado}
        </KapiBadge>
      )
  }
];

const PlanDeCuentas = () => (
  <KapiDataTable columns={PLAN_COLS} rows={PLAN_ROWS} cellWeight="regular" rowTone={(r) => r.tono} />
);

const FitDataTable = () => (
  <div className="demo-fit">
    <KapiDataTable
      columns={UNIDAD_COLS}
      rows={UNIDADES}
      actions={(r) => (
        <KapiButton size="sm" variant="ghost" aria-label={`Ver detalle de ${r.unidad}`}>
          Ver detalle
        </KapiButton>
      )}
    />
  </div>
);

const PhoneCards = () => (
  <div className="demo-phone">
    <KapiTable
      keyField="id"
      columns={SOLICITUD_COLS}
      rows={SOLICITUDES.slice(0, 1)}
      mobileCards
      renderSubComponent={(r) => <p className="demo-doc">Solicitud {r.id}.</p>}
    />
    <KapiTable keyField="id" columns={BORRABLE_COLS} rows={SOLICITUDES.slice(0, 1)} mobileCards />
  </div>
);

const TABS: KapiTabItem[] = [
  { id: "full", label: "Completa" },
  { id: "select", label: "Selección" },
  { id: "editable", label: "Editables" },
  { id: "sort", label: "Ordenar" },
  { id: "light", label: "Solo lectura" },
  { id: "virtual", label: "Virtualizada" },
  { id: "virtual-edit", label: "Virtualizada + editable" },
  { id: "virtual-auto", label: "Virtual de alto variable" },
  { id: "paging", label: "Paginación" },
  { id: "states", label: "Carga / vacío" },
  { id: "lockrows", label: "No seleccionables" },
  { id: "expand", label: "Expandible" },
  { id: "async", label: "Expandible async" },
  { id: "detail", label: "Fila → detalle" }
];

export const DataDemo = () => {
  const small = useMemo(() => makeRows(12), []);
  const big = useMemo(() => makeRows(5000), []);
  const [tab, setTab] = useState("full");
  const [copied, setCopied] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [sort, setSort] = useState<KapiTableSortState | null>({ key: "promedio", direction: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [renderCount, setRenderCount] = useState<number | null>(null);
  const [pickedSome, setPickedSome] = useState<number[]>([]);
  const [detailRow, setDetailRow] = useState<Participante | null>(null);

  const rowMenu = (r: Participante): KapiMenuItem[] => [
    { label: "Ver ficha", icon: <Eye size={15} />, onClick: () => setCopied(`ver ${r.expediente}`) },
    { label: "Editar", icon: <Pencil size={15} /> },
    { sep: true },
    { label: "Eliminar", icon: <Trash2 size={15} />, tone: "danger" }
  ];
  const contextMenu: KapiMenuItem[] = [
    { label: "Exportar", onClick: () => setCopied("exportar") },
    { label: "Refrescar" }
  ];

  const full: KapiTableColumn<Participante>[] = BASE.map((c) =>
    c.key === "especialidad" ? { ...c, flex: true, copyable: true } : c
  );
  // Todas las pestañas parten de BASE con la MISMA config sticky (expediente/nombre clavadas): cambiar de
  // pestaña no reordena ni reflowea las columnas. Sticky convive bien con las filas expandibles.
  const sortable = useMemo<KapiTableColumn<Participante>[]>(
    () => BASE.map((c) => ({ ...c, sortable: true })),
    []
  );
  const counted = useMemo<KapiTableColumn<Participante>[]>(
    () =>
      BASE.map((c) => ({
        ...c,
        sortable: true,
        render: (r: Participante) => {
          cellRenders.count += 1;
          return c.render ? c.render(r) : (r[c.key as keyof Participante] as ReactNode);
        }
      })),
    []
  );
  /* El valor vive en `notes`, fuera de la fila: es lo que hace que un input funcione también en la
     tabla virtual, donde la fila se desmonta al salir del rango visible. Una sola definición, usada
     por la pestaña "Editables" y por la virtual. */
  const noteColumn = useMemo<KapiTableColumn<Participante>>(
    () => ({
      key: "nota",
      label: "Observación",
      width: 240,
      render: (r) => (
        <input
          className="kapi-input"
          value={notes[r.id] ?? ""}
          placeholder="Escribí una nota…"
          aria-label={`Nota de ${r.nombre}`}
          onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
        />
      )
    }),
    [notes]
  );
  /* Memoizadas: en la tabla virtual una identidad nueva de columnas por render volvería a dibujar
     las celdas visibles sin que haya cambiado nada. Depende de `notes` porque la celda lo muestra. */
  const editable = useMemo<KapiTableColumn<Participante>[]>(
    () => [...BASE.slice(0, 3), noteColumn],
    [noteColumn]
  );

  /* Simula la página que devolvería el servidor. Paginado del lado del cliente con los mismos helpers que usa la tabla: ordenar y recortar. */
  const sortedBig = useMemo(() => sortRowsByColumn(big, sortable, sort), [big, sortable, sort]);
  const pageRows = paginateRows(sortedBig, page, pageSize);
  const detail = (r: Participante) => (
    <KapiTable
      columns={DETAIL}
      rows={[
        { id: 1, materia: "Cálculo I", estado: "Aprobada", nota: 8 },
        { id: 2, materia: "Álgebra", estado: "Cursando", nota: null },
        { id: 3, materia: `Taller (${r.especialidad})`, estado: "Aprobada", nota: 7 }
      ]}
      maxHeight={200}
    />
  );

  const panels: Record<string, ReactNode> = {
    full: (
      <>
        <p className="demo-doc">
          Sticky + copiar por celda + rowMenu (⋯) + menú contextual (doble click derecho).
        </p>
        <KapiTable
          card
          keyField="id"
          columns={full}
          rows={small}
          maxHeight={360}
          rowMenu={rowMenu}
          contextMenu={contextMenu}
          onCopy={(v) => setCopied(`copiado: ${String(v)}`)}
          actions={(r) => (
            <button
              type="button"
              aria-label={`Copiar ${r.expediente}`}
              onClick={() => setCopied(`acción ${r.expediente}`)}
            >
              <Copy size={15} />
            </button>
          )}
        />
        {copied && <p className="demo-doc">Último evento: {copied}</p>}
      </>
    ),
    select: (
      <>
        <p className="demo-doc">Selección controlada + barra de acciones masivas.</p>
        {picked.length > 0 && (
          <div className="kapi-bulkbar">
            <span>{picked.length} seleccionadas</span>
            <KapiButton size="sm" onClick={() => setPicked([])}>
              Limpiar
            </KapiButton>
          </div>
        )}
        <KapiTable
          card
          keyField="id"
          columns={BASE}
          rows={small}
          maxHeight={320}
          selectable
          rowSelect
          selectedIds={picked}
          onSelectedIdsChange={setPicked}
        />
      </>
    ),
    editable: (
      <>
        <p className="demo-doc">Celdas con inputs editables.</p>
        <KapiTable card columns={editable} rows={small.slice(0, 6)} maxHeight={320} selectable />
      </>
    ),
    sort: (
      <>
        <p className="demo-doc">
          Click en un header: asc, desc, sin orden. Orden actual:{" "}
          {sort ? `${sort.key} ${sort.direction}` : "ninguno"}. Los vacíos van siempre al final.
        </p>
        <KapiTable card columns={sortable} rows={small} maxHeight={360} sort={sort} onSortChange={setSort} />
      </>
    ),
    light: (
      <>
        <p className="demo-doc">
          <code>KapiDataTable</code>: para mostrar datos. Usa las mismas columnas y estilos que{" "}
          <code>KapiTable</code> (orden, fijas, copiar, carga, vacío, acciones, tarjetas en celular), pero no
          carga selección, menús, filtro, columnas ni paginación: suma ~5 kB gzip contra ~25 kB de la tabla
          completa. Acá con <code>cellWeight="regular"</code> (texto normal en vez de seminegrita) y un pie de
          totales con <code>footer</code>; <code>stale</code> atenúa las filas mientras llegan las nuevas.
        </p>
        <KapiDataTable
          card
          columns={sortable}
          rows={small}
          maxHeight={360}
          mobileCards
          striped={false}
          cellWeight="regular"
          footer={(shown) => {
            const notas = shown.flatMap((r) => (r.promedio === null ? [] : [r.promedio]));
            const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
            return [
              [
                { content: `Total: ${shown.length} personas`, colSpan: 4, header: true },
                { content: media === null ? "—" : media.toFixed(1), column: "promedio" }
              ]
            ];
          }}
          actions={() => (
            <KapiIconButton aria-label="Borrar" tone="danger" variant="ghost" icon={<Trash2 size={16} />} />
          )}
        />
        <p className="demo-doc">
          Plan de cuentas: <code>indent</code> en la columna sangra cada cuenta según su nivel,{" "}
          <code>rowTone</code> marca la fila de grupo (<code>neutral</code>), la de advertencia y la de total,
          y el badge largo usa <code>wrap</code> para partir en líneas cuando no entra.
        </p>
        <PlanDeCuentas />
      </>
    ),
    virtual: (
      <>
        <p className="demo-doc">
          5.000 filas virtualizadas, ordenable. El estado se guarda sólo cuando cambia el rango visible y las
          filas están memoizadas: scrolleá y medí cuántas celdas se renderizaron.
        </p>
        <KapiCluster gap={10} align="center">
          <KapiButton size="sm" onClick={() => setRenderCount(cellRenders.count)}>
            Medir renders
          </KapiButton>
          <KapiButton
            size="sm"
            onClick={() => {
              cellRenders.count = 0;
              setRenderCount(0);
            }}
          >
            Reiniciar
          </KapiButton>
          <span className="demo-doc" data-testid="cell-renders">
            Celdas renderizadas: {renderCount ?? "—"}
          </span>
        </KapiCluster>
        <KapiTable card columns={counted} rows={big} maxHeight={360} virtual rowHeight={46} selectable />
      </>
    ),
    "virtual-edit": (
      <>
        <p className="demo-doc">
          Virtualización, selección y una columna editable a la vez. Es la combinación que pide cuidado: con{" "}
          <code>virtual</code> la fila se <strong>desmonta</strong> al salir del rango visible, así que el
          valor del input no puede vivir en la fila. Acá vive en el estado de la pantalla, indexado por id, y
          por eso sobrevive al scroll y al cambio de pestaña.
        </p>
        <p className="demo-doc">
          El precio es que tipear invalida las celdas visibles y las vuelve a dibujar: la celda depende del
          valor. Por eso esta tabla va aparte de la pestaña <strong>Virtualizada</strong>, que mide renders y
          quedaría contaminada.
        </p>
        <KapiTable card columns={editable} rows={big} maxHeight={360} virtual rowHeight={46} selectable />
      </>
    ),
    "virtual-auto": (
      <>
        <p className="demo-doc">
          5.000 filas con <code>virtual</code> y <code>rowHeight="auto"</code>: cada fila se mide al
          dibujarse, así entran observaciones de varias líneas y filas expandibles. Lo que todavía no se midió
          usa <code>estimatedRowHeight</code>.
        </p>
        <KapiTable
          card
          columns={VARIABLE}
          rows={big}
          maxHeight={360}
          virtual
          rowHeight="auto"
          estimatedRowHeight={64}
          renderSubComponent={detail}
        />
      </>
    ),
    paging: (
      <>
        <p className="demo-doc">
          Modo servidor: la tabla no recorta las filas, el padre pasa la página actual. Acá se simula en el
          cliente con <code>paginateRows(sortRowsByColumn(filas, columnas, sort), page, pageSize)</code>, y
          «Exportar CSV» baja las {big.length} filas con <code>exportCsv.rows</code>, no solo la página.
        </p>
        <KapiTable
          card
          columns={sortable}
          rows={pageRows}
          maxHeight={420}
          manualSort
          sort={sort}
          onSortChange={(s) => {
            setSort(s);
            setPage(1);
          }}
          exportCsv={{ fileName: "participantes.csv", rows: () => sortedBig }}
          pagination={{
            page,
            pageSize,
            total: big.length,
            onPageChange: setPage,
            pageSizeOptions: [10, 25, 50],
            onPageSizeChange: (n) => {
              setPageSize(n);
              setPage(1);
            }
          }}
        />
        <p className="demo-doc">
          Modo cliente: <code>pagination</code> con <code>mode: "client"</code> recibe las {big.length} filas
          y la tabla filtra, ordena y después corta la página. Un filtro nuevo vuelve a la página 1 y, si las
          filas se achican, la página se acota sola. Con <code>variant: "numbered"</code> el pie muestra los
          números de página, y <code>filterColumnSelect={"{false}"}</code> deja el buscador sin el selector de
          columna.
        </p>
        <KapiTable
          card
          columns={sortable}
          rows={big}
          maxHeight={420}
          filterable
          filterColumnSelect={false}
          pagination={{
            mode: "client",
            defaultPageSize: 10,
            pageSizeOptions: [10, 25, 50],
            variant: "numbered"
          }}
        />
      </>
    ),
    states: (
      <>
        <p className="demo-doc">El estado de carga usa filas skeleton; el vacío, un mensaje.</p>
        <div className="kapi-bulkbar">
          <KapiButton size="sm" onClick={() => setLoading((v) => !v)}>
            {loading ? "Dejar de cargar" : "Simular carga"}
          </KapiButton>
        </div>
        <KapiTable
          card
          columns={BASE}
          rows={small.slice(0, 4)}
          maxHeight={260}
          loading={loading}
          loadingRows={5}
        />
        <KapiTable
          card
          columns={BASE}
          rows={[]}
          maxHeight={200}
          emptyMessage="No hay participantes para mostrar"
        />
      </>
    ),
    lockrows: (
      <>
        <p className="demo-doc">Filas no seleccionables (las que no tienen promedio).</p>
        <KapiTable
          card
          keyField="id"
          columns={BASE}
          rows={small}
          maxHeight={320}
          selectable
          rowSelect
          isRowSelectable={(r) => r.promedio !== null}
          selectedIds={pickedSome}
          onSelectedIdsChange={setPickedSome}
        />
      </>
    ),
    expand: (
      <>
        <p className="demo-doc">Fila expandible con tabla anidada.</p>
        <KapiTable
          card
          keyField="id"
          columns={BASE}
          rows={small.slice(0, 6)}
          maxHeight={420}
          renderSubComponent={detail}
        />
      </>
    ),
    async: (
      <>
        <p className="demo-doc">
          Expansión async: <code>renderSubComponent</code> monta recién al abrir la fila, dispara la consulta
          y muestra skeleton hasta que resuelve. Hasta que no responde, no aparecen las subcuentas. El control
          (cuándo consultar, qué mostrar mientras tanto) es del consumidor.
        </p>
        <KapiTable
          card
          keyField="id"
          columns={CUENTA_COLS}
          rows={CUENTAS}
          maxHeight={420}
          renderSubComponent={(c) => <SubcuentasAsync cuenta={c} />}
        />
      </>
    ),
    detail: (
      <>
        <p className="demo-doc">
          <code>onRowClick</code>: clic (o Enter con la fila enfocada) abre el detalle. El checkbox, el menú ⋯
          y seleccionar texto no la abren. <code>getRowProps</code> marca las filas sin promedio con un{" "}
          <code>data-*</code> y un <code>title</code>.
        </p>
        <KapiTable
          card
          keyField="id"
          columns={BASE}
          rows={small.slice(0, 8)}
          maxHeight={420}
          selectable
          rowMenu={rowMenu}
          mobileCards
          onRowClick={setDetailRow}
          getRowProps={(r) =>
            r.promedio === null ? { "data-sin-promedio": true, title: "Sin promedio cargado" } : {}
          }
        />
        <p className="demo-doc">
          <code>getRowHref</code>: la primera columna lleva un enlace de verdad a la ficha. Ctrl/Cmd o el
          botón del medio abren otra pestaña; un clic simple pasa por <code>onRowNavigate</code> (acá abre el
          mismo detalle, como haría un router). Un clic en el resto de la fila sigue el enlace, y arrastrar
          para copiar un documento no navega. Una fila sin acciones no dibuja el botón ⋯.
        </p>
        <KapiTable
          card
          keyField="id"
          columns={[
            {
              key: "nombre",
              label: "Nombre",
              width: 200,
              sticky: true,
              secondary: (r: Participante) => `Exp. ${r.expediente}`
            },
            { key: "especialidad", label: "Especialidad" },
            { key: "ingreso", label: "Ingreso" }
          ]}
          rows={small.slice(0, 5)}
          maxHeight={360}
          mobileCards
          getRowHref={(r) => `#ficha-${r.id}`}
          onRowNavigate={(href) => setDetailRow(small.find((r) => `#ficha-${r.id}` === href) ?? null)}
          rowMenu={(r) => (r.promedio === null ? [] : rowMenu(r))}
          renderSubComponent={(r) => <p style={{ margin: 0 }}>Ingresó el {r.ingreso}.</p>}
        />
        <KapiOffcanvas
          open={detailRow !== null}
          onClose={() => setDetailRow(null)}
          title={detailRow?.nombre ?? ""}
          subtitle={detailRow?.expediente}
        >
          {detailRow && (
            <KapiDescriptionList
              items={[
                { label: "Expediente", value: detailRow.expediente },
                { label: "Especialidad", value: detailRow.especialidad },
                { label: "Ingreso", value: detailRow.ingreso },
                {
                  label: "Promedio",
                  value: detailRow.promedio === null ? "—" : detailRow.promedio.toFixed(1)
                }
              ]}
            />
          )}
        </KapiOffcanvas>
      </>
    )
  };

  return (
    <DemoPage
      title="Tabla"
      subtitle="KapiTable<T>: sticky, copiar por celda, menú ⋯, doble click derecho, selección, virtualización y ordenamiento por header."
    >
      <PhoneCards />
      <FitDataTable />
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Variantes de tabla" />
      {panels[tab]}
    </DemoPage>
  );
};
