import { useState, type ReactNode } from "react";
import { SearchX, ChevronLeft, Copy, FileDown, FolderPlus, Forward, Ban, MoreHorizontal } from "lucide-react";
import {
  CapyAlert,
  CapyEmpty,
  CapyBadge,
  CapyButton,
  CapyDescriptionList,
  CapyField,
  CapyInput,
  CapyMenuButton,
  CapyModal,
  CapyProgress,
  CapySelect,
  CapyTabPanel,
  CapyTabs,
  CapyTag,
  CapyTextarea,
  capyAlert,
  capyConfirm,
  capyLoading,
  capyToast,
  downloadBlob,
  type CapyTabItem
} from "@capy/ui";
import {
  AREAS,
  ROL_LABEL,
  TIPOS,
  diasEnEstado,
  estadoDef,
  fmtDateTime,
  fmtRel,
  isDemorado,
  isFinal,
  recorridoHasta,
  transicionesDe,
  type Area,
  type Transicion,
  type Tramite
} from "../../mock/tramites";
import { SCREEN_GROUP, type ScreenCtx } from "../shared";
import { DemoradoTag, EstadoBadge } from "./parts";
import { TRAMITES_SECTIONS, plazoTexto } from "./routes";
import { addToCarpeta, changeEstado, derivar, mockDelay, mockRequest, useTramitesStore } from "./store";
import { ActividadTab, ContenidoTab, DocumentosTab, FirmasTab } from "./TramiteTabs";

type Tab = "contenido" | "documentos" | "actividad" | "firmas";
const TABS_ID = "trm-detail";

const TabLabel = ({ children, n }: { children: ReactNode; n: number }) => (
  <span className="trm-tablabel">
    {children}
    <CapyBadge size="sm" variant="neutral">
      {n}
    </CapyBadge>
  </span>
);

