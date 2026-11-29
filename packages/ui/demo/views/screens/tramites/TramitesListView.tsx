import { useEffect, useMemo, useState } from "react";
import { Eye, FolderPlus, Plus, RefreshCw, SearchX, ServerCrash, Shuffle } from "lucide-react";
import {
  KapiAlert,
  KapiBreadcrumb,
  KapiButton,
  KapiCluster,
  KapiEmpty,
  KapiFacetedSearch,
  KapiField,
  KapiMenuButton,
  KapiModal,
  KapiSelect,
  KapiStack,
  KapiTable,
  KapiTextarea,
  kapiConfirm,
  kapiToast,
  type KapiFacet,
  type KapiFacetChip,
  type KapiMenuItem,
  type KapiSelectOption,
  type KapiTableColumn,
  type KapiTableSelectionPreset,
  type KapiTableSortState,
  formatRelativeTime,
  paginateRows,
  parseDateRangeValue,
  sortRowsByColumn
} from "@kapiuara/ui";
import {
  AREAS,
  TIPOS,
  TIPO_IDS,
  estadoDef,
  fmtDate,
  fmtIso,
  isDemorado,
  transicionesDe,
  type Categoria,
  type TipoId,
  type Tramite
} from "../../mock/tramites";
import { formatIsoDay } from "../../isoDate";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import { NuevoTramiteModal } from "./NuevoTramiteModal";
import { DemoradoTag, EstadoBadge } from "./parts";
import { NUEVO_PARAM, TRAMITES_SECTIONS } from "./routes";
import {
  CARPETAS,
  addToCarpeta,
  bulkChangeEstado,
  getTramite,
  mockDelay,
  mockRequest,
  useTramitesStore
} from "./store";

type Filtros = {
  texto: string;
  tipo: TipoId | null;
  estado: string | null;
  area: string | null;
  categoria: Categoria | null;
  demorados: boolean;
  /** Rango de creación (`yyyy-mm-dd`, inclusive), de la faceta `dateRange`. */
  creado: { from: string; to: string } | null;
};
const SIN_FILTROS: Filtros = {
  texto: "",
  tipo: null,
  estado: null,
  area: null,
  categoria: null,
  demorados: false,
  creado: null
};

const PAGE_SIZES = [10, 20, 50];

const estadoLabel = (t: Tramite) => estadoDef(t.tipo, t.estado).label;

/** Condiciones del menú de la cabecera: seleccionan, entre los trámites de la página, los que las cumplen. */
const SELECTION_PRESETS: KapiTableSelectionPreset<Tramite>[] = [
  { id: "presentada", label: "Presentada", match: (t) => estadoLabel(t) === "Presentada" },
  { id: "en-analisis", label: "En análisis", match: (t) => estadoLabel(t) === "En análisis" },
  { id: "demorados", label: "Demorados", match: (t) => isDemorado(t) }
];

const countBy = (rows: Tramite[], key: (t: Tramite) => string) => {
  const m = new Map<string, number>();
  rows.forEach((t) => m.set(key(t), (m.get(key(t)) ?? 0) + 1));
  return m;
};

