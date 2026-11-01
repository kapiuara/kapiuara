import { useMemo, useState } from "react";
import { Download, Eye, Paperclip, PenLine, ShieldAlert } from "lucide-react";
import {
  KapiBadge,
  KapiButton,
  KapiCluster,
  KapiComment,
  KapiCommentComposer,
  KapiDescriptionList,
  KapiEmpty,
  KapiField,
  KapiFileItem,
  KapiFileList,
  KapiFileUpload,
  KapiFileViewer,
  KapiFilterChips,
  KapiIconButton,
  KapiModal,
  KapiSelect,
  KapiStack,
  KapiTable,
  KapiTimeline,
  kapiConfirm,
  kapiToast,
  downloadBlob,
  formatFileSize,
  type KapiBadgeVariant,
  type KapiDescriptionItem,
  type KapiTableColumn,
  type KapiTimelineItem,
  type KapiTimelineTone
} from "@kapiuara/ui";
import {
  TIPOS,
  TIPOS_DOCUMENTO,
  adjuntoBlob,
  fmtDate,
  fmtDateTime,
  isFinal,
  type Adjunto,
  type Antivirus,
  type EventoKind,
  type MateriaEquiv,
  type Tramite
} from "../../mock/tramites";
import {
  addAdjunto,
  addComentario,
  firmar,
  getTramite,
  markAdjuntoLimpio,
  mockRequest,
  useTramitesStore
} from "./store";

/* Contenido */

const MATERIA_COLUMNS: KapiTableColumn<MateriaEquiv & { id: string }>[] = [
  { key: "nombre", label: "Materia", flex: true, width: 220 },
  { key: "nota", label: "Nota", width: 80, align: "right" },
  { key: "anio", label: "Año", width: 80, align: "right" },
  {
    key: "cargaHoraria",
    label: "Carga horaria",
    width: 130,
    align: "right",
    render: (m) => `${m.cargaHoraria} h`
  }
];

const datosItems = (t: Tramite): KapiDescriptionItem[] => {
  const d = t.datos;
  switch (d.kind) {
    case "CERT":
      return [
        { label: "N.º de participante", value: d.participante.numero },
        { label: "DNI", value: d.participante.dni },
        { label: "Apellido y nombre", value: `${d.participante.apellido}, ${d.participante.nombre}` },
        { label: "Especialidad", value: d.participante.especialidad },
        { label: "Motivo", value: d.motivo },
        { label: "Destinatario", value: d.destinatario },
        { label: "Copias", value: d.copias },
        { label: "Observaciones", value: d.observaciones || "—" }
      ];
    case "EQUIV":
      return [
        {
          label: "Participante",
          value: `${d.participante.apellido}, ${d.participante.nombre} · N.º ${d.participante.numero}`
        },
        { label: "Especialidad", value: d.participante.especialidad },
        { label: "Institución de origen", value: d.institucionOrigen },
        { label: "Especialidad de origen", value: d.especialidadOrigen || "—" }
      ];
    case "LIC":
      return [
        { label: "Responsable", value: d.responsable },
        { label: "Expediente", value: d.expediente },
        { label: "Tipo de licencia", value: d.tipoLicencia },
        { label: "Período", value: `${fmtDate(d.desde)} al ${fmtDate(d.hasta)}` },
        { label: "Con goce de haberes", value: d.conGoce ? "Sí" : "No" },
        { label: "Motivo", value: d.motivo || "—" }
      ];
    case "PLANILLA":
      return [
        { label: "Materia", value: d.materia },
        { label: "Especialidad", value: d.especialidad },
        { label: "Llamado", value: d.llamado },
        { label: "Fecha de la evaluación", value: fmtDateTime(d.fechaMesa) },
        { label: "Inscriptos", value: d.inscriptos },
        { label: "Responsable a cargo", value: d.responsable }
      ];
  }
};

export const ContenidoTab = ({ t }: { t: Tramite }) => (
  <KapiStack gap={14}>
    <section className="kapi-card trm-section">
      <h2 className="trm-h2">Datos de la solicitud</h2>
      <KapiDescriptionList items={datosItems(t)} columns={2} />
    </section>
    {t.datos.kind === "EQUIV" && (
      <section className="kapi-card trm-section">
        <h2 className="trm-h2">Materias a reconocer</h2>
        <KapiTable
          columns={MATERIA_COLUMNS}
          rows={t.datos.materias.map((m, i) => ({ ...m, id: String(i) }))}
          maxHeight="none"
          mobileCards
        />
      </section>
    )}
    <section className="kapi-card trm-section">
      <h2 className="trm-h2">Trámite</h2>
      <KapiDescriptionList
        columns={2}
        items={[
          { label: "Tipo", value: TIPOS[t.tipo].nombre },
          { label: "Categoría", value: TIPOS[t.tipo].categoria },
          { label: "Solicitante", value: t.solicitante },
          { label: "Creado", value: fmtDateTime(t.creado) }
        ]}
      />
    </section>
  </KapiStack>
);

