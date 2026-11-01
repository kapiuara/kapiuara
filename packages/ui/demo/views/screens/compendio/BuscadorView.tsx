import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Filter, Search, SearchX, ShieldCheck } from "lucide-react";
import {
  KapiBadge,
  KapiButton,
  KapiCluster,
  KapiEmpty,
  KapiInput,
  KapiOffcanvas,
  KapiPagination,
  KapiRadio,
  KapiStack,
  KapiTabs
} from "@kapiuara/ui";
import { formatIsoDay } from "../../isoDate";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import {
  BORRADOR_VACIO,
  DESDE_OPCIONES,
  FILTROS_VACIOS,
  ORGANOS,
  POR_PAGINA,
  SUGERENCIAS_SIN_RESULTADOS,
  TIPOS,
  VIGENCIAS,
  VIGENCIA_DEF,
  VIGENCIA_LATERAL,
  aniosDisponibles,
  aplicarBorrador,
  borradorDe,
  busquedaDeParam,
  buscar,
  citaCorta,
  contadorPoliticas,
  contarFacetas,
  extracto,
  filtrar,
  paginar,
  resaltar,
  verResultados,
  type Borrador,
  type Filtros
} from "./compendioLogic";
import { POLITICAS, type Política } from "./mock";
import { avisoDemo, enlaceInterno } from "./acciones";
import { CopiarButton, EstadoVigencia } from "./parts";
import { DIGESTO_SECTIONS, hrefPolitica } from "./routes";
import "./compendio.css";

/** Búsqueda con la que arranca la pantalla: así el demo muestra resultados y es determinista. */
const BUSQUEDA_INICIAL = "reglamento";

/** Fragmento con las coincidencias en negrita. */
const Extracto = ({ política, q }: { política: Política; q: string }) => (
  <p className="dg-snippet">
    {resaltar(extracto(política.texto, q), q).map((s, i) =>
      s.coincide ? <strong key={i}>{s.texto}</strong> : <span key={i}>{s.texto}</span>
    )}
  </p>
);

/** Línea de metadatos de un resultado: cita en monoespaciada, estado y `órgano · fecha`. */
const Cabecera = ({ política }: { política: Política }) => (
  <KapiCluster gap={8} className="dg-result__head">
    <code className="dg-cita">{citaCorta(política)}</code>
    <EstadoVigencia vigencia={política.vigencia} />
    <span className="dg-meta">
      {política.organo} · {formatIsoDay(política.publicada)}
    </span>
  </KapiCluster>
);

const TituloEnlace = ({ política, ctx }: { política: Política; ctx: ScreenCtx }) => (
  <a
    className="dg-result__link"
    href={hrefPolitica(política.id)}
    onClick={enlaceInterno(() => ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.política, política.id))}
  >
    {política.titulo}
  </a>
);

const PdfEnlace = ({ política }: { política: Política }) => (
  <button type="button" className="dg-link" onClick={() => avisoDemo(`el PDF de ${citaCorta(política)}`)}>
    PDF
  </button>
);

type ResultadoProps = { política: Política; q: string; ctx: ScreenCtx };

const Resultado = ({ política, q, ctx }: ResultadoProps) => (
  <article className="dg-result">
    <Cabecera política={política} />
    <h3 className="dg-result__title">
      <TituloEnlace política={política} ctx={ctx} />
    </h3>
    <Extracto política={política} q={q} />
    <KapiCluster gap={12} wrap={false}>
      <PdfEnlace política={política} />
      <CopiarButton
        variant="ghost"
        size="sm"
        texto={citaCorta(política)}
        etiqueta="Copiar cita"
        hecho="Cita copiada"
      />
    </KapiCluster>
  </article>
);

/** El primer resultado, destacado: la mejor coincidencia con lo buscado. */
const MejorCoincidencia = ({ política, q, ctx }: ResultadoProps) => (
  <article className="dg-result dg-best" aria-label="Mejor coincidencia">
    <KapiBadge variant="primary" size="sm">
      Mejor coincidencia
    </KapiBadge>
    <Cabecera política={política} />
    <h3 className="dg-result__title dg-best__title">
      <TituloEnlace política={política} ctx={ctx} />
    </h3>
    <Extracto política={política} q={q} />
    {política.firmaValida && (
      <KapiBadge variant="success" size="sm" className="dg-firma-badge">
        <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
        Firma digital válida
      </KapiBadge>
    )}
    <KapiCluster gap={12} wrap={false}>
      <KapiButton
        variant="primary"
        size="sm"
        onClick={() => ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.política, política.id)}
      >
        Ver política
      </KapiButton>
      <KapiButton size="sm" onClick={() => avisoDemo(`el PDF de ${citaCorta(política)}`)}>
        PDF
      </KapiButton>
      <CopiarButton size="sm" texto={citaCorta(política)} etiqueta="Copiar cita" hecho="Cita copiada" />
    </KapiCluster>
  </article>
);

type OpcionProps = { activa: boolean; label: string; cantidad?: number; onClick: () => void };

