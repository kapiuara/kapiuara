import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Mail,
  Maximize2,
  Minimize2,
  Quote,
  ShieldCheck,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import {
  KapiAlert,
  KapiButton,
  KapiCluster,
  KapiDescriptionList,
  KapiDivider,
  KapiGrid,
  KapiIconButton,
  KapiInput,
  KapiModal,
  KapiStack,
  KapiTimeline,
  KapiTooltip,
  buttonClasses,
  kapiToast,
  useWheelZoom
} from "@kapiuara/ui";
import { formatIsoDay } from "../../isoDate";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import {
  RELACIONES_MAX,
  ZOOM,
  acercar,
  alejar,
  citaCompleta,
  citaCorta,
  enlaceCorreo,
  enlacePermanente,
  historialDe,
  moverPagina,
  paginasDePolitica,
  puedeAcercar,
  puedeAlejar,
  relacionesDe
} from "./compendioLogic";
import { POLITICAS, type DocBloque, type Política } from "./mock";
import { avisoDemo, enlaceInterno } from "./acciones";
import { CopiarButton, EstadoVigencia } from "./parts";
import { DIGESTO_SECTIONS, hrefPolitica } from "./routes";
import "./compendio.css";

/**
 * La hoja del documento es SIMULADA, a propósito: se maqueta con HTML en vez de montar un PDF.
 *
 * `KapiFileViewer` existe y monta un PDF real en un `<object>`, pero el Chromium headless de la regresión
 * visual no renderiza PDFs: la baseline fotografiaría el aviso de «no se puede mostrar este archivo» y no
 * el visor. Por eso el demo dibuja una hoja con el texto de la política.
 *
 * UNA APP REAL NO DEBE COPIAR ESTA HOJA: usa `<KapiFileViewer src={urlDelPdf} fileName="…" />` con la URL
 * del PDF firmado, y el navegador (o su visor) hace el zoom y la paginación. Esta hoja existe sólo para que
 * el resto de la pantalla —barra de herramientas, panel, citas— se pueda ver y fotografiar.
 */
const Hoja = ({ bloques, zoom }: { bloques: DocBloque[]; zoom: number }) => (
  // Todo el tamaño de la hoja sale de `em`, y el `font-size` de la hoja depende del zoom: por eso acercar
  // agranda la hoja entera (ancho, alto, márgenes y letra) y no sólo el texto.
  <div className="dg-hoja" style={{ "--dg-zoom": zoom / 100 } as CSSProperties}>
    {bloques.map((b, i) => (
      <p key={i} className={`dg-hoja__${b.clase}`}>
        {b.texto}
      </p>
    ))}
  </div>
);

type CitarProps = { política: Política; open: boolean; onClose: () => void };

/** Modal «Citar y compartir»: cita corta, completa y enlace permanente, cada una con su botón de copiar. */
const CitarModal = ({ política, open, onClose }: CitarProps) => {
  const filas = [
    { etiqueta: "Cita corta", valor: citaCorta(política) },
    { etiqueta: "Cita completa", valor: citaCompleta(política) },
    { etiqueta: "Enlace permanente", valor: enlacePermanente(política) }
  ];
  return (
    <KapiModal
      open={open}
      onClose={onClose}
      title="Citar y compartir"
      size="md"
      footer={
        <>
          <a className={buttonClasses({})} href={enlaceCorreo(política)}>
            <Mail size={14} strokeWidth={2} aria-hidden="true" />
            Compartir por correo
          </a>
          <KapiButton variant="primary" onClick={onClose}>
            Cerrar
          </KapiButton>
        </>
      }
    >
      <KapiStack gap={16}>
        {filas.map((f) => (
          <KapiCluster key={f.etiqueta} align="end" gap={8} wrap={false}>
            <KapiInput label={f.etiqueta} readOnly value={f.valor} fieldClassName="dg-citar__field" />
            <CopiarButton
              texto={f.valor}
              etiqueta="Copiar"
              hecho="Copiado"
              contexto={f.etiqueta.toLowerCase()}
            />
          </KapiCluster>
        ))}
      </KapiStack>
    </KapiModal>
  );
};