/* Documentos */

const ANTIVIRUS: Record<Antivirus, { label: string; tone: KapiBadgeVariant }> = {
  limpio: { label: "Sin amenazas", tone: "success" },
  pendiente: { label: "Analizando…", tone: "warning" },
  infectado: { label: "Bloqueado", tone: "danger" }
};
const TIPO_DOC_OPTIONS = TIPOS_DOCUMENTO.map((v) => ({ value: v, label: v }));

export const DocumentosTab = ({ t }: { t: Tramite }) => {
  const [preview, setPreview] = useState<{ a: Adjunto; blob: Blob } | null>(null);
  const [tipoDoc, setTipoDoc] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const [tried, setTried] = useState(false);

  const adjuntar = () => {
    setTried(true);
    if (!tipoDoc || !files.length) return;
    files.forEach((file) => addAdjunto(t.id, file, tipoDoc));
    kapiToast.success(files.length === 1 ? "Documento adjuntado" : `${files.length} documentos adjuntados`);
    // El antivirus simulado termina en un momento y lo marca limpio.
    const id = t.id;
    window.setTimeout(() => {
      getTramite(id)
        ?.adjuntos.filter((a) => a.antivirus === "pendiente" && a.file)
        .forEach((a) => markAdjuntoLimpio(id, a.id));
    }, 2000);
    setFiles([]);
    setTipoDoc(null);
    setTried(false);
    setUploadKey((k) => k + 1);
  };

  return (
    <KapiStack gap={14}>
      <section className="kapi-card trm-section">
        <h2 className="trm-h2">Adjuntos</h2>
        {t.adjuntos.length === 0 ? (
          <KapiEmpty
            icon={<Paperclip size={26} strokeWidth={1.6} />}
            title="Todavía no hay documentos"
            description="Adjunta el DNI o la documentación que pide el trámite."
          />
        ) : (
          <KapiFileList>
            {t.adjuntos.map((a) => {
              const av = ANTIVIRUS[a.antivirus];
              const bloqueado = a.antivirus === "infectado";
              const ver = () => setPreview({ a, blob: adjuntoBlob(a) });
              return (
                <KapiFileItem
                  key={a.id}
                  name={a.nombre}
                  mimeType={a.mime}
                  size={a.size}
                  date={a.fecha}
                  details={[a.tipoDoc, a.subidoPor]}
                  {...(bloqueado ? { icon: <ShieldAlert size={18} /> } : { onOpen: ver })}
                  status={
                    <KapiBadge variant={av.tone} size="sm">
                      {av.label}
                    </KapiBadge>
                  }
                  actions={
                    <>
                      <KapiIconButton
                        aria-label={`Ver ${a.nombre}`}
                        icon={<Eye size={16} />}
                        disabled={bloqueado}
                        onClick={ver}
                      />
                      <KapiIconButton
                        aria-label={`Descargar ${a.nombre}`}
                        icon={<Download size={16} />}
                        disabled={bloqueado}
                        onClick={() => downloadBlob(adjuntoBlob(a), a.nombre)}
                      />
                    </>
                  }
                />
              );
            })}
          </KapiFileList>
        )}
      </section>

      {!isFinal(t) && (
        <section className="kapi-card trm-section">
          <h2 className="trm-h2">Adjuntar documento</h2>
          <div className="trm-form">
            <KapiField
              label="Tipo de documento"
              required
              {...(tried && !tipoDoc ? { status: "err" as const } : {})}
            >
              <KapiSelect options={TIPO_DOC_OPTIONS} value={tipoDoc} onChange={setTipoDoc} />
            </KapiField>
            <KapiField
              label="Archivo"
              required
              className="trm-form__wide"
              {...(tried && !files.length
                ? { status: "err" as const, help: "Elige al menos un archivo" }
                : {})}
            >
              <KapiFileUpload
                key={uploadKey}
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.txt"
                hint="PDF, imagen o texto · hasta 10 MB"
                onChange={setFiles}
              />
            </KapiField>
          </div>
          <KapiCluster justify="end" align="stretch" wrap={false} className="trm-row-end">
            <KapiButton variant="primary" icon={<Paperclip size={15} />} onClick={adjuntar}>
              Adjuntar
            </KapiButton>
          </KapiCluster>
        </section>
      )}

      <KapiModal
        open={preview !== null}
        onClose={() => setPreview(null)}
        size="lg"
        title={preview?.a.nombre ?? "Vista previa"}
        {...(preview ? { subtitle: `${preview.a.tipoDoc} · ${formatFileSize(preview.a.size)}` } : {})}
      >
        {preview && <KapiFileViewer src={preview.blob} fileName={preview.a.nombre} height="420px" />}
      </KapiModal>
    </KapiStack>
  );
};

