import { useState } from "react";
import { SearchX, ChevronLeft, Copy, FileDown, FolderPlus, Forward, Ban, MoreHorizontal } from "lucide-react";
import {
  KapiuaraAlert,
  KapiuaraEmpty,
  KapiuaraButton,
  KapiuaraDescriptionList,
  KapiuaraField,
  KapiuaraInput,
  KapiuaraMenuButton,
  KapiuaraModal,
  KapiuaraProgress,
  KapiuaraSelect,
  KapiuaraSteps,
  KapiuaraTabPanel,
  KapiuaraTabs,
  KapiuaraTag,
  KapiuaraTextarea,
  kapiuaraConfirm,
  kapiuaraLoading,
  kapiuaraToast,
  downloadBlob,
  formatRelativeTime,
  type KapiuaraStep,
  type KapiuaraTabItem
} from "@kapiuara/ui";
import {
  AREAS,
  ROL_LABEL,
  TIPOS,
  diasEnEstado,
  estadoDef,
  fmtDateTime,
  isDemorado,
  isFinal,
  recorridoHasta,
  transicionesDe,
  type Area,
  type Transicion,
  type Tramite
} from "../../mock/tramites";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import { DemoradoTag, EstadoBadge } from "./parts";
import { TRAMITES_SECTIONS, plazoTexto } from "./routes";
import { addToCarpeta, changeEstado, derivar, mockDelay, mockRequest, useTramitesStore } from "./store";
import { ActividadTab, ContenidoTab, DocumentosTab, FirmasTab } from "./TramiteTabs";

type Tab = "contenido" | "documentos" | "actividad" | "firmas";
const TABS_ID = "trm-detail";

/**
 * Pasos del circuito: lo recorrido, el estado actual y lo que falta del camino feliz. Un final de
 * rechazo se marca como error y un final de aprobación como completo.
 */
const Pasos = ({ t }: { t: Tramite }) => {
  const hecho = recorridoHasta(t.tipo, t.estado);
  const resto = isFinal(t) ? [] : TIPOS[t.tipo].camino.filter((s) => !hecho.includes(s));
  const actual = estadoDef(t.tipo, t.estado);
  const steps: KapiuaraStep[] = [...hecho, ...resto].map((s) => {
    const e = estadoDef(t.tipo, s);
    const status =
      s !== t.estado || !actual.final ? null : actual.outcome === "rejected" ? "error" : "complete";
    return {
      id: s,
      label: e.label,
      description: `${e.area}${e.plazoDias !== undefined ? ` · plazo ${e.plazoDias} días` : ""}`,
      ...(status ? { status } : {})
    };
  });
  return <KapiuaraSteps aria-label="Pasos del circuito" steps={steps} current={t.estado} size="sm" />;
};

