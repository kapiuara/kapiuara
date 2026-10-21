import { useEffect, useMemo, useState } from "react";
import { Eye, FolderPlus, Plus, RefreshCw, SearchX, ServerCrash, Shuffle } from "lucide-react";
import {
  CapyAlert,
  CapyButton,
  CapyEmpty,
  CapyFacetedSearch,
  CapyField,
  CapyMenuButton,
  CapyModal,
  CapySelect,
  CapyTable,
  CapyTextarea,
  capyConfirm,
  capyToast,
  type CapyFacet,
  type CapyFacetChip,
  type CapyMenuItem,
  type CapySelectOption,
  type CapyTableColumn,
  type CapyTableSortState
} from "@capy/ui";
import {
  AREAS,
  TIPOS,
  TIPO_IDS,
  estadoDef,
  fmtDate,
  fmtIso,
  fmtRel,
  isDemorado,
  transicionesDe,
  type Categoria,
  type TipoId,
  type Tramite
} from "../../mock/tramites";
import { SCREEN_GROUP, type ScreenCtx } from "../shared";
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
  desde: string | null;
  hasta: string | null;
};
const SIN_FILTROS: Filtros = {
  texto: "",
  tipo: null,
  estado: null,
  area: null,
  categoria: null,
  demorados: false,
  desde: null,
  hasta: null
};

const PAGE_SIZES = [10, 20, 50];

const estadoLabel = (t: Tramite) => estadoDef(t.tipo, t.estado).label;

/** Valor de orden de cada columna ordenable (la tabla pagina "en el servidor", así que ordena la pantalla). */
const SORT_VALUE: Record<string, (t: Tramite) => string | number> = {
  numero: (t) => t.numero,
  asunto: (t) => t.asunto,
  estado: (t) => estadoLabel(t),
  area: (t) => t.area,
  actualizado: (t) => t.actualizado.getTime(),
  creado: (t) => t.creado.getTime()
};

const sortTramites = (rows: Tramite[], sort: CapyTableSortState | null): Tramite[] => {
  const get = sort ? SORT_VALUE[sort.key] : undefined;
  if (!sort || !get) return rows;
  const dir = sort.direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    return (
      (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")) *
      dir
    );
  });
};

const countBy = (rows: Tramite[], key: (t: Tramite) => string) => {
  const m = new Map<string, number>();
  rows.forEach((t) => m.set(key(t), (m.get(key(t)) ?? 0) + 1));
  return m;
};