/** Pantalla Trámites · listado: filtros facetados, tabla paginada con selección y acciones masivas. */
export const TramitesListView = ({ ctx, param }: { ctx: ScreenCtx; param: string }) => {
  const { tramites, simulateError, now } = useTramitesStore();
  const [f, setF] = useState<Filtros>(SIN_FILTROS);
  const [sort, setSort] = useState<KapiTableSortState | null>({ key: "actualizado", direction: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [bulk, setBulk] = useState<string[] | null>(null);
  const [nuevoOpen, setNuevoOpen] = useState(param === NUEVO_PARAM);
  const go = (section: string, p?: string) => ctx.go(SCREEN_GROUP, section, p);

  // `#/pantallas/tramites/nuevo` (desde el panel u otra pantalla) abre el alta.
  useEffect(() => {
    if (param === NUEVO_PARAM) setNuevoOpen(true);
  }, [param]);

  const set = (patch: Partial<Filtros>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const filtrados = useMemo(() => {
    const q = f.texto.trim().toLowerCase();
    return tramites.filter(
      (t) =>
        (!q || `${t.numero} ${t.asunto} ${t.solicitante}`.toLowerCase().includes(q)) &&
        (!f.tipo || t.tipo === f.tipo) &&
        (!f.estado || estadoLabel(t) === f.estado) &&
        (!f.area || t.area === f.area) &&
        (!f.categoria || TIPOS[t.tipo].categoria === f.categoria) &&
        (!f.demorados || isDemorado(t)) &&
        (!f.creado || (fmtIso(t.creado) >= f.creado.from && fmtIso(t.creado) <= f.creado.to))
    );
  }, [tramites, f]);

  // Conteos sobre el total (las facetas muestran cuántos hay de cada valor).
  const facets = useMemo<KapiFacet[]>(() => {
    const porTipo = countBy(tramites, (t) => t.tipo);
    const porEstado = countBy(tramites, estadoLabel);
    const porArea = countBy(tramites, (t) => t.area);
    const porCat = countBy(tramites, (t) => TIPOS[t.tipo].categoria);
    return [
      {
        key: "tipo",
        label: "Tipo",
        kind: "list",
        options: TIPO_IDS.map((id) => ({ value: id, label: TIPOS[id].nombre, count: porTipo.get(id) ?? 0 })),
        apply: (v) => set({ tipo: v as TipoId })
      },
      {
        key: "estado",
        label: "Estado",
        kind: "list",
        options: [...porEstado.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([e, n]) => ({ value: e, label: e, count: n })),
        apply: (v) => set({ estado: v })
      },
      {
        key: "area",
        label: "Área",
        kind: "list",
        options: AREAS.map((a) => ({ value: a, label: a, count: porArea.get(a) ?? 0 })),
        apply: (v) => set({ area: v })
      },
      {
        key: "categoria",
        label: "Categoría",
        kind: "list",
        options: (["Académico", "Administrativo"] as const).map((c) => ({
          value: c,
          label: c,
          count: porCat.get(c) ?? 0
        })),
        apply: (v) => set({ categoria: v as Categoria })
      },
      { key: "demorados", label: "Solo demorados", kind: "flag", apply: () => set({ demorados: true }) },
      {
        key: "creado",
        label: "Creado entre",
        kind: "dateRange",
        apply: (v) => set({ creado: parseDateRangeValue(v) })
      }
    ];
  }, [tramites]);

  const chips: KapiFacetChip[] = [
    ...(f.texto ? [{ key: "texto", label: `Texto: ${f.texto}`, onRemove: () => set({ texto: "" }) }] : []),
    ...(f.tipo
      ? [{ key: "tipo", label: `Tipo: ${TIPOS[f.tipo].nombre}`, onRemove: () => set({ tipo: null }) }]
      : []),
    ...(f.estado
      ? [{ key: "estado", label: `Estado: ${f.estado}`, onRemove: () => set({ estado: null }) }]
      : []),
    ...(f.area ? [{ key: "area", label: `Área: ${f.area}`, onRemove: () => set({ area: null }) }] : []),
    ...(f.categoria
      ? [{ key: "categoria", label: `Categoría: ${f.categoria}`, onRemove: () => set({ categoria: null }) }]
      : []),
    ...(f.demorados
      ? [{ key: "demorados", label: "Demorados", onRemove: () => set({ demorados: false }) }]
      : []),
    ...(f.creado
      ? [
          {
            key: "creado",
            label: `Creado: ${formatIsoDay(f.creado.from)} al ${formatIsoDay(f.creado.to)}`,
            onRemove: () => set({ creado: null })
          }
        ]
      : [])
  ];

  const reintentar = async () => {
    setLoading(true);
    await mockDelay(1200);
    setLoading(false);
    if (simulateError) kapiToast.danger("Sigue sin responder: apaga «Simular error de carga» en el panel.");
  };

  const columns: KapiTableColumn<Tramite>[] = [
    {
      key: "numero",
      label: "Número",
      width: 170,
      sticky: true,
      sortable: true,
      csvValue: (t) => t.numero,
      render: (t) => (
        <button
          type="button"
          className="kapi-link trm-num trm-linkbtn"
          onClick={() => go(TRAMITES_SECTIONS.detalle, t.id)}
        >
          {t.numero}
        </button>
      )
    },
    {
      key: "asunto",
      label: "Asunto",
      flex: true,
      width: 280,
      sortable: true,
      render: (t) => (
        <div className="trm-cell">
          <span className="kapi-strong trm-ellipsis">{t.asunto}</span>
          <span className="kapi-muted trm-ellipsis">{TIPOS[t.tipo].nombre}</span>
        </div>
      )
    },
    {
      key: "estado",
      label: "Estado",
      width: 190,
      sortable: true,
      sortValue: estadoLabel,
      csvValue: (t) => `${estadoLabel(t)}${isDemorado(t) ? " (demorado)" : ""}`,
      render: (t) => (
        <span className="trm-tags">
          <EstadoBadge t={t} />
          <DemoradoTag t={t} />
        </span>
      )
    },
    { key: "area", label: "Área", width: 170, sortable: true, hideable: true },
    { key: "solicitante", label: "Solicitante", width: 190, hideable: true },
    {
      key: "categoria",
      label: "Categoría",
      width: 130,
      hideable: true,
      csvValue: (t) => TIPOS[t.tipo].categoria,
      render: (t) => <span className="kapi-muted">{TIPOS[t.tipo].categoria}</span>
    },
    {
      key: "creado",
      label: "Creado",
      width: 120,
      sortable: true,
      hideable: true,
      csvValue: (t) => fmtDate(t.creado),
      render: (t) => fmtDate(t.creado)
    },
    {
      key: "actualizado",
      label: "Actualizado",
      width: 130,
      sortable: true,
      hideable: true,
      csvValue: (t) => fmtDate(t.actualizado),
      render: (t) => <span className="kapi-muted">{formatRelativeTime(t.actualizado, now)}</span>
    }
  ];

  // Paginado en el cliente: se ordena el conjunto filtrado con la lógica de la tabla y se recorta la página.
  const ordenados = sortRowsByColumn(filtrados, columns, sort, "es");
  const totalPages = Math.max(1, Math.ceil(ordenados.length / pageSize));
  const current = Math.min(page, totalPages);
  const visibles = paginateRows(ordenados, current, pageSize);

  const rowMenu = (t: Tramite): KapiMenuItem[] => [
    { label: "Ver detalle", icon: <Eye size={15} />, onClick: () => go(TRAMITES_SECTIONS.detalle, t.id) },
    {
      label: "Agregar a «Urgentes»",
      icon: <FolderPlus size={15} />,
      onClick: () => {
        addToCarpeta("Urgentes", [t.id]);
        kapiToast.success(`${t.numero} quedó en «Urgentes»`);
      }
    }
  ];

  const bulkActions = ({ ids, clear }: { ids: string[]; clear: () => void }) => (
    <>
      <KapiMenuButton
        label="Agregar a carpeta"
        icon={<FolderPlus size={15} />}
        drop="up"
        items={CARPETAS.map((c) => ({
          label: c,
          onClick: () => {
            addToCarpeta(c, ids);
            kapiToast.success(`${ids.length} trámites agregados a «${c}»`);
            clear();
          }
        }))}
      />
      <KapiButton size="sm" tone="primary" icon={<Shuffle size={15} />} onClick={() => setBulk(ids)}>
        Cambiar estado
      </KapiButton>
    </>
  );

  const errorView = (
    <KapiEmpty
      icon={<ServerCrash size={28} strokeWidth={1.6} />}
      title="No pudimos cargar los trámites"
      description="El servidor no respondió. Revisa tu conexión y vuelve a intentarlo."
      action={
        <KapiButton tone="primary" icon={<RefreshCw size={15} />} onClick={() => void reintentar()}>
          Reintentar
        </KapiButton>
      }
    />
  );

  return (
    <KapiStack gap="var(--kapi-space-7)" fill className="trm">
      <KapiCluster justify="between" gap="var(--kapi-space-6)" className="scr__head">
        <div>
          <KapiBreadcrumb items={[{ label: "Trámites" }, { label: "Listado" }]} />
          <h1 className="kapi-title">Todos los trámites</h1>
        </div>
        <KapiCluster gap="var(--kapi-space-4)">
          <KapiButton
            tone="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => setNuevoOpen(true)}
          >
            Nuevo trámite
          </KapiButton>
        </KapiCluster>
      </KapiCluster>

      <div className="trm-filters">
        <KapiFacetedSearch
          facets={facets}
          chips={chips}
          onText={(texto) => set({ texto })}
          onClearAll={() => set(SIN_FILTROS)}
        />
      </div>

      <div className="kapi-card scr__tablecard">
        {simulateError && !loading ? (
          errorView
        ) : (
          <KapiTable<Tramite, "id">
            columns={columns}
            rows={visibles}
            loading={loading}
            loadingRows={pageSize > 10 ? 10 : pageSize}
            maxHeight="none"
            selectable
            selectedIds={selected}
            onSelectedIdsChange={setSelected}
            rowLabel={(t) => t.numero}
            selectionPresets={SELECTION_PRESETS}
            bulkActions={bulkActions}
            rowMenu={rowMenu}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            manualSort
            columnToggle
            defaultColumnVisibility={{ categoria: false, creado: false }}
            exportCsv={{ fileName: "tramites.csv", rows: () => ordenados }}
            mobileCards
            emptyMessage={
              <KapiEmpty
                icon={<SearchX size={28} strokeWidth={1.6} />}
                title="Ningún trámite con estos filtros"
                description="Quita algún filtro o búscalo por número."
                action={
                  <KapiButton size="sm" onClick={() => set(SIN_FILTROS)}>
                    Limpiar todo
                  </KapiButton>
                }
              />
            }
            pagination={{
              page: current,
              pageSize,
              total: ordenados.length,
              onPageChange: setPage,
              pageSizeOptions: PAGE_SIZES,
              onPageSizeChange: (n) => {
                setPageSize(n);
                setPage(1);
              }
            }}
          />
        )}
      </div>

      <BulkEstadoModal
        ids={bulk}
        onClose={() => setBulk(null)}
        onDone={() => {
          setBulk(null);
          setSelected([]);
        }}
      />

      <NuevoTramiteModal
        open={nuevoOpen}
        onClose={() => {
          setNuevoOpen(false);
          if (param === NUEVO_PARAM) go(TRAMITES_SECTIONS.listado);
        }}
        onCreated={(t) => go(TRAMITES_SECTIONS.detalle, t.id)}
      />
    </KapiStack>
  );
};

/** Cambio de estado masivo: el destino se elige entre las transiciones posibles de la selección. */
const BulkEstadoModal = ({
  ids,
  onClose,
  onDone
}: {
  ids: string[] | null;
  onClose: () => void;
  onDone: () => void;
}) => {
  const [to, setTo] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [tried, setTried] = useState(false);
  const list = (ids ?? []).map(getTramite).filter((t): t is Tramite => !!t);

  const destinos = new Map<string, { label: string; motivo: boolean; n: number }>();
  list.forEach((t) =>
    transicionesDe(t).forEach((tr) => {
      const prev = destinos.get(tr.to);
      destinos.set(tr.to, {
        label: estadoDef(t.tipo, tr.to).label,
        motivo: (prev?.motivo ?? false) || !!tr.motivo,
        n: (prev?.n ?? 0) + 1
      });
    })
  );
  const options: KapiSelectOption[] = [...destinos.entries()].map(([id, d]) => ({
    value: id,
    label: `${d.label} · aplica a ${d.n} de ${list.length}`
  }));
  const elegido = to ? destinos.get(to) : undefined;
  const faltaMotivo = !!elegido?.motivo && !motivo.trim();

  const close = () => {
    setTo(null);
    setMotivo("");
    setTried(false);
    onClose();
  };

  const aplicar = async () => {
    setTried(true);
    if (!to || !elegido || faltaMotivo) return;
    const ok = await kapiConfirm({
      title: `¿Cambiar a «${elegido.label}»?`,
      message: `Se aplica a ${elegido.n} de los ${list.length} trámites elegidos; el resto no admite ese cambio.`,
      tone: "warning",
      confirmLabel: "Cambiar estado",
      onConfirm: () => mockRequest()
    });
    if (!ok) return;
    const n = bulkChangeEstado(
      list.map((t) => t.id),
      to,
      motivo.trim() || undefined
    );
    kapiToast.success(`Se cambió el estado de ${n} trámites`);
    setTo(null);
    setMotivo("");
    setTried(false);
    onDone();
  };

  return (
    <KapiModal
      open={ids !== null}
      onClose={close}
      title="Cambiar estado"
      subtitle={`${list.length} trámites seleccionados`}
      footer={
        <>
          <KapiButton onClick={close}>Cancelar</KapiButton>
          <KapiButton tone="primary" onClick={() => void aplicar()}>
            Aplicar
          </KapiButton>
        </>
      }
    >
      <div className="trm-form trm-form--single">
        {options.length === 0 ? (
          <KapiAlert tone="warning" title="Sin cambios posibles">
            Los trámites elegidos ya están en un estado final.
          </KapiAlert>
        ) : (
          <KapiField
            label="Nuevo estado"
            required
            help={tried && !to ? "Elige el nuevo estado" : "Cada tipo de trámite tiene su propio circuito"}
            {...(tried && !to ? { invalid: true } : {})}
          >
            <KapiSelect options={options} value={to} onChange={setTo} />
          </KapiField>
        )}
        <KapiTextarea
          label="Motivo"
          required={!!elegido?.motivo}
          help={elegido?.motivo ? "Obligatorio para este cambio" : "Opcional: queda en la actividad"}
          autosize
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          {...(tried && faltaMotivo ? { invalid: true } : {})}
        />
      </div>
    </KapiModal>
  );
};
