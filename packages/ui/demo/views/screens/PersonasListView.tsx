import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, GraduationCap, MapPin, Plus, Search, UserCog } from "lucide-react";
import {
  KapiButton,
  KapiCluster,
  KapiSelect,
  KapiSegmented,
  KapiSkeleton,
  KapiStack,
  KapiTable,
  kapiToast,
  type KapiSegmentedItem,
  type KapiSelectOption,
  type KapiTableColumn,
  type KapiMenuItem
} from "@kapiuara/ui";
import { PERSONAS, PERSPECTIVAS } from "../mock/personas";
import type { Persona, Perspectiva } from "../mock/types";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import { Pill } from "./shared";
import "./screens.css";

const TODAS = "Todas";
const PAGE_SIZES = [5, 10, 20];
const PERSPECTIVA_ITEMS: KapiSegmentedItem<Perspectiva>[] = PERSPECTIVAS.map((x) => ({
  id: x.id,
  label: x.label,
  count: x.total
}));

/** Opciones de `KapiSelect` desde valores sueltos (el valor es también la etiqueta). */
const toOptions = (values: (string | number)[]): KapiSelectOption[] =>
  values.map((v) => ({ value: String(v), label: String(v) }));

const SEDES = toOptions([TODAS, ...Array.from(new Set(PERSONAS.map((p) => p.sede)))]);
const ESPECIALIDADES = toOptions([
  TODAS,
  ...Array.from(new Set(PERSONAS.map((p) => p.especialidad).filter((c) => c !== "—")))
]);
const PAGE_SIZE_OPTIONS = toOptions(PAGE_SIZES);
const ESTADOS: KapiSelectOption[] = Array.from(new Set(PERSONAS.map((p) => p.estado.label))).map((e) => ({
  value: e,
  label: e
}));
const SKELETON_ROWS = 7;

const perspectivaDe = (p: Persona, persp: Perspectiva): boolean => {
  const rol = PERSPECTIVAS.find((x) => x.id === persp)?.rol;
  // "Campus" no está modelado en el mock de personas: no filtra por rol.
  return !rol || p.roles.some((r) => r.label === rol);
};

const TableSkeleton = () => (
  <KapiStack
    gap="var(--kapi-space-3)"
    className="scr__skeleton"
    aria-busy="true"
    aria-label="Cargando personas"
  >
    {Array.from({ length: SKELETON_ROWS }, (_, i) => (
      <KapiCluster key={i} gap="var(--kapi-space-7)" wrap={false} className="scr__skrow">
        <KapiSkeleton width={36} height={36} radius={11} />
        <KapiSkeleton width="40%" height={14} />
        <KapiSkeleton width={90} height={14} />
        <KapiSkeleton width={70} height={22} radius={999} />
      </KapiCluster>
    ))}
  </KapiStack>
);

