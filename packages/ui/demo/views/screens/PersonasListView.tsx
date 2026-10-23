import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, GraduationCap, MapPin, Plus, Search, UserCog } from "lucide-react";
import {
  KapiuaraButton,
  KapiuaraDropdown,
  KapiuaraSelect,
  KapiuaraSkeleton,
  KapiuaraTable,
  kapiuaraToast,
  type KapiuaraSelectOption,
  type KapiuaraTableColumn,
  type KapiuaraMenuItem
} from "@kapiuara/ui";
import { PERSONAS, PERSPECTIVAS } from "../mock/personas";
import type { Persona, Perspectiva } from "../mock/types";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import { Pill } from "./shared";
import "./screens.css";

const TODAS = "Todas";
const PAGE_SIZES = [5, 10, 20];
const SEDES = [TODAS, ...Array.from(new Set(PERSONAS.map((p) => p.sede)))];
const CARRERAS = [TODAS, ...Array.from(new Set(PERSONAS.map((p) => p.carrera).filter((c) => c !== "—")))];
const ESTADOS: KapiuaraSelectOption[] = Array.from(new Set(PERSONAS.map((p) => p.estado.label))).map((e) => ({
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
  <div className="scr__skeleton" aria-busy="true" aria-label="Cargando personas">
    {Array.from({ length: SKELETON_ROWS }, (_, i) => (
      <div key={i} className="scr__skrow">
        <KapiuaraSkeleton width={36} height={36} radius={11} />
        <KapiuaraSkeleton width="40%" height={14} />
        <KapiuaraSkeleton width={90} height={14} />
        <KapiuaraSkeleton width={70} height={22} radius={999} />
      </div>
    ))}
  </div>
);

/** Pantalla Personas · listado: perspectivas, filtros y KapiuaraTable con datos mock. */
export const PersonasListView = ({ ctx }: { ctx: ScreenCtx }) => {
  const [persp, setPersp] = useState<Perspectiva>("alumnos");
  const [busqueda, setBusqueda] = useState("");
  const [sede, setSede] = useState(TODAS);
  const [carrera, setCarrera] = useState(TODAS);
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
        (carrera === TODAS || p.carrera === carrera) &&
        (!estado || p.estado.label === estado) &&
        (!q || `${p.nombre} ${p.dni}`.toLowerCase().includes(q))
    );
  }, [persp, busqueda, sede, carrera, estado]);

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

  const columns = useMemo<KapiuaraTableColumn<Persona>[]>(
    () => [
      {
        key: "nombre",
        label: "Persona",
        width: 210,
        sticky: true,
        sortable: true,
        render: (p) => (
          <div className="scr__person">
            <span className="kapiuara-ptbl__av">{p.ini}</span>
            <div>
              <div className="kapiuara-strong scr__ellipsis">{p.nombre}</div>
              <div className="kapiuara-muted">DNI {p.dni}</div>
            </div>
          </div>
        )
      },
      {
        key: "roles",
        label: "Perspectiva",
        width: 150,
        render: (p) => (
          <div className="scr__pills scr__pills--nowrap">
            {p.roles.map((r) => (
              <Pill key={r.label} tone={r.tone}>
                {r.label}
              </Pill>
            ))}
          </div>
        )
      },
      {
        key: "carrera",
        label: "Carrera · Sede",
        flex: true,
        width: 200,
        sortable: true,
        render: (p) => (
          <div>
            <div className="scr__career">
              <span className="kapiuara-strong">{p.carrera}</span>
              {p.extra && <Pill tone="primary">{p.extra}</Pill>}
            </div>
            <div className="kapiuara-muted">{p.sede}</div>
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
        label: "",
        width: 70,
        align: "right",
        render: (p) => (
          <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => ver(p)}>
            Ver
          </KapiuaraButton>
        )
      }
    ],
    [ver]
  );

  const rowMenu = (p: Persona): KapiuaraMenuItem[] => [
    { label: "Ver detalle", icon: <Eye size={15} strokeWidth={2} />, onClick: () => ver(p) },
    {
      label: "Cambiar rol",
      icon: <UserCog size={15} strokeWidth={2} />,
      onClick: () => kapiuaraToast.info(`Cambiar rol de ${p.nombre} (demo)`)
    },
    { sep: true },
    {
      label: "Suspender",
      danger: true,
      onClick: () => kapiuaraToast.warning(`${p.nombre} suspendido (demo)`)
    }
  ];

  return (
    <div className="scr">
      <div className="scr__head">
        <div>
          <div className="kapiuara-breadcrumb">
            Gestión · <b>Personas</b>
          </div>
          <h1 className="kapiuara-title">Personas</h1>
        </div>
        <div className="scr__actions">
          <div className="scr__railtoggle">{ctx.railToggle}</div>
          <KapiuaraButton
            variant="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => kapiuaraToast.success("Nueva persona (demo)")}
          >
            Nueva persona
          </KapiuaraButton>
        </div>
      </div>

      <div className="scr__tabs">
        <div className="kapiuara-persp" role="tablist" aria-label="Perspectiva">
          {PERSPECTIVAS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={persp === x.id}
              className={`kapiuara-persp__btn${persp === x.id ? " kapiuara-persp__btn--on" : ""}`}
              onClick={() => filtro(setPersp)(x.id)}
            >
              {x.label}
              <span className="kapiuara-persp__n">{x.total}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="kapiuara-filters">
        <label className="kapiuara-filterchip scr__search">
          <Search size={15} strokeWidth={1.9} color="var(--kapiuara-muted-2)" />
          <input
            value={busqueda}
            onChange={(e) => filtro(setBusqueda)(e.target.value)}
            placeholder="Buscar por nombre o DNI…"
            aria-label="Buscar por nombre o DNI"
          />
        </label>
        <KapiuaraDropdown
          value={sede}
          options={SEDES}
          onChange={filtro(setSede)}
          label="Sede"
          icon={<MapPin size={15} strokeWidth={1.9} color="var(--kapiuara-primary)" />}
        />
        <KapiuaraDropdown
          value={carrera}
          options={CARRERAS}
          onChange={filtro(setCarrera)}
          label="Carrera"
          minWidth={200}
          icon={<GraduationCap size={15} strokeWidth={1.9} color="var(--kapiuara-primary)" />}
        />
        <div className="scr__select">
          <KapiuaraSelect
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

      <div className="kapiuara-card scr__tablecard">
        {cargando ? (
          <TableSkeleton />
        ) : visibles.length ? (
          <KapiuaraTable<Persona>
            columns={columns}
            rows={visibles}
            maxHeight="none"
            rowMenu={rowMenu}
            onCopy={() => kapiuaraToast.info("Copiado")}
          />
        ) : (
          <div className="scr__empty">
            <Search size={28} strokeWidth={1.6} color="var(--kapiuara-muted-2)" />
            <b>Sin resultados</b>
            <span>Probá con otro texto o cambiá los filtros.</span>
          </div>
        )}

        {!cargando && (
          <div className="scr__pag">
            <div>
              <span className="kapiuara-muted">Filas</span>
              <KapiuaraDropdown
                value={porPagina}
                options={PAGE_SIZES}
                onChange={filtro(setPorPagina)}
                drop="up"
                minWidth={80}
              />
              <span className="kapiuara-muted">{filtradas.length} personas</span>
            </div>
            <div>
              <span className="kapiuara-muted">
                Página <b>{paginaActual}</b> de {totalPag}
              </span>
              <KapiuaraButton
                size="sm"
                disabled={paginaActual <= 1}
                icon={<ChevronLeft size={15} strokeWidth={2.2} />}
                onClick={() => setPagina(paginaActual - 1)}
              >
                Anterior
              </KapiuaraButton>
              <KapiuaraButton
                size="sm"
                disabled={paginaActual >= totalPag}
                onClick={() => setPagina(paginaActual + 1)}
              >
                Siguiente <ChevronRight size={15} strokeWidth={2.2} />
              </KapiuaraButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