/** Pantalla Trámites · detalle: contenido, documentos, actividad y firmas, con acciones del circuito. */
export const TramiteDetailView = ({ t, ctx }: { t: Tramite; ctx: ScreenCtx }) => {
  const { now } = useTramitesStore();
  const [tab, setTab] = useState<Tab>("contenido");
  const [motivoDe, setMotivoDe] = useState<Transicion | null>(null);
  const [derivarOpen, setDerivarOpen] = useState(false);
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  const def = estadoDef(t.tipo, t.estado);
  const transiciones = transicionesDe(t);
  const demorado = isDemorado(t);

  const ejecutar = async (tr: Transicion, motivo?: string) => {
    const destino = estadoDef(t.tipo, tr.to);
    const ok = await kapiuaraConfirm({
      title: `¿${tr.label}?`,
      message: `${t.numero} pasa de «${def.label}» a «${destino.label}».${motivo ? ` Motivo: ${motivo}` : ""}`,
      variant: tr.variant === "danger" ? "danger" : tr.variant === "warning" ? "warning" : "question",
      confirmLabel: tr.label,
      onConfirm: () => mockRequest()
    });
    if (!ok) return false;
    changeEstado(t.id, tr.to, motivo);
    kapiuaraToast.success(`${t.numero}: ${destino.label}`);
    return true;
  };

  const tabs: KapiuaraTabItem<Tab>[] = [
    { id: "contenido", label: "Contenido" },
    { id: "documentos", label: "Documentos", count: t.adjuntos.length },
    { id: "actividad", label: "Actividad", count: t.eventos.length + t.comentarios.length },
    { id: "firmas", label: "Firmas", count: t.firmas.length }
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
          <div className="scr__crumb kapiuara-breadcrumb">
            <button type="button" className="kapiuara-link" onClick={() => go(TRAMITES_SECTIONS.listado)}>
              <ChevronLeft size={14} strokeWidth={2.2} aria-hidden /> Trámites
            </button>
            · <b>{t.numero}</b>
          </div>
          <h1 className="kapiuara-title">{t.asunto}</h1>
          <div className="trm-tags">
            <span className="trm-num">{t.numero}</span>
            <EstadoBadge t={t} />
            <DemoradoTag t={t} />
            <KapiuaraTag size="sm">{TIPOS[t.tipo].categoria}</KapiuaraTag>
          </div>
        </div>
      </div>

      <div className="trm-detail">
        <div className="trm-detail__main">
          <div className="trm-scroll-x">
            <KapiuaraTabs<Tab>
              tabs={tabs}
              value={tab}
              onChange={setTab}
              idBase={TABS_ID}
              aria-label="Secciones del trámite"
            />
          </div>
          <KapiuaraTabPanel idBase={TABS_ID} tabId="contenido" active={tab === "contenido"}>
            <ContenidoTab t={t} />
          </KapiuaraTabPanel>
          <KapiuaraTabPanel idBase={TABS_ID} tabId="documentos" active={tab === "documentos"}>
            <DocumentosTab t={t} />
          </KapiuaraTabPanel>
          <KapiuaraTabPanel idBase={TABS_ID} tabId="actividad" active={tab === "actividad"}>
            <ActividadTab t={t} />
          </KapiuaraTabPanel>
          <KapiuaraTabPanel idBase={TABS_ID} tabId="firmas" active={tab === "firmas"}>
            <FirmasTab t={t} />
          </KapiuaraTabPanel>
        </div>

        <aside className="trm-detail__aside" aria-label="Acciones y datos clave">
          <section className="kapiuara-card trm-section">
            <div className="trm-section__head">
              <h2 className="trm-h2">Acciones</h2>
              <KapiuaraMenuButton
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
                      kapiuaraToast.info(`${t.numero} copiado`);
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
                      kapiuaraToast.success("Agregado a «Urgentes»");
                    }
                  },
                  { sep: true },
                  // El usuario del demo no es de Decanato: la acción se ve, pero no está disponible.
                  {
                    label: "Anular trámite (solo Decanato)",
                    icon: <Ban size={15} />,
                    danger: true,
                    disabled: true
                  }
                ]}
              />
            </div>
            {transiciones.length ? (
              <div className="trm-actions">
                {transiciones.map((tr) => (
                  <KapiuaraButton
                    key={tr.to}
                    variant={tr.variant}
                    onClick={() => (tr.motivo ? setMotivoDe(tr) : void ejecutar(tr))}
                  >
                    {tr.label}
                  </KapiuaraButton>
                ))}
              </div>
            ) : (
              <KapiuaraAlert variant="success" title="Trámite finalizado">
                Quedó «{def.label}». Ya no admite cambios de estado.
              </KapiuaraAlert>
            )}
            {!isFinal(t) && (
              <KapiuaraButton
                variant="outline-primary"
                icon={<Forward size={15} />}
                onClick={() => setDerivarOpen(true)}
              >
                Derivar a área
              </KapiuaraButton>
            )}
          </section>

          <section className="kapiuara-card trm-section">
            <h2 className="trm-h2">Datos clave</h2>
            <KapiuaraDescriptionList
              items={[
                { label: "Área actual", value: t.area },
                { label: "Plazo", value: plazoTexto(t) },
                { label: "Demorado", value: demorado ? "Sí" : "No" },
                {
                  label: "Mis roles",
                  value: t.misRoles.length ? t.misRoles.map((r) => ROL_LABEL[r]).join(", ") : "Solo lectura"
                },
                { label: "Actualizado", value: formatRelativeTime(t.actualizado, now) }
              ]}
            />
            {plazo !== undefined && !def.final && (
              <KapiuaraProgress
                value={Math.min(100, Math.round((dias / plazo) * 100))}
                tone={demorado ? "danger" : dias >= plazo - 1 ? "warning" : "primary"}
                size="sm"
                label="Plazo del estado"
                showValue
              />
            )}
          </section>

          <section className="kapiuara-card trm-section">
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
    <KapiuaraModal
      open={tr !== null}
      onClose={close}
      title={tr?.label ?? ""}
      subtitle={t.numero}
      footer={
        <>
          <KapiuaraButton onClick={close}>Cancelar</KapiuaraButton>
          <KapiuaraButton variant={tr?.variant ?? "primary"} onClick={submit}>
            Continuar
          </KapiuaraButton>
        </>
      }
    >
      <KapiuaraTextarea
        label="Motivo"
        required
        autosize
        placeholder="Explica por qué, así el solicitante sabe qué corregir"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        {...(tried && !motivo.trim() ? { status: "err" as const, help: "El motivo es obligatorio" } : {})}
      />
    </KapiuaraModal>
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
    await kapiuaraLoading.run(mockDelay(800), "Derivando…");
    derivar(t.id, destino, motivo.trim());
    kapiuaraToast.success(`Derivado a ${destino}`);
    close();
  };
  return (
    <KapiuaraModal
      open={open}
      onClose={close}
      title="Derivar a área"
      subtitle={`${t.numero} · ${t.asunto}`}
      footer={
        <>
          <KapiuaraButton onClick={close}>Cancelar</KapiuaraButton>
          <KapiuaraButton variant="primary" icon={<Forward size={15} />} onClick={() => void submit()}>
            Derivar
          </KapiuaraButton>
        </>
      }
    >
      <div className="trm-form trm-form--single">
        <KapiuaraInput label="Desde" value={t.area} readOnly />
        <KapiuaraField
          label="Área destino"
          required
          {...(tried && !destino
            ? { status: "err" as const, help: "Elige el área que recibe el trámite" }
            : {})}
        >
          <KapiuaraSelect
            options={AREAS.filter((a) => a !== t.area).map((a) => ({ value: a, label: a }))}
            value={destino}
            onChange={(v) => setDestino((v as Area | null) ?? null)}
          />
        </KapiuaraField>
        <KapiuaraTextarea
          label="Motivo del pase"
          autosize
          placeholder="Opcional: queda en la actividad"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
    </KapiuaraModal>
  );
};

/** Detalle leído del store en vivo (los cambios de estado se ven al instante). */
export const TramiteDetailRoute = ({ id, ctx }: { id: string; ctx: ScreenCtx }) => {
  const { tramites } = useTramitesStore();
  const t = tramites.find((x) => x.id === id) ?? (id ? undefined : tramites[0]);
  if (!t)
    return (
      <div className="scr trm">
        <KapiuaraEmpty
          icon={<SearchX size={28} strokeWidth={1.6} />}
          title="No encontramos ese trámite"
          description={`No hay ningún trámite con el identificador «${id}».`}
          action={
            <KapiuaraButton onClick={() => ctx.go(SCREEN_GROUP, TRAMITES_SECTIONS.listado)}>
              Ir al listado
            </KapiuaraButton>
          }
        />
      </div>
    );
  return <TramiteDetailView key={t.id} t={t} ctx={ctx} />;
};