/** Pantalla Trámites · listado: filtros facetados, tabla paginada con selección y acciones masivas. */
export const TramitesListView = ({ ctx, param }: { ctx: ScreenCtx; param: string }) => {
  const { tramites, simulateError } = useTramitesStore();
  const [f, setF] = useState<Filtros>(SIN_FILTROS);
  const [sort, setSort] = useState<CapyTableSortState | null>({ key: "actualizado", direction: "desc" });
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
        (!f.desde || fmtIso(t.creado) >= f.desde) &&
        (!f.hasta || fmtIso(t.creado) <= f.hasta)
    );
  }, [tramites, f]);

  const ordenados = useMemo(() => sortTramites(filtrados, sort), [filtrados, sort]);
  const totalPages = Math.max(1, Math.ceil(ordenados.length / pageSize));
  const current = Math.min(page, totalPages);
  const visibles = ordenados.slice((current - 1) * pageSize, current * pageSize);

  // Conteos sobre el total (las facetas muestran cuántos hay de cada valor).
  const facets = useMemo<CapyFacet[]>(() => {
    const porTipo = countBy(tramites, (t) => t.tipo);
    const porEstado = countBy(tramites, estadoLabel);
    const porArea = countBy(tramites, (t) => t.area);
    const porCat = countBy(tramites, (t) => TIPOS[t.tipo].categoria);
    return [
      {
        key: "tipo",
        label: "Tipo",
        kind: "list",
        options: TIPO_IDS.map((id) => ({
          value: id,
          label: `${TIPOS[id].nombre} (${porTipo.get(id) ?? 0})`
        })),
        apply: (v) => set({ tipo: v as TipoId })
      },
      {
        key: "estado",
        label: "Estado",
        kind: "list",
        options: [...porEstado.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([e, n]) => ({ value: e, label: `${e} (${n})` })),
        apply: (v) => set({ estado: v })
      },
      {
        key: "area",
        label: "Área",
        kind: "list",
        options: AREAS.map((a) => ({ value: a, label: `${a} (${porArea.get(a) ?? 0})` })),
        apply: (v) => set({ area: v })
      },
      {
        key: "categoria",
        label: "Categoría",
        kind: "list",
        options: (["Académico", "Administrativo"] as const).map((c) => ({
          value: c,
          label: `${c} (${porCat.get(c) ?? 0})`
        })),
        apply: (v) => set({ categoria: v as Categoria })
      },
      { key: "demorados", label: "Solo demorados", kind: "flag", apply: () => set({ demorados: true }) },
      { key: "desde", label: "Creado desde", kind: "date", apply: (v) => set({ desde: v }) },
      { key: "hasta", label: "Creado hasta", kind: "date", apply: (v) => set({ hasta: v }) }
    ];
  }, [tramites]);

  const isoToDate = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return fmtDate(new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  };

  const chips: CapyFacetChip[] = [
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
    ...(f.desde
      ? [{ key: "desde", label: `Desde: ${isoToDate(f.desde)}`, onRemove: () => set({ desde: null }) }]
      : []),
    ...(f.hasta
      ? [{ key: "hasta", label: `Hasta: ${isoToDate(f.hasta)}`, onRemove: () => set({ hasta: null }) }]
      : [])
  ];

  const reintentar = async () => {
    setLoading(true);
    await mockDelay(1200);
    setLoading(false);
    if (simulateError) capyToast.error("Sigue sin responder: apaga «Simular error de carga» en el panel.");
  };

  const columns: CapyTableColumn<Tramite>[] = [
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
          className="capy-link trm-num trm-linkbtn"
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
          <span className="capy-strong trm-ellipsis">{t.asunto}</span>
          <span className="capy-muted trm-ellipsis">{TIPOS[t.tipo].nombre}</span>
        </div>
      )
    },
    {
      key: "estado",
      label: "Estado",
      width: 190,
      sortable: true,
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
      render: (t) => <span className="capy-muted">{TIPOS[t.tipo].categoria}</span>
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
      render: (t) => <span className="capy-muted">{fmtRel(t.actualizado)}</span>
    }
  ];

  const rowMenu = (t: Tramite): CapyMenuItem[] => [
    { label: "Ver detalle", icon: <Eye size={15} />, onClick: () => go(TRAMITES_SECTIONS.detalle, t.id) },
    {
      label: "Agregar a «Urgentes»",
      icon: <FolderPlus size={15} />,
      onClick: () => {
        addToCarpeta("Urgentes", [t.id]);
        capyToast.success(`${t.numero} quedó en «Urgentes»`);
      }
    }
  ];

  const bulkActions = ({ ids, clear }: { ids: string[]; clear: () => void }) => (
    <>
      <CapyMenuButton
        label="Agregar a carpeta"
        icon={<FolderPlus size={15} />}
        drop="up"
        items={CARPETAS.map((c) => ({
          label: c,
          onClick: () => {
            addToCarpeta(c, ids);
            capyToast.success(`${ids.length} trámites agregados a «${c}»`);
            clear();
          }
        }))}
      />
      <CapyButton size="sm" variant="primary" icon={<Shuffle size={15} />} onClick={() => setBulk(ids)}>
        Cambiar estado
      </CapyButton>
    </>
  );

  const errorView = (
    <CapyEmpty
      icon={<ServerCrash size={28} strokeWidth={1.6} />}
      title="No pudimos cargar los trámites"
      description="El servidor no respondió. Revisa tu conexión y vuelve a intentarlo."
      action={
        <CapyButton variant="primary" icon={<RefreshCw size={15} />} onClick={() => void reintentar()}>
          Reintentar
        </CapyButton>
      }
    />
  );

  return (
    <div className="scr trm">
      <div className="scr__head">
        <div>
          <div className="capy-breadcrumb">
            Trámites · <b>Listado</b>
          </div>
          <h1 className="capy-title">Todos los trámites</h1>
        </div>
        <div className="scr__actions">
          <CapyButton
            variant="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => setNuevoOpen(true)}
          >
            Nuevo trámite
          </CapyButton>
        </div>
      </div>

      <div className="trm-filters">
        <CapyFacetedSearch facets={facets} chips={chips} onText={(texto) => set({ texto })} />
        {chips.length > 0 && (
          <CapyButton size="sm" variant="ghost" onClick={() => set(SIN_FILTROS)}>
            Limpiar todo
          </CapyButton>
        )}
      </div>

      <div className="capy-card scr__tablecard">
        {simulateError && !loading ? (
          errorView
        ) : (
          <CapyTable<Tramite, "id">
            columns={columns}
            rows={visibles}
            loading={loading}
            loadingRows={pageSize > 10 ? 10 : pageSize}
            maxHeight="none"
            selectable
            selectedIds={selected}
            onSelectedIdsChange={setSelected}
            rowLabel={(t) => t.numero}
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
            exportCsv={{ fileName: "tramites.csv" }}
            mobileCards
            emptyMessage={
              <CapyEmpty
                icon={<SearchX size={28} strokeWidth={1.6} />}
                title="Ningún trámite con estos filtros"
                description="Quita algún filtro o búscalo por número."
                action={
                  <CapyButton size="sm" onClick={() => set(SIN_FILTROS)}>
                    Limpiar todo
                  </CapyButton>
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
    </div>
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
  const options: CapySelectOption[] = [...destinos.entries()].map(([id, d]) => ({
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
    const ok = await capyConfirm({
      title: `¿Cambiar a «${elegido.label}»?`,
      message: `Se aplica a ${elegido.n} de los ${list.length} trámites elegidos; el resto no admite ese cambio.`,
      variant: "warning",
      confirmLabel: "Cambiar estado",
      onConfirm: () => mockRequest()
    });
    if (!ok) return;
    const n = bulkChangeEstado(
      list.map((t) => t.id),
      to,
      motivo.trim() || undefined
    );
    capyToast.success(`Se cambió el estado de ${n} trámites`);
    setTo(null);
    setMotivo("");
    setTried(false);
    onDone();
  };

  return (
    <CapyModal
      open={ids !== null}
      onClose={close}
      title="Cambiar estado"
      subtitle={`${list.length} trámites seleccionados`}
      footer={
        <>
          <CapyButton onClick={close}>Cancelar</CapyButton>
          <CapyButton variant="primary" onClick={() => void aplicar()}>
            Aplicar
          </CapyButton>
        </>
      }
    >
      <div className="trm-form trm-form--single">
        {options.length === 0 ? (
          <CapyAlert variant="warning" title="Sin cambios posibles">
            Los trámites elegidos ya están en un estado final.
          </CapyAlert>
        ) : (
          <CapyField
            label="Nuevo estado"
            required
            help="Cada tipo de trámite tiene su propio circuito"
            {...(tried && !to ? { status: "err" as const } : {})}
          >
            <CapySelect options={options} value={to} onChange={setTo} />
          </CapyField>
        )}
        <CapyTextarea
          label="Motivo"
          required={!!elegido?.motivo}
          help={elegido?.motivo ? "Obligatorio para este cambio" : "Opcional: queda en la actividad"}
          autosize
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          {...(tried && faltaMotivo ? { status: "err" as const } : {})}
        />
      </div>
    </CapyModal>
  );
};