/** Pantalla Personas · listado: perspectivas, filtros y KapiTable con datos mock. */
export const PersonasListView = ({ ctx }: { ctx: ScreenCtx }) => {
  const [persp, setPersp] = useState<Perspectiva>("participantes");
  const [busqueda, setBusqueda] = useState("");
  const [sede, setSede] = useState(TODAS);
  const [especialidad, setEspecialidad] = useState(TODAS);
  const [estado, setEstado] = useState<string | null>(null);
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);

  // Simula la carga para mostrar el skeleton (con datos reales sale del fetch).
  useEffect(() => {
    const t = window.setTimeout(() => setCargando(false), 700);
    return () => window.clearTimeout(t);
  }, []);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return PERSONAS.filter(
      (p) =>
        perspectivaDe(p, persp) &&
        (sede === TODAS || p.sede === sede) &&
        (especialidad === TODAS || p.especialidad === especialidad) &&
        (!estado || p.estado.label === estado) &&
        (!q || `${p.nombre} ${p.dni}`.toLowerCase().includes(q))
    );
  }, [persp, busqueda, sede, especialidad, estado]);

  const totalPag = Math.max(1, Math.ceil(filtradas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPag);
  const visibles = filtradas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  /** Cualquier cambio de filtro vuelve a la página 1. */
  const filtro =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPagina(1);
    };

  const { go } = ctx;
  const ver = useCallback((p: Persona) => go(SCREEN_GROUP, "persona", p.id), [go]);

  const columns = useMemo<KapiTableColumn<Persona>[]>(
    () => [
      {
        key: "nombre",
        label: "Persona",
        width: 210,
        sticky: true,
        sortable: true,
        render: (p) => (
          <KapiCluster gap={11} wrap={false} className="scr__person">
            <span className="kapi-ptbl__av">{p.ini}</span>
            <div>
              <div className="kapi-strong scr__ellipsis">{p.nombre}</div>
              <div className="kapi-muted">DNI {p.dni}</div>
            </div>
          </KapiCluster>
        )
      },
      {
        key: "roles",
        label: "Perspectiva",
        width: 150,
        render: (p) => (
          <KapiCluster gap={5} wrap={false}>
            {p.roles.map((r) => (
              <Pill key={r.label} tone={r.tone}>
                {r.label}
              </Pill>
            ))}
          </KapiCluster>
        )
      },
      {
        key: "especialidad",
        label: "Especialidad · Sede",
        flex: true,
        width: 200,
        sortable: true,
        render: (p) => (
          <div>
            <KapiCluster gap={7} wrap={false}>
              <span className="kapi-strong">{p.especialidad}</span>
              {p.extra && <Pill tone="primary">{p.extra}</Pill>}
            </KapiCluster>
            <div className="kapi-muted">{p.sede}</div>
          </div>
        )
      },
      {
        key: "estado",
        label: "Estado",
        width: 110,
        sortable: true,
        sortValue: (p) => p.estado.label,
        render: (p) => <Pill tone={p.estado.tone}>{p.estado.label}</Pill>
      },
      {
        key: "ver",
        label: <span className="kapi-sr-only">Ver</span>,
        width: 70,
        align: "right",
        render: (p) => (
          <KapiButton size="sm" tone="primary" variant="tonal" onClick={() => ver(p)}>
            Ver
          </KapiButton>
        )
      }
    ],
    [ver]
  );

  const rowMenu = (p: Persona): KapiMenuItem[] => [
    { label: "Ver detalle", icon: <Eye size={15} strokeWidth={2} />, onClick: () => ver(p) },
    {
      label: "Cambiar rol",
      icon: <UserCog size={15} strokeWidth={2} />,
      onClick: () => kapiToast.info(`Cambiar rol de ${p.nombre} (demo)`)
    },
    { sep: true },
    {
      label: "Suspender",
      tone: "danger",
      onClick: () => kapiToast.warning(`${p.nombre} suspendido (demo)`)
    }
  ];

  return (
    <div className="scr">
      <div className="scr__head">
        <div>
          <div className="kapi-breadcrumb">
            Gestión · <b>Personas</b>
          </div>
          <h1 className="kapi-title">Personas</h1>
        </div>
        <div className="scr__actions">
          <div className="scr__railtoggle">{ctx.demoChrome}</div>
          <KapiButton
            tone="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => kapiToast.success("Nueva persona (demo)")}
          >
            Nueva persona
          </KapiButton>
        </div>
      </div>

      <div className="scr__tabs">
        <KapiSegmented
          aria-label="Perspectiva"
          items={PERSPECTIVA_ITEMS}
          value={persp}
          onChange={filtro(setPersp)}
        />
      </div>

      <div className="kapi-filters">
        <label className="kapi-filterchip scr__search">
          <Search size={15} strokeWidth={1.9} color="var(--kapi-muted-2)" />
          <input
            value={busqueda}
            onChange={(e) => filtro(setBusqueda)(e.target.value)}
            placeholder="Buscar por nombre o DNI…"
            aria-label="Buscar por nombre o DNI"
          />
        </label>
        <KapiSelect
          variant="chip"
          value={sede}
          options={SEDES}
          onChange={(v) => v !== null && filtro(setSede)(v)}
          chipLabel="Sede"
          icon={<MapPin size={15} strokeWidth={1.9} color="var(--kapi-primary)" />}
        />
        <KapiSelect
          variant="chip"
          value={especialidad}
          options={ESPECIALIDADES}
          onChange={(v) => v !== null && filtro(setEspecialidad)(v)}
          chipLabel="Especialidad"
          icon={<GraduationCap size={15} strokeWidth={1.9} color="var(--kapi-primary)" />}
        />
        <div className="scr__select">
          <KapiSelect
            size="sm"
            options={ESTADOS}
            value={estado}
            onChange={(v) => filtro(setEstado)(v)}
            clearable
            placeholder="Estado…"
            aria-label="Filtrar por estado"
          />
        </div>
      </div>

      <div className="kapi-card scr__tablecard">
        {cargando ? (
          <TableSkeleton />
        ) : visibles.length ? (
          <KapiTable<Persona>
            columns={columns}
            rows={visibles}
            maxHeight="none"
            rowMenu={rowMenu}
            onCopy={() => kapiToast.info("Copiado")}
          />
        ) : (
          <KapiStack gap="var(--kapi-space-3)" align="center" className="scr__empty">
            <Search size={28} strokeWidth={1.6} color="var(--kapi-muted-2)" />
            <b>Sin resultados</b>
            <span>Probá con otro texto o cambiá los filtros.</span>
          </KapiStack>
        )}

        {!cargando && (
          <div className="scr__pag">
            <KapiCluster>
              <span className="kapi-muted">Filas</span>
              <KapiSelect
                variant="chip"
                aria-label="Filas por página"
                value={String(porPagina)}
                options={PAGE_SIZE_OPTIONS}
                onChange={(v) => v !== null && filtro(setPorPagina)(Number(v))}
              />
              <span className="kapi-muted">{filtradas.length} personas</span>
            </KapiCluster>
            <KapiCluster>
              <span className="kapi-muted">
                Página <b>{paginaActual}</b> de {totalPag}
              </span>
              <KapiButton
                size="sm"
                disabled={paginaActual <= 1}
                icon={<ChevronLeft size={15} strokeWidth={2.2} />}
                onClick={() => setPagina(paginaActual - 1)}
              >
                Anterior
              </KapiButton>
              <KapiButton
                size="sm"
                disabled={paginaActual >= totalPag}
                onClick={() => setPagina(paginaActual + 1)}
              >
                Siguiente <ChevronRight size={15} strokeWidth={2.2} />
              </KapiButton>
            </KapiCluster>
          </div>
        )}
      </div>
    </div>
  );
};