/** Opción de un grupo de la columna de filtros: texto, sin caja. */
const Opcion = ({ activa, label, cantidad, onClick }: OpcionProps) => (
  <li>
    <button
      type="button"
      className={`dg-opt${activa ? " is-on" : ""}`}
      aria-pressed={activa}
      onClick={onClick}
    >
      <span>{label}</span>
      {cantidad !== undefined && <span className="dg-opt__n">{cantidad}</span>}
    </button>
  </li>
);

const GrupoFiltro = ({ titulo, children }: { titulo: string; children: ReactNode }) => {
  const id = useId();
  return (
    <div className="dg-filter" role="group" aria-labelledby={id}>
      <h2 className="dg-filter__title" id={id}>
        {titulo}
      </h2>
      <ul className="dg-filter__list">{children}</ul>
    </div>
  );
};

type RadiosProps<V extends string | number | null> = {
  titulo: string;
  name: string;
  valor: V;
  opciones: ReadonlyArray<{ valor: V; label: string }>;
  onChange: (v: V) => void;
};

/** Grupo de selección única del panel «Más filtros». */
const GrupoRadios = <V extends string | number | null>({
  titulo,
  name,
  valor,
  opciones,
  onChange
}: RadiosProps<V>) => (
  <fieldset className="dg-drawer__group">
    <legend className="dg-filter__title">{titulo}</legend>
    {opciones.map((o) => (
      <KapiRadio
        key={String(o.valor)}
        name={name}
        label={o.label}
        checked={o.valor === valor}
        onChange={() => onChange(o.valor)}
      />
    ))}
  </fieldset>
);