/* Actividad */

type Filtro = "todo" | "cambios" | "comentarios";

const KIND_TONE: Record<EventoKind, KapiTimelineTone> = {
  creado: "primary",
  estado: "info",
  pase: "warning",
  documento: "muted",
  firma: "success",
  comentario: "primary"
};

export const ActividadTab = ({ t }: { t: Tramite }) => {
  const { now } = useTramitesStore();
  const [filtro, setFiltro] = useState<Filtro>("todo");

  const entradas = useMemo(() => {
    const ev = t.eventos.map((e) => ({
      fecha: e.fecha,
      kind: e.kind,
      autor: e.autor,
      titulo: e.texto,
      cuerpo: e.detalle
    }));
    const com = t.comentarios.map((c) => ({
      fecha: c.fecha,
      kind: "comentario" as const,
      autor: c.autor,
      titulo: "Comentario",
      cuerpo: c.texto
    }));
    return [...ev, ...com].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  }, [t.eventos, t.comentarios]);

  const visibles = entradas.filter((e) =>
    filtro === "todo" ? true : filtro === "comentarios" ? e.kind === "comentario" : e.kind !== "comentario"
  );

  const items: KapiTimelineItem[] = visibles.map((e) => ({
    tone: KIND_TONE[e.kind],
    date: `${fmtDateTime(e.fecha)} · ${e.autor}`,
    text:
      e.kind === "comentario" ? (
        <KapiComment author={e.autor} date={e.fecha} now={now} body={e.cuerpo} />
      ) : (
        <span>
          <span className="kapi-strong">{e.titulo}</span>
          {e.cuerpo ? <span className="kapi-muted"> · {e.cuerpo}</span> : null}
        </span>
      )
  }));

  const comentar = (texto: string) => {
    addComentario(t.id, texto);
    kapiToast.success("Comentario publicado");
  };

  return (
    <KapiStack gap={14}>
      <section className="kapi-card trm-section">
        <h2 className="trm-h2">Nuevo comentario</h2>
        <KapiCommentComposer
          aria-label="Nuevo comentario"
          placeholder="Escribe una nota para el resto de las áreas…"
          onSubmit={comentar}
        />
      </section>
      <section className="kapi-card trm-section">
        <KapiCluster justify="between" gap={8}>
          <h2 className="trm-h2">Actividad</h2>
          <KapiFilterChips<Filtro>
            size="sm"
            value={filtro}
            onChange={setFiltro}
            items={[
              { id: "todo", label: "Todo", count: entradas.length },
              { id: "cambios", label: "Cambios", count: t.eventos.length },
              { id: "comentarios", label: "Comentarios", count: t.comentarios.length }
            ]}
          />
        </KapiCluster>
        {items.length ? (
          <KapiTimeline items={items} />
        ) : (
          <p className="kapi-muted">Sin comentarios todavía.</p>
        )}
      </section>
    </KapiStack>
  );
};

/* Firmas */

export const FirmasTab = ({ t }: { t: Tramite }) => {
  const puedeFirmar = t.misRoles.includes("firmante") && !isFinal(t);
  if (!t.firmas.length)
    return (
      <section className="kapi-card trm-section">
        <KapiEmpty
          icon={<PenLine size={26} strokeWidth={1.6} />}
          title="Este trámite no requiere firmas."
          description="Se resuelve con el cambio de estado."
        />
      </section>
    );
  return (
    <section className="kapi-card trm-section">
      <h2 className="trm-h2">Firmas</h2>
      <ul className="trm-docs">
        {t.firmas.map((f) => (
          <li key={f.id} className="trm-doc">
            <span className="trm-doc__icon" aria-hidden>
              <PenLine size={18} />
            </span>
            <span className="trm-doc__body">
              <span className="kapi-strong">{f.firmante}</span>
              <span className="kapi-muted">
                {f.rol}
                {f.fecha && f.firmada ? ` · ${fmtDateTime(f.fecha)}` : ""}
              </span>
            </span>
            <KapiBadge variant={f.firmada ? "success" : "warning"} size="sm">
              {f.firmada ? "Firmada" : "Pendiente"}
            </KapiBadge>
            {!f.firmada && puedeFirmar && (
              <KapiButton
                size="sm"
                variant="tonal-primary"
                onClick={async () => {
                  const ok = await kapiConfirm({
                    title: "¿Firmar digitalmente?",
                    message: `Firmas como ${f.rol} en ${t.numero}.`,
                    variant: "question",
                    confirmLabel: "Firmar",
                    onConfirm: () => mockRequest()
                  });
                  if (ok) {
                    firmar(t.id, f.id);
                    kapiToast.success("Firma registrada");
                  }
                }}
              >
                Firmar
              </KapiButton>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
