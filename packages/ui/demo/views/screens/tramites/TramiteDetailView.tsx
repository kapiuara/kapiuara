import { useState } from "react";
import { SearchX, ChevronLeft, Copy, FileDown, FolderPlus, Forward, Ban, MoreHorizontal } from "lucide-react";
import {
  KapiAlert,
  KapiBreadcrumb,
  KapiEmpty,
  KapiButton,
  KapiCluster,
  KapiDescriptionList,
  KapiField,
  KapiInput,
  KapiMenuButton,
  KapiModal,
  KapiProgress,
  KapiSelect,
  KapiStack,
  KapiSteps,
  KapiTabPanel,
  KapiTabs,
  KapiTag,
  KapiTextarea,
  kapiConfirm,
  kapiLoading,
  kapiToast,
  downloadBlob,
  formatRelativeTime,
  type KapiStep,
  type KapiTabItem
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
  const steps: KapiStep[] = [...hecho, ...resto].map((s) => {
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
  return <KapiSteps aria-label="Pasos del circuito" steps={steps} current={t.estado} size="sm" />;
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
    const ok = await kapiConfirm({
      title: `¿${tr.label}?`,
      message: `${t.numero} pasa de «${def.label}» a «${destino.label}».${motivo ? ` Motivo: ${motivo}` : ""}`,
      tone: tr.tone === "danger" ? "danger" : tr.tone === "warning" ? "warning" : "question",
      confirmLabel: tr.label,
      onConfirm: () => mockRequest()
    });
    if (!ok) return false;
    changeEstado(t.id, tr.to, motivo);
    kapiToast.success(`${t.numero}: ${destino.label}`);
    return true;
  };

  const tabs: KapiTabItem<Tab>[] = [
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
    <KapiStack gap="var(--kapi-space-7)" fill className="trm">
      <KapiCluster justify="between" gap="var(--kapi-space-6)" className="scr__head">
        <KapiStack gap="var(--kapi-space-3)" className="trm-detail__title">
          <KapiBreadcrumb
            className="scr__crumb"
            items={[
              {
                label: (
                  <>
                    <ChevronLeft size={14} strokeWidth={2.2} aria-hidden /> Trámites
                  </>
                ),
                onClick: () => go(TRAMITES_SECTIONS.listado)
              },
              { label: t.numero }
            ]}
          />
          <h1 className="kapi-title">{t.asunto}</h1>
          <KapiCluster gap="var(--kapi-space-3)">
            <span className="trm-num">{t.numero}</span>
            <EstadoBadge t={t} />
            <DemoradoTag t={t} />
            <KapiTag size="sm">{TIPOS[t.tipo].categoria}</KapiTag>
          </KapiCluster>
        </KapiStack>
      </KapiCluster>

      <div className="trm-detail">
        <KapiStack gap="var(--kapi-space-7)" className="trm-detail__main">
          <div className="trm-scroll-x">
            <KapiTabs<Tab>
              items={tabs}
              value={tab}
              onChange={setTab}
              idBase={TABS_ID}
              aria-label="Secciones del trámite"
            />
          </div>
          <KapiTabPanel idBase={TABS_ID} tabId="contenido" active={tab === "contenido"}>
            <ContenidoTab t={t} />
          </KapiTabPanel>
          <KapiTabPanel idBase={TABS_ID} tabId="documentos" active={tab === "documentos"}>
            <DocumentosTab t={t} />
          </KapiTabPanel>
          <KapiTabPanel idBase={TABS_ID} tabId="actividad" active={tab === "actividad"}>
            <ActividadTab t={t} />
          </KapiTabPanel>
          <KapiTabPanel idBase={TABS_ID} tabId="firmas" active={tab === "firmas"}>
            <FirmasTab t={t} />
          </KapiTabPanel>
        </KapiStack>

        <aside className="trm-detail__aside" aria-label="Acciones y datos clave">
          <section className="kapi-card trm-section">
            <KapiCluster justify="between" gap="var(--kapi-space-4)">
              <h2 className="trm-h2">Acciones</h2>
              <KapiMenuButton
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
                      kapiToast.info(`${t.numero} copiado`);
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
                      kapiToast.success("Agregado a «Urgentes»");
                    }
                  },
                  { sep: true },
                  // El usuario del demo no es de Decanato: la acción se ve, pero no está disponible.
                  {
                    label: "Anular trámite (solo Decanato)",
                    icon: <Ban size={15} />,
                    tone: "danger",
                    disabled: true
                  }
                ]}
              />
            </KapiCluster>
            {transiciones.length ? (
              <KapiStack gap="var(--kapi-space-4)" className="trm-actions">
                {transiciones.map((tr) => (
                  <KapiButton
                    key={tr.to}
                    tone={tr.tone}
                    onClick={() => (tr.motivo ? setMotivoDe(tr) : void ejecutar(tr))}
                  >
                    {tr.label}
                  </KapiButton>
                ))}
              </KapiStack>
            ) : (
              <KapiAlert tone="success" title="Trámite finalizado">
                Quedó «{def.label}». Ya no admite cambios de estado.
              </KapiAlert>
            )}
            {!isFinal(t) && (
              <KapiButton
                tone="primary"
                variant="outline"
                icon={<Forward size={15} />}
                onClick={() => setDerivarOpen(true)}
              >
                Derivar a área
              </KapiButton>
            )}
          </section>

          <section className="kapi-card trm-section">
            <h2 className="trm-h2">Datos clave</h2>
            <KapiDescriptionList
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
              <KapiProgress
                value={Math.min(100, Math.round((dias / plazo) * 100))}
                tone={demorado ? "danger" : dias >= plazo - 1 ? "warning" : "primary"}
                size="sm"
                label="Plazo del estado"
                showValue
              />
            )}
          </section>

          <section className="kapi-card trm-section">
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
    </KapiStack>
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
    <KapiModal
      open={tr !== null}
      onClose={close}
      title={tr?.label ?? ""}
      subtitle={t.numero}
      footer={
        <>
          <KapiButton onClick={close}>Cancelar</KapiButton>
          <KapiButton tone={tr?.tone ?? "primary"} onClick={submit}>
            Continuar
          </KapiButton>
        </>
      }
    >
      <KapiTextarea
        label="Motivo"
        required
        autosize
        placeholder="Explica por qué, así el solicitante sabe qué corregir"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        {...(tried && !motivo.trim() ? { invalid: true, help: "El motivo es obligatorio" } : {})}
      />
    </KapiModal>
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
    await kapiLoading.run(mockDelay(800), "Derivando…");
    derivar(t.id, destino, motivo.trim());
    kapiToast.success(`Derivado a ${destino}`);
    close();
  };
  return (
    <KapiModal
      open={open}
      onClose={close}
      title="Derivar a área"
      subtitle={`${t.numero} · ${t.asunto}`}
      footer={
        <>
          <KapiButton onClick={close}>Cancelar</KapiButton>
          <KapiButton tone="primary" icon={<Forward size={15} />} onClick={() => void submit()}>
            Derivar
          </KapiButton>
        </>
      }
    >
      <div className="trm-form trm-form--single">
        <KapiInput label="Desde" value={t.area} readOnly />
        <KapiField
          label="Área destino"
          required
          {...(tried && !destino ? { invalid: true, help: "Elige el área que recibe el trámite" } : {})}
        >
          <KapiSelect
            options={AREAS.filter((a) => a !== t.area).map((a) => ({ value: a, label: a }))}
            value={destino}
            onChange={(v) => setDestino((v as Area | null) ?? null)}
          />
        </KapiField>
        <KapiTextarea
          label="Motivo del pase"
          autosize
          placeholder="Opcional: queda en la actividad"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
    </KapiModal>
  );
};

/** Detalle leído del store en vivo (los cambios de estado se ven al instante). */
export const TramiteDetailRoute = ({ id, ctx }: { id: string; ctx: ScreenCtx }) => {
  const { tramites } = useTramitesStore();
  const t = tramites.find((x) => x.id === id) ?? (id ? undefined : tramites[0]);
  if (!t)
    return (
      <KapiStack gap="var(--kapi-space-7)" fill className="trm">
        <KapiEmpty
          icon={<SearchX size={28} strokeWidth={1.6} />}
          title="No encontramos ese trámite"
          description={`No hay ningún trámite con el identificador «${id}».`}
          action={
            <KapiButton onClick={() => ctx.go(SCREEN_GROUP, TRAMITES_SECTIONS.listado)}>
              Ir al listado
            </KapiButton>
          }
        />
      </KapiStack>
    );
  return <TramiteDetailView key={t.id} t={t} ctx={ctx} />;
};