/** Pantalla «Compendio · buscador». */
export const BuscadorView = ({ ctx, param = "" }: { ctx: ScreenCtx; param?: string }) => {
  // Desde la portada llega una búsqueda en la ruta; sin ella, la de ejemplo.
  const inicial = busquedaDeParam(param) ?? { q: BUSQUEDA_INICIAL, tipo: "todo" as const };
  const [filtros, setFiltros] = useState<Filtros>({ ...FILTROS_VACIOS, ...inicial });
  const [texto, setTexto] = useState(inicial.q);
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState<Borrador>(BORRADOR_VACIO);

  const resultados = useMemo(() => buscar(POLITICAS, filtros), [filtros]);
  const facetas = useMemo(() => contarFacetas(POLITICAS, filtros), [filtros]);
  const anios = useMemo(() => aniosDisponibles(POLITICAS), []);
  const pag = paginar(resultados, pagina, POR_PAGINA);
  // Los cambios del panel se aplican todos juntos al cerrar; mientras tanto el botón dice cuántos habría.
  const conBorrador = useMemo(
    () => filtrar(POLITICAS, aplicarBorrador(filtros, borrador)).length,
    [filtros, borrador]
  );

  const cambiar = (parcial: Partial<Filtros>) => {
    setFiltros((f) => ({ ...f, ...parcial }));
    setPagina(1);
  };

  const buscarTexto = (e: FormEvent) => {
    e.preventDefault();
    cambiar({ q: texto.trim() });
  };

  const abrirPanel = () => {
    setBorrador(borradorDe(filtros));
    setAbierto(true);
  };

  const cerrarPanel = () => {
    cambiar(borrador);
    setAbierto(false);
  };

  const hayTexto = filtros.q.trim() !== "";
  const [mejor, ...resto] = pag.items;
  // «Mejor coincidencia» sólo tiene sentido si hay algo con qué comparar, y en la primera página.
  const destacada = hayTexto && pag.pagina === 1 ? mejor : undefined;
  const lista = destacada ? resto : pag.items;

  return (
    <KapiStack gap={18}>
      <h1 className="kapi-sr-only">Buscador de políticas</h1>

      <form className="dg-search" role="search" onSubmit={buscarTexto}>
        <div className="dg-search__field">
          <KapiInput
            size="lg"
            startIcon={<Search size={18} strokeWidth={2} />}
            placeholder="Buscar por tema, número o texto"
            aria-label="Buscar políticas"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <KapiButton type="submit" variant="primary" size="lg">
          Buscar
        </KapiButton>
      </form>

      <KapiTabs
        className="dg-tabs"
        aria-label="Tipo de política"
        value={filtros.tipo}
        onChange={(tipo) => cambiar({ tipo })}
        tabs={[
          { id: "todo", label: "Todo", count: facetas.tipo.todo },
          ...TIPOS.map((t) => ({ id: t, label: t, count: facetas.tipo[t] }))
        ]}
      />

      <div className="dg-cols">
        <aside className="dg-filters" aria-label="Filtros">
          <KapiStack gap={18} className="dg-filters__groups">
            <GrupoFiltro titulo="Fecha">
              {DESDE_OPCIONES.map((o) => (
                <Opcion
                  key={o.label}
                  label={o.label}
                  activa={filtros.desde === o.valor}
                  onClick={() => cambiar({ desde: o.valor })}
                />
              ))}
            </GrupoFiltro>
            <GrupoFiltro titulo="Vigencia">
              {VIGENCIA_LATERAL.map((o) => (
                <Opcion
                  key={o.valor}
                  label={o.label}
                  cantidad={facetas.vigencia[o.valor]}
                  activa={filtros.vigencia === o.valor}
                  onClick={() => cambiar({ vigencia: o.valor })}
                />
              ))}
            </GrupoFiltro>
            <GrupoFiltro titulo="Emitida por">
              <Opcion
                label="Cualquiera"
                cantidad={facetas.organo.cualquiera}
                activa={filtros.organo === "cualquiera"}
                onClick={() => cambiar({ organo: "cualquiera" })}
              />
              {ORGANOS.map((o) => (
                <Opcion
                  key={o}
                  label={o}
                  cantidad={facetas.organo[o]}
                  activa={filtros.organo === o}
                  onClick={() => cambiar({ organo: o })}
                />
              ))}
            </GrupoFiltro>
          </KapiStack>
          <KapiButton size="sm" icon={<Filter size={14} strokeWidth={2} />} onClick={abrirPanel}>
            Más filtros
          </KapiButton>
        </aside>

        {/* El nombre de la región sale de un encabezado, no de un `aria-label`, y eso arregla un
            defecto que sólo existía en celular: los tres `h2` de los filtros (Fecha, Vigencia,
            Emitida por) se ocultan cuando el panel se colapsa, así que el árbol quedaba H1 → H3 y
            `heading-order` de axe lo marcaba. Con este `h2` la jerarquía cierra a los dos anchos,
            la región sigue siendo un landmark (nombrado por el encabezado) y además se puede
            alcanzar navegando por encabezados. No cuesta un píxel: `.kapi-sr-only` recorta a 1px. */}
        <section className="dg-results" aria-labelledby="dg-results-title">
          <h2 className="kapi-sr-only" id="dg-results-title">
            Resultados
          </h2>
          <p className="dg-count" aria-live="polite" aria-atomic="true">
            {contadorPoliticas(resultados.length)}
          </p>

          {resultados.length === 0 ? (
            <KapiEmpty
              icon={<SearchX size={22} strokeWidth={1.8} />}
              title={
                hayTexto ? `No se encontraron políticas para «${filtros.q}»` : "No se encontraron políticas"
              }
              description={
                <ul className="dg-sugerencias">
                  {SUGERENCIAS_SIN_RESULTADOS.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              }
            />
          ) : (
            <>
              {destacada && <MejorCoincidencia política={destacada} q={filtros.q} ctx={ctx} />}
              {lista.map((n) => (
                <Resultado key={n.id} política={n} q={filtros.q} ctx={ctx} />
              ))}
              <KapiPagination
                className="dg-pagination"
                aria-label="Paginación de resultados"
                page={pag.pagina}
                pageSize={POR_PAGINA}
                total={pag.total}
                onPageChange={setPagina}
              />
            </>
          )}
        </section>
      </div>

      <KapiOffcanvas
        open={abierto}
        onClose={cerrarPanel}
        title="Más filtros"
        width={360}
        footer={
          <KapiCluster justify="between" align="stretch" gap={8} wrap={false} className="dg-drawer__footer">
            <KapiButton variant="ghost" onClick={() => setBorrador(BORRADOR_VACIO)}>
              Limpiar
            </KapiButton>
            <KapiButton variant="primary" onClick={cerrarPanel}>
              {verResultados(conBorrador)}
            </KapiButton>
          </KapiCluster>
        }
      >
        <KapiStack gap={24}>
          <GrupoRadios
            titulo="Tipo"
            name="dg-tipo"
            valor={borrador.tipo}
            opciones={[{ valor: "todo", label: "Todos" }, ...TIPOS.map((t) => ({ valor: t, label: t }))]}
            onChange={(tipo) => setBorrador((b) => ({ ...b, tipo }))}
          />
          <GrupoRadios
            titulo="Vigencia"
            name="dg-vigencia"
            valor={borrador.vigencia}
            opciones={[
              { valor: "todas", label: "Todas" },
              ...VIGENCIAS.map((v) => ({ valor: v, label: VIGENCIA_DEF[v].label }))
            ]}
            onChange={(vigencia) => setBorrador((b) => ({ ...b, vigencia }))}
          />
          <GrupoRadios
            titulo="Emitida por"
            name="dg-organo"
            valor={borrador.organo}
            opciones={[
              { valor: "cualquiera", label: "Cualquiera" },
              ...ORGANOS.map((o) => ({ valor: o, label: o }))
            ]}
            onChange={(organo) => setBorrador((b) => ({ ...b, organo }))}
          />
          <GrupoRadios
            titulo="Año"
            name="dg-anio"
            valor={borrador.anio}
            opciones={[
              { valor: null, label: "Cualquiera" },
              ...anios.map((a) => ({ valor: a, label: String(a) }))
            ]}
            onChange={(anio) => setBorrador((b) => ({ ...b, anio }))}
          />
        </KapiStack>
      </KapiOffcanvas>
    </KapiStack>
  );
};