/** Pasos del circuito: lo recorrido, el estado actual y lo que falta del camino feliz. */
const Pasos = ({ t }: { t: Tramite }) => {
  const hecho = recorridoHasta(t.tipo, t.estado);
  const camino = TIPOS[t.tipo].camino;
  const resto = camino.filter((s) => !hecho.includes(s) && !isFinal(t));
  return (
    <ol className="trm-steps">
      {[...hecho, ...resto].map((s, i) => {
        const e = estadoDef(t.tipo, s);
        const estado = i < hecho.length - 1 ? "done" : i === hecho.length - 1 ? "current" : "next";
        return (
          <li
            key={s}
            className={`trm-step trm-step--${estado}`}
            {...(estado === "current" ? { "aria-current": "step" as const } : {})}
          >
            <span className={`trm-step__dot trm-step__dot--${e.tone}`} aria-hidden />
            <span className="trm-step__body">
              <span className="capy-strong">{e.label}</span>
              <span className="capy-muted">
                {e.area}
                {e.plazoDias !== undefined ? ` · plazo ${e.plazoDias} días` : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
};

/** Pantalla Trámites · detalle: contenido, documentos, actividad y firmas, con acciones del circuito. */
export const TramiteDetailView = ({ t, ctx }: { t: Tramite; ctx: ScreenCtx }) => {
  const [tab, setTab] = useState<Tab>("contenido");
  const [motivoDe, setMotivoDe] = useState<Transicion | null>(null);
  const [derivarOpen, setDerivarOpen] = useState(false);
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  const def = estadoDef(t.tipo, t.estado);
  const transiciones = transicionesDe(t);
  const demorado = isDemorado(t);

  const ejecutar = async (tr: Transicion, motivo?: string) => {
    const destino = estadoDef(t.tipo, tr.to);
    const ok = await capyConfirm({
      title: `¿${tr.label}?`,
      message: `${t.numero} pasa de «${def.label}» a «${destino.label}».${motivo ? ` Motivo: ${motivo}` : ""}`,
      variant: tr.variant === "danger" ? "danger" : tr.variant === "warning" ? "warning" : "question",
      confirmLabel: tr.label,
      onConfirm: () => mockRequest()
    });
    if (!ok) return false;
    changeEstado(t.id, tr.to, motivo);
    capyToast.success(`${t.numero}: ${destino.label}`);
    return true;
  };

  const tabs: CapyTabItem<Tab>[] = [
    { id: "contenido", label: "Contenido" },
    { id: "documentos", label: <TabLabel n={t.adjuntos.length}>Documentos</TabLabel> },
    { id: "actividad", label: <TabLabel n={t.eventos.length + t.comentarios.length}>Actividad</TabLabel> },
    { id: "firmas", label: <TabLabel n={t.firmas.length}>Firmas</TabLabel> }
  ];

  const resumen = () =>
    [
      `${t.numero} · ${t.asunto}`,
      `Tipo: ${TIPOS[t.tipo].nombre}`,
      `Estado: ${def.label}${demorado ? " (demorado)" : ""}`,
      `Área: ${t.area}`,
      `Solicitante: ${t.solicitante}`,
      `Creado: ${fmtDateTime(t.creado)}`
    ].join("\n");

  const plazo = def.plazoDias;
  const dias = diasEnEstado(t);

  return (
    <div className="scr trm">
      <div className="scr__head">
        <div className="trm-detail__title">
          <div className="scr__crumb capy-breadcrumb">
            <button type="button" className="capy-link" onClick={() => go(TRAMITES_SECTIONS.listado)}>
              <ChevronLeft size={14} strokeWidth={2.2} aria-hidden /> Trámites
            </button>
            · <b>{t.numero}</b>
          </div>
          <h1 className="capy-title">{t.asunto}</h1>
          <div className="trm-tags">
            <span className="trm-num">{t.numero}</span>
            <EstadoBadge t={t} />
            <DemoradoTag t={t} />
            <CapyTag size="sm">{TIPOS[t.tipo].categoria}</CapyTag>
          </div>
        </div>
      </div>

      <div className="trm-detail">
        <div className="trm-detail__main">
          <div className="trm-scroll-x">
            <CapyTabs<Tab>
              tabs={tabs}
              value={tab}
              onChange={setTab}
              idBase={TABS_ID}
              aria-label="Secciones del trámite"
            />
          </div>
          <CapyTabPanel idBase={TABS_ID} tabId="contenido" active={tab === "contenido"}>
            <ContenidoTab t={t} />
          </CapyTabPanel>
          <CapyTabPanel idBase={TABS_ID} tabId="documentos" active={tab === "documentos"}>
            <DocumentosTab t={t} />
          </CapyTabPanel>
          <CapyTabPanel idBase={TABS_ID} tabId="actividad" active={tab === "actividad"}>
            <ActividadTab t={t} />
          </CapyTabPanel>
          <CapyTabPanel idBase={TABS_ID} tabId="firmas" active={tab === "firmas"}>
            <FirmasTab t={t} />
          </CapyTabPanel>
        </div>

        <aside className="trm-detail__aside" aria-label="Acciones y datos clave">
          <section className="capy-card trm-section">
            <div className="trm-section__head">
              <h2 className="trm-h2">Acciones</h2>
              <CapyMenuButton
                label="Más"
                variant="ghost"
                icon={<MoreHorizontal size={16} />}
                aria-label="Más acciones"
                items={[
                  {
                    label: "Copiar número",
                    icon: <Copy size={15} />,
                    onClick: () => {
                      void navigator.clipboard?.writeText(t.numero).catch(() => undefined);
                      capyToast.info(`${t.numero} copiado`);
                    }
                  },
                  {
                    label: "Descargar resumen",
                    icon: <FileDown size={15} />,
                    onClick: () =>
                      downloadBlob(new Blob([resumen()], { type: "text/plain" }), `${t.numero}.txt`)
                  },
                  {
                    label: "Agregar a «Urgentes»",
                    icon: <FolderPlus size={15} />,
                    onClick: () => {
                      addToCarpeta("Urgentes", [t.id]);
                      capyToast.success("Agregado a «Urgentes»");
                    }
                  },
                  { sep: true },
                  {
                    label: "Anular trámite",
                    icon: <Ban size={15} />,
                    danger: true,
                    onClick: () =>
                      void capyAlert({
                        title: "Solo Decanato puede anular",
                        message: "Pide la anulación con un comentario en la pestaña Actividad.",
                        variant: "info"
                      })
                  }
                ]}
              />
            </div>
            {transiciones.length ? (
              <div className="trm-actions">
                {transiciones.map((tr) => (
                  <CapyButton
                    key={tr.to}
                    variant={tr.variant}
                    onClick={() => (tr.motivo ? setMotivoDe(tr) : void ejecutar(tr))}
                  >
                    {tr.label}
                  </CapyButton>
                ))}
              </div>
            ) : (
              <CapyAlert variant="success" title="Trámite finalizado">
                Quedó «{def.label}». Ya no admite cambios de estado.
              </CapyAlert>
            )}
            {!isFinal(t) && (
              <CapyButton
                variant="outline-primary"
                icon={<Forward size={15} />}
                onClick={() => setDerivarOpen(true)}
              >
                Derivar a área
              </CapyButton>
            )}
          </section>

          <section className="capy-card trm-section">
            <h2 className="trm-h2">Datos clave</h2>
            <CapyDescriptionList
              items={[
                { label: "Área actual", value: t.area },
                { label: "Plazo", value: plazoTexto(t) },
                { label: "Demorado", value: demorado ? "Sí" : "No" },
                {
                  label: "Mis roles",
                  value: t.misRoles.length ? t.misRoles.map((r) => ROL_LABEL[r]).join(", ") : "Solo lectura"
                },
                { label: "Actualizado", value: fmtRel(t.actualizado) }
              ]}
            />
            {plazo !== undefined && !def.final && (
              <CapyProgress
                value={Math.min(100, Math.round((dias / plazo) * 100))}
                tone={demorado ? "danger" : dias >= plazo - 1 ? "warning" : "primary"}
                size="sm"
                label="Plazo del estado"
                showValue
              />
            )}
          </section>

          <section className="capy-card trm-section">
            <h2 className="trm-h2">Pasos del circuito</h2>
            <Pasos t={t} />
          </section>
        </aside>
      </div>

      <MotivoModal
        t={t}
        tr={motivoDe}
        onClose={() => setMotivoDe(null)}
        onSubmit={async (tr, motivo) => {
          if (await ejecutar(tr, motivo)) setMotivoDe(null);
        }}
      />
      <DerivarModal t={t} open={derivarOpen} onClose={() => setDerivarOpen(false)} />
    </div>
  );
};

/** Rechazos y devoluciones: piden motivo antes del confirm. */
const MotivoModal = ({
  t,
  tr,
  onClose,
  onSubmit
}: {
  t: Tramite;
  tr: Transicion | null;
  onClose: () => void;
  onSubmit: (tr: Transicion, motivo: string) => void;
}) => {
  const [motivo, setMotivo] = useState("");
  const [tried, setTried] = useState(false);
  const close = () => {
    setMotivo("");
    setTried(false);
    onClose();
  };
  const submit = () => {
    setTried(true);
    if (!tr || !motivo.trim()) return;
    onSubmit(tr, motivo.trim());
    setMotivo("");
    setTried(false);
  };
  return (
    <CapyModal
      open={tr !== null}
      onClose={close}
      title={tr?.label ?? ""}
      subtitle={t.numero}
      footer={
        <>
          <CapyButton onClick={close}>Cancelar</CapyButton>
          <CapyButton variant={tr?.variant ?? "primary"} onClick={submit}>
            Continuar
          </CapyButton>
        </>
      }
    >
      <CapyTextarea
        label="Motivo"
        required
        autosize
        placeholder="Explica por qué, así el solicitante sabe qué corregir"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        {...(tried && !motivo.trim() ? { status: "err" as const, help: "El motivo es obligatorio" } : {})}
      />
    </CapyModal>
  );
};

const DerivarModal = ({ t, open, onClose }: { t: Tramite; open: boolean; onClose: () => void }) => {
  const [destino, setDestino] = useState<Area | null>(null);
  const [motivo, setMotivo] = useState("");
  const [tried, setTried] = useState(false);
  const close = () => {
    setDestino(null);
    setMotivo("");
    setTried(false);
    onClose();
  };
  const submit = async () => {
    setTried(true);
    if (!destino) return;
    await capyLoading.run(mockDelay(800), "Derivando…");
    derivar(t.id, destino, motivo.trim());
    capyToast.success(`Derivado a ${destino}`);
    close();
  };
  return (
    <CapyModal
      open={open}
      onClose={close}
      title="Derivar a área"
      subtitle={`${t.numero} · ${t.asunto}`}
      footer={
        <>
          <CapyButton onClick={close}>Cancelar</CapyButton>
          <CapyButton variant="primary" icon={<Forward size={15} />} onClick={() => void submit()}>
            Derivar
          </CapyButton>
        </>
      }
    >
      <div className="trm-form trm-form--single">
        <CapyInput label="Desde" value={t.area} readOnly />
        <CapyField
          label="Área destino"
          required
          {...(tried && !destino
            ? { status: "err" as const, help: "Elige el área que recibe el trámite" }
            : {})}
        >
          <CapySelect
            options={AREAS.filter((a) => a !== t.area).map((a) => ({ value: a, label: a }))}
            value={destino}
            onChange={(v) => setDestino((v as Area | null) ?? null)}
          />
        </CapyField>
        <CapyTextarea
          label="Motivo del pase"
          autosize
          placeholder="Opcional: queda en la actividad"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
    </CapyModal>
  );
};

/** Detalle leído del store en vivo (los cambios de estado se ven al instante). */
export const TramiteDetailRoute = ({ id, ctx }: { id: string; ctx: ScreenCtx }) => {
  const { tramites } = useTramitesStore();
  const t = tramites.find((x) => x.id === id) ?? (id ? undefined : tramites[0]);
  if (!t)
    return (
      <div className="scr trm">
        <CapyEmpty
          icon={<SearchX size={28} strokeWidth={1.6} />}
          title="No encontramos ese trámite"
          description={`No hay ningún trámite con el identificador «${id}».`}
          action={
            <CapyButton onClick={() => ctx.go(SCREEN_GROUP, TRAMITES_SECTIONS.listado)}>
              Ir al listado
            </CapyButton>
          }
        />
      </div>
    );
  return <TramiteDetailView key={t.id} t={t} ctx={ctx} />;
};