/** Panel derecho: la cita, el título, las acciones, los metadatos, la firma, las relaciones y el historial. */
const Panel = ({ política, ctx }: { política: Política; ctx: ScreenCtx }) => {
  const [citando, setCitando] = useState(false);
  const relaciones = useMemo(() => relacionesDe(política, POLITICAS), [política]);
  const historial = useMemo(() => historialDe(política, POLITICAS), [política]);
  const visibles = relaciones.slice(0, RELACIONES_MAX);

  return (
    <aside className="dg-panel" aria-label="Datos de la política">
      <header className="dg-panel__head">
        <code className="dg-cita">{citaCorta(política)}</code>
        <h1 className="dg-panel__title">{política.titulo}</h1>
        <EstadoVigencia vigencia={política.vigencia} />
      </header>

      <KapiAlert variant="info">
        Se enmascararon 2 datos personales en el texto mostrado. El documento original no se modifica.
      </KapiAlert>

      <KapiGrid cols={2} gap={8}>
        <KapiButton
          variant="primary"
          className="dg-panel__wide"
          icon={<Download size={15} strokeWidth={2} />}
          onClick={() => avisoDemo(`el PDF de ${citaCorta(política)}`)}
        >
          Descargar PDF
        </KapiButton>
        <KapiButton icon={<Quote size={15} strokeWidth={2} />} onClick={() => setCitando(true)}>
          Citar
        </KapiButton>
        <KapiButton
          icon={<FileText size={15} strokeWidth={2} />}
          onClick={() => avisoDemo("el texto completo")}
        >
          Ver texto
        </KapiButton>
      </KapiGrid>

      <KapiDescriptionList
        inline
        items={[
          { label: "Tipo", value: política.tipo },
          { label: "Emitida por", value: política.organo },
          { label: "Unidad", value: política.unidad },
          { label: "Fecha", value: formatIsoDay(política.suscripta) },
          { label: "Publicada", value: formatIsoDay(política.publicada) },
          { label: "Temas", value: política.temas.join(", ") }
        ]}
      />

      <section className="dg-section" aria-labelledby="dg-firma">
        <h2 className="dg-section__title" id="dg-firma">
          Firma
        </h2>
        {política.firmaValida ? (
          <>
            <p className="dg-firma">
              <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
              Firma digital válida · cubre el documento completo
            </p>
            {política.firmante && <p className="dg-firmante">{política.firmante}</p>}
            <button
              type="button"
              className="dg-link"
              onClick={() => avisoDemo("la verificación de la firma")}
            >
              Ver verificación
            </button>
          </>
        ) : (
          <p className="dg-firmante">Sin firma digital verificable.</p>
        )}
      </section>

      <section className="dg-section" aria-labelledby="dg-rel">
        <h2 className="dg-section__title" id="dg-rel">
          Relaciones
        </h2>
        {visibles.length === 0 ? (
          <p className="dg-firmante">No se registran relaciones confirmadas.</p>
        ) : (
          <>
            <ul className="dg-rel">
              {visibles.map((r) => (
                <li key={`${r.etiqueta}-${r.política.id}`}>
                  <span className="dg-rel__label">{r.etiqueta}</span>
                  <a
                    className="dg-cita dg-cita--link"
                    href={hrefPolitica(r.política.id)}
                    onClick={enlaceInterno(() =>
                      ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.política, r.política.id)
                    )}
                  >
                    {citaCorta(r.política)}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="dg-link"
              onClick={() => avisoDemo("el listado completo de relaciones")}
            >
              Ver todas las relaciones
            </button>
          </>
        )}
      </section>

      <section className="dg-section" aria-labelledby="dg-hist">
        <h2 className="dg-section__title" id="dg-hist">
          Historial
        </h2>
        <KapiTimeline
          items={historial.map((h) => ({
            text: h.texto,
            tone: h.tono,
            ...(h.fecha ? { date: formatIsoDay(h.fecha) } : {})
          }))}
        />
        <button type="button" className="dg-link" onClick={() => avisoDemo("el historial de versiones")}>
          Ver versiones y texto a fecha
        </button>
      </section>

      <CitarModal política={política} open={citando} onClose={() => setCitando(false)} />
    </aside>
  );
};

/** Pantalla «Compendio · política»: el visor con su barra de herramientas y el panel de datos. */
export const PoliticaView = ({ política, ctx }: { política: Política; ctx: ScreenCtx }) => {
  const paginas = useMemo(() => paginasDePolitica(política), [política]);
  const [pagina, setPagina] = useState(1);
  const [zoom, setZoom] = useState<number>(ZOOM.inicial);
  const [completa, setCompleta] = useState(false);
  const visor = useRef<HTMLElement>(null);
  // Ctrl + rueda (y el pellizco del trackpad) hacen lo mismo que los botones: mismos límites y mismo paso.
  const hoja = useWheelZoom<HTMLDivElement>({
    value: zoom,
    onChange: setZoom,
    min: ZOOM.min,
    max: ZOOM.max,
    step: ZOOM.paso
  });

  // El navegador puede salir de pantalla completa por su cuenta (Esc): el botón se entera por el evento.
  useEffect(() => {
    const alCambiar = () => setCompleta(document.fullscreenElement === visor.current);
    document.addEventListener("fullscreenchange", alCambiar);
    return () => document.removeEventListener("fullscreenchange", alCambiar);
  }, []);

  const alternarPantallaCompleta = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (visor.current?.requestFullscreen) {
      void visor.current.requestFullscreen().catch(() => undefined);
    } else {
      kapiToast.info("Este navegador no permite la pantalla completa.");
    }
  };

  const bloques = paginas[pagina - 1] ?? [];

  return (
    <div className="dg-política">
      <section className="dg-visor" ref={visor} aria-label="Visor del documento">
        {/* En los extremos los botones quedan `aria-disabled`, no `disabled`: siguen enfocables e
            ignoran la activación, así el foco no se cae al body al llegar a la primera página o al
            tope del zoom. Es la misma decisión que toma `KapiPaginationFooter` del design system. */}
        <div className="dg-toolbar" role="toolbar" aria-label="Herramientas del visor">
          <KapiIconButton
            aria-label="Página anterior"
            icon={<ChevronLeft size={16} strokeWidth={2} />}
            aria-disabled={pagina > 1 ? undefined : true}
            onClick={() => {
              if (pagina > 1) setPagina((p) => moverPagina(p, -1, paginas.length));
            }}
          />
          <span className="dg-toolbar__text" aria-live="polite">
            Página {pagina} de {paginas.length}
          </span>
          <KapiIconButton
            aria-label="Página siguiente"
            icon={<ChevronRight size={16} strokeWidth={2} />}
            aria-disabled={pagina < paginas.length ? undefined : true}
            onClick={() => {
              if (pagina < paginas.length) setPagina((p) => moverPagina(p, 1, paginas.length));
            }}
          />
          <KapiDivider orientation="vertical" />
          <KapiIconButton
            aria-label="Alejar"
            icon={<ZoomOut size={16} strokeWidth={2} />}
            aria-disabled={puedeAlejar(zoom) ? undefined : true}
            onClick={() => {
              if (puedeAlejar(zoom)) setZoom(alejar);
            }}
          />
          {/* La pista del gesto va en el tooltip del design system, no en un `title` nativo: el
              nativo tarda en aparecer, no se puede estilar y queda fuera del tema. */}
          <KapiTooltip label="Ctrl + rueda para acercar o alejar" prefer="bottom">
            <span className="dg-toolbar__text" aria-live="polite">
              {zoom}%
            </span>
          </KapiTooltip>
          <KapiIconButton
            aria-label="Acercar"
            icon={<ZoomIn size={16} strokeWidth={2} />}
            aria-disabled={puedeAcercar(zoom) ? undefined : true}
            onClick={() => {
              if (puedeAcercar(zoom)) setZoom(acercar);
            }}
          />
          <KapiDivider orientation="vertical" />
          <KapiIconButton
            aria-label={completa ? "Salir de pantalla completa" : "Pantalla completa"}
            icon={
              completa ? <Minimize2 size={16} strokeWidth={2} /> : <Maximize2 size={16} strokeWidth={2} />
            }
            onClick={alternarPantallaCompleta}
          />
        </div>
        <div className="dg-visor__stage" ref={hoja}>
          <Hoja bloques={bloques} zoom={zoom} />
        </div>
      </section>
      <Panel política={política} ctx={ctx} />
    </div>
  );
};
