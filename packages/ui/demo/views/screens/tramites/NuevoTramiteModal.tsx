import { useCallback, useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import {
  KapiButton,
  KapiCheckCard,
  KapiDatePicker,
  KapiDescriptionList,
  KapiField,
  KapiFileUpload,
  KapiIconButton,
  KapiInput,
  KapiNumberStepper,
  KapiSegmented,
  KapiSelect,
  KapiSplitModal,
  KapiStack,
  KapiSteps,
  KapiSwitch,
  KapiTextarea,
  KapiWizard,
  kapiLoading,
  kapiToast,
  type KapiSelectOption
} from "@kapiuara/ui";
import {
  PARTICIPANTES,
  AREAS,
  ESPECIALIDADES,
  MATERIAS,
  MOTIVOS_CERT,
  TIPOS,
  TIPOS_LICENCIA,
  TIPO_IDS,
  TRAMITES_NOW,
  participanteLabel,
  buscarParticipantes,
  estadoDef,
  fmtDate,
  type Participante,
  type Area,
  type DatosTramite,
  type MateriaEquiv,
  type TipoId,
  type Tramite
} from "../../mock/tramites";
import { addAdjunto, createTramite, mockDelay } from "./store";

const opts = (list: readonly string[]): KapiSelectOption[] => list.map((v) => ({ value: v, label: v }));
const AREA_OPTIONS = opts(AREAS);
const CARRERA_OPTIONS = opts(ESPECIALIDADES);
const MOTIVO_OPTIONS = opts(MOTIVOS_CERT);
const LICENCIA_OPTIONS = opts(TIPOS_LICENCIA);
const MATERIA_OPTIONS = opts(MATERIAS);

/** Opciones iniciales del select async (antes de tipear). */
const PARTICIPANTE_INICIALES: KapiSelectOption<Participante>[] = PARTICIPANTES.slice(0, 5).map((a) => ({
  value: a.numero,
  label: `${participanteLabel(a)} · N.º ${a.numero}`,
  data: a
}));

type Form = {
  participante: Participante | null;
  especialidad: string | null;
  motivo: string | null;
  destinatario: string;
  copias: number;
  observaciones: string;
  institucion: string;
  especialidadOrigen: string;
  materias: MateriaEquiv[];
  responsable: string;
  tipoLicencia: string | null;
  desde: Date | null;
  hasta: Date | null;
  conGoce: boolean;
  motivoLic: string;
  materia: string | null;
  llamado: "1" | "2";
  fechaMesa: Date | null;
  area: Area | null;
  asunto: string;
  archivos: File[];
};

const EMPTY: Form = {
  participante: null,
  especialidad: null,
  motivo: null,
  destinatario: "",
  copias: 1,
  observaciones: "",
  institucion: "",
  especialidadOrigen: "",
  materias: [{ nombre: "", nota: 7, anio: 2025, cargaHoraria: 64 }],
  responsable: "",
  tipoLicencia: null,
  desde: null,
  hasta: null,
  conGoce: true,
  motivoLic: "",
  materia: null,
  llamado: "1",
  fechaMesa: null,
  area: null,
  asunto: "",
  archivos: []
};

/** Campos obligatorios que faltan en el paso 2, por tipo. */
const faltantes = (tipo: TipoId, f: Form): string[] => {
  const miss: string[] = [];
  if (tipo === "CERT" || tipo === "EQUIV") {
    if (!f.participante) miss.push("participante");
    if (!f.especialidad) miss.push("especialidad");
  }
  if (tipo === "CERT" && !f.motivo) miss.push("motivo");
  if (tipo === "EQUIV") {
    if (!f.institucion.trim()) miss.push("institucion");
    if (f.materias.some((m) => !m.nombre.trim())) miss.push("materias");
  }
  if (tipo === "LIC") {
    if (!f.responsable.trim()) miss.push("responsable");
    if (!f.tipoLicencia) miss.push("tipoLicencia");
    if (!f.desde) miss.push("desde");
    if (!f.hasta || (f.desde && f.hasta < f.desde)) miss.push("hasta");
  }
  if (tipo === "PLANILLA") {
    if (!f.materia) miss.push("materia");
    if (!f.especialidad) miss.push("especialidad");
    if (!f.fechaMesa) miss.push("fechaMesa");
  }
  return miss;
};

const datosDe = (tipo: TipoId, f: Form): DatosTramite => {
  const participante = f.participante ?? PARTICIPANTES[0]!;
  switch (tipo) {
    case "CERT":
      return {
        kind: "CERT",
        participante: { ...participante, especialidad: f.especialidad ?? participante.especialidad },
        motivo: f.motivo ?? "Otro",
        destinatario: f.destinatario || "A quien corresponda",
        copias: f.copias,
        observaciones: f.observaciones
      };
    case "EQUIV":
      return {
        kind: "EQUIV",
        participante: { ...participante, especialidad: f.especialidad ?? participante.especialidad },
        institucionOrigen: f.institucion,
        especialidadOrigen: f.especialidadOrigen,
        materias: f.materias
      };
    case "LIC":
      return {
        kind: "LIC",
        responsable: f.responsable,
        expediente: "—",
        tipoLicencia: f.tipoLicencia ?? "Razones particulares",
        desde: f.desde ?? TRAMITES_NOW,
        hasta: f.hasta ?? TRAMITES_NOW,
        conGoce: f.conGoce,
        motivo: f.motivoLic
      };
    case "PLANILLA":
      return {
        kind: "PLANILLA",
        materia: f.materia ?? "",
        especialidad: f.especialidad ?? "",
        llamado: `${f.llamado}º llamado · Turno octubre`,
        fechaMesa: f.fechaMesa ?? TRAMITES_NOW,
        inscriptos: 0,
        responsable: f.responsable || "A designar"
      };
  }
};

const asuntoSugerido = (tipo: TipoId, f: Form): string => {
  if ((tipo === "CERT" || tipo === "EQUIV") && f.participante)
    return `${tipo === "CERT" ? "Certificado de participante regular" : "Equivalencias"} · ${participanteLabel(f.participante)}`;
  if (tipo === "LIC" && f.responsable)
    return `Licencia${f.tipoLicencia ? ` por ${f.tipoLicencia.toLowerCase()}` : ""} · ${f.responsable}`;
  if (tipo === "PLANILLA" && f.materia) return `Planilla ${f.materia} · ${f.llamado}º llamado`;
  return TIPOS[tipo].nombre;
};

type Props = {
  open: boolean;
  onClose: () => void;
  /** "Ver trámite" del toast de alta: abre el trámite creado. */
  onCreated: (t: Tramite) => void;
};

/** Alta de un trámite en tres pasos: tipo → datos del tipo → área y confirmación. */
export const NuevoTramiteModal = ({ open, onClose, onCreated }: Props) => {
  const [step, setStep] = useState(0);
  const [tipo, setTipo] = useState<TipoId | null>(null);
  const [buscarTipo, setBuscarTipo] = useState("");
  const [f, setF] = useState<Form>(EMPTY);
  const [intentado, setIntentado] = useState<Record<number, boolean>>({});
  const set = (patch: Partial<Form>) => setF((prev) => ({ ...prev, ...patch }));

  const reset = () => {
    setStep(0);
    setTipo(null);
    setBuscarTipo("");
    setF(EMPTY);
    setIntentado({});
  };
  const close = () => {
    onClose();
    reset();
  };

  const loadParticipantes = useCallback(
    async (query: string, { signal }: { signal: AbortSignal }) =>
      (await buscarParticipantes(query, signal)).map((a) => ({
        value: a.numero,
        label: `${participanteLabel(a)} · N.º ${a.numero}`,
        data: a
      })),
    []
  );

  const tiposVisibles = useMemo(() => {
    const needle = buscarTipo.trim().toLowerCase();
    return TIPO_IDS.filter((id) => !needle || `${TIPOS[id].nombre} ${id}`.toLowerCase().includes(needle));
  }, [buscarTipo]);

  const miss = tipo ? faltantes(tipo, f) : [];
  const err = (key: string) => (intentado[1] && miss.includes(key) ? ({ invalid: true } as const) : {});
  const errArea = intentado[2] && !f.area ? ({ invalid: true } as const) : {};

  const participanteValue = f.participante?.numero ?? null;
  const participanteField = (
    <KapiField
      label="Participante"
      required
      help="Busca por apellido, DNI o N.º de participante"
      {...err("participante")}
    >
      <KapiSelect<Participante>
        options={PARTICIPANTE_INICIALES}
        loadOptions={loadParticipantes}
        value={participanteValue}
        onChange={(v) => {
          const a = PARTICIPANTES.find((x) => x.numero === v) ?? null;
          set({ participante: a, especialidad: a?.especialidad ?? null });
        }}
        clearable
        placeholder="Escribe para buscar…"
      />
    </KapiField>
  );

  const especialidadField = (
    <KapiField label="Especialidad" required {...err("especialidad")}>
      <KapiSelect
        options={CARRERA_OPTIONS}
        value={f.especialidad}
        onChange={(v) => set({ especialidad: v })}
        searchable
      />
    </KapiField>
  );

  const formFor = (t: TipoId) => {
    switch (t) {
      case "CERT":
        return (
          <div className="trm-form">
            {participanteField}
            {f.participante && (
              <KapiDescriptionList
                className="trm-form__wide"
                columns={3}
                items={[
                  { label: "N.º de participante", value: f.participante.numero },
                  { label: "DNI", value: f.participante.dni },
                  { label: "Apellido y nombre", value: participanteLabel(f.participante) }
                ]}
              />
            )}
            {especialidadField}
            <KapiField label="Motivo" required {...err("motivo")}>
              <KapiSelect options={MOTIVO_OPTIONS} value={f.motivo} onChange={(v) => set({ motivo: v })} />
            </KapiField>
            <KapiInput
              label="Destinatario"
              placeholder="A quien corresponda"
              value={f.destinatario}
              onChange={(e) => set({ destinatario: e.target.value })}
            />
            <KapiNumberStepper
              label="Copias"
              min={1}
              max={5}
              value={f.copias}
              onChange={(copias) => set({ copias })}
            />
            <KapiTextarea
              fieldClassName="trm-form__wide"
              label="Observaciones"
              autosize
              value={f.observaciones}
              onChange={(e) => set({ observaciones: e.target.value })}
            />
          </div>
        );
      case "EQUIV":
        return (
          <div className="trm-form">
            {participanteField}
            {especialidadField}
            <KapiInput
              label="Institución de origen"
              required
              value={f.institucion}
              onChange={(e) => set({ institucion: e.target.value })}
              {...err("institucion")}
            />
            <KapiInput
              label="Especialidad de origen"
              value={f.especialidadOrigen}
              onChange={(e) => set({ especialidadOrigen: e.target.value })}
            />
            <fieldset className="trm-form__wide trm-materias">
              <legend className="kapi-strong">Materias aprobadas</legend>
              {f.materias.map((m, i) => {
                const upd = (patch: Partial<MateriaEquiv>) =>
                  set({ materias: f.materias.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="trm-materias__row">
                    <KapiInput
                      aria-label={`Materia ${i + 1}`}
                      placeholder="Nombre de la materia"
                      value={m.nombre}
                      onChange={(e) => upd({ nombre: e.target.value })}
                      {...(intentado[1] && !m.nombre.trim() ? { invalid: true } : {})}
                    />
                    <KapiNumberStepper
                      aria-label={`Nota de la materia ${i + 1}`}
                      min={4}
                      max={10}
                      value={m.nota}
                      onChange={(nota) => upd({ nota })}
                    />
                    <KapiInput
                      aria-label={`Año de la materia ${i + 1}`}
                      type="number"
                      num
                      min={1990}
                      max={2026}
                      value={m.anio}
                      onChange={(e) => upd({ anio: Number(e.target.value) })}
                    />
                    <KapiInput
                      aria-label={`Carga horaria de la materia ${i + 1}`}
                      type="number"
                      num
                      suffix="h"
                      value={m.cargaHoraria}
                      onChange={(e) => upd({ cargaHoraria: Number(e.target.value) })}
                    />
                    <KapiIconButton
                      aria-label={`Quitar materia ${i + 1}`}
                      icon={<Trash2 size={15} />}
                      disabled={f.materias.length === 1}
                      onClick={() => set({ materias: f.materias.filter((_, j) => j !== i) })}
                    />
                  </div>
                );
              })}
              <KapiButton
                size="sm"
                tone="primary"
                variant="tonal"
                icon={<Plus size={14} />}
                onClick={() => set({ materias: [...f.materias, { ...EMPTY.materias[0]! }] })}
              >
                Agregar materia
              </KapiButton>
            </fieldset>
          </div>
        );
      case "LIC":
        return (
          <div className="trm-form">
            <KapiInput
              label="Responsable"
              required
              placeholder="Apellido y nombre"
              value={f.responsable}
              onChange={(e) => set({ responsable: e.target.value })}
              {...err("responsable")}
            />
            <KapiField label="Tipo de licencia" required {...err("tipoLicencia")}>
              <KapiSelect
                options={LICENCIA_OPTIONS}
                value={f.tipoLicencia}
                onChange={(v) => set({ tipoLicencia: v })}
              />
            </KapiField>
            <KapiField label="Desde" required {...err("desde")}>
              <KapiDatePicker value={f.desde} onChange={(desde) => set({ desde })} />
            </KapiField>
            <KapiField
              label="Hasta"
              required
              help={f.desde && f.hasta && f.hasta < f.desde ? "Tiene que ser posterior a «Desde»" : undefined}
              {...err("hasta")}
            >
              <KapiDatePicker value={f.hasta} onChange={(hasta) => set({ hasta })} />
            </KapiField>
            <span className="trm-switch trm-form__wide">
              <KapiSwitch
                checked={f.conGoce}
                onChange={(e) => set({ conGoce: e.target.checked })}
                aria-label="Con goce de haberes"
              />
              Con goce de haberes
            </span>
            <KapiTextarea
              fieldClassName="trm-form__wide"
              label="Motivo"
              autosize
              value={f.motivoLic}
              onChange={(e) => set({ motivoLic: e.target.value })}
            />
          </div>
        );
      case "PLANILLA":
        return (
          <div className="trm-form">
            <KapiField label="Materia" required {...err("materia")}>
              <KapiSelect
                options={MATERIA_OPTIONS}
                value={f.materia}
                onChange={(v) => set({ materia: v })}
                searchable
              />
            </KapiField>
            {especialidadField}
            <KapiField label="Llamado">
              <KapiSegmented<"1" | "2">
                items={[
                  { id: "1", label: "1º llamado" },
                  { id: "2", label: "2º llamado" }
                ]}
                value={f.llamado}
                onChange={(llamado) => set({ llamado })}
              />
            </KapiField>
            <KapiField label="Fecha de la evaluación" required {...err("fechaMesa")}>
              <KapiDatePicker
                mode="datetime"
                value={f.fechaMesa}
                onChange={(fechaMesa) => set({ fechaMesa })}
              />
            </KapiField>
            <KapiInput
              label="Responsable a cargo"
              value={f.responsable}
              onChange={(e) => set({ responsable: e.target.value })}
            />
          </div>
        );
    }
  };

  const steps = [
    {
      title: "Tipo de trámite",
      desc: "Elige qué vas a iniciar",
      validate: () => {
        setIntentado((p) => ({ ...p, 0: true }));
        return tipo !== null;
      },
      content: (
        <KapiStack gap={12}>
          <KapiInput
            startIcon={<Search size={15} />}
            placeholder="Buscar tipo de trámite"
            aria-label="Buscar tipo de trámite"
            value={buscarTipo}
            onChange={(e) => setBuscarTipo(e.target.value)}
            clearable
            onClear={() => setBuscarTipo("")}
          />
          <div className="trm-types__list" role="radiogroup" aria-label="Tipo de trámite">
            {tiposVisibles.map((id) => {
              const def = TIPOS[id];
              const on = tipo === id;
              return (
                <KapiCheckCard
                  key={id}
                  type="radio"
                  name="trm-tipo"
                  value={id}
                  checked={on}
                  onChange={() => {
                    if (tipo !== id) set({ asunto: "" });
                    setTipo(id);
                  }}
                  label={def.nombre}
                  description={
                    <>
                      {def.descripcion}
                      <span className="trm-type__meta">
                        {def.categoria} · {def.estados.length} estados
                      </span>
                    </>
                  }
                />
              );
            })}
            {!tiposVisibles.length && <p className="kapi-muted">Ningún tipo coincide con la búsqueda.</p>}
          </div>
          {intentado[0] && !tipo && (
            <p className="trm-error" role="alert">
              Elige un tipo de trámite para continuar.
            </p>
          )}
        </KapiStack>
      )
    },
    {
      title: "Datos",
      desc: tipo ? TIPOS[tipo].nombre : "Datos del trámite",
      validate: () => {
        setIntentado((p) => ({ ...p, 1: true }));
        return !!tipo && faltantes(tipo, f).length === 0;
      },
      content: tipo ? formFor(tipo) : null
    },
    {
      title: "Área y envío",
      desc: "A dónde va primero",
      validate: () => {
        setIntentado((p) => ({ ...p, 2: true }));
        return !!f.area;
      },
      content: (
        <div className="trm-form">
          <KapiField
            label="Área de destino"
            required
            help="La primera área que recibe el trámite"
            {...errArea}
          >
            <KapiSelect
              options={AREA_OPTIONS}
              value={f.area}
              onChange={(v) => set({ area: (v as Area | null) ?? null })}
            />
          </KapiField>
          <KapiInput
            label="Asunto"
            help="Es el título que todos ven en el listado"
            value={f.asunto || (tipo ? asuntoSugerido(tipo, f) : "")}
            onChange={(e) => set({ asunto: e.target.value })}
          />
          <KapiField label="Adjuntos (opcional)" className="trm-form__wide">
            <KapiFileUpload
              multiple
              accept=".pdf,.png,.jpg,.txt"
              hint="PDF, imagen o texto · hasta 10 MB"
              onChange={(archivos) => set({ archivos })}
            />
          </KapiField>
        </div>
      )
    }
  ];

  const finish = async () => {
    if (!tipo || !f.area) return;
    const area = f.area;
    const asunto = f.asunto.trim() || asuntoSugerido(tipo, f);
    await kapiLoading.run(mockDelay(900), "Creando trámite…");
    const t = createTramite({ tipo, asunto, area, datos: datosDe(tipo, f) });
    f.archivos.forEach((file) => addAdjunto(t.id, file, "Otro"));
    // Se queda en la pantalla actual: el toast ofrece abrir el trámite recién creado.
    kapiToast.success(`Se creó ${t.numero}`, {
      action: { label: "Ver trámite", onClick: () => onCreated(t) }
    });
    close();
  };

  const def = tipo ? TIPOS[tipo] : null;

  return (
    <KapiSplitModal
      open={open}
      onClose={close}
      size="lg"
      title="Nuevo trámite"
      subtitle={def ? def.nombre : "Elige el tipo, completa los datos y envíalo a un área"}
      aside={{
        open: def !== null,
        side: "right",
        width: 300,
        title: "Circuito del trámite",
        children: def ? (
          <KapiStack gap={12} className="trm-aside">
            <p className="kapi-muted">{def.descripcion}</p>
            <KapiSteps
              aria-label="Circuito del trámite"
              size="sm"
              current={def.camino[0]}
              steps={def.camino.map((s) => {
                const e = estadoDef(def.id, s);
                return {
                  id: s,
                  label: e.label,
                  description: `${e.area}${e.plazoDias !== undefined ? ` · ${e.plazoDias} días` : ""}`
                };
              })}
            />
            {f.desde && f.hasta && tipo === "LIC" && (
              <p className="kapi-muted">
                Del {fmtDate(f.desde)} al {fmtDate(f.hasta)}
              </p>
            )}
          </KapiStack>
        ) : null
      }}
    >
      <KapiWizard
        steps={steps}
        step={step}
        onStepChange={setStep}
        onClose={close}
        onFinish={() => void finish()}
        finishLabel="Crear trámite"
      />
    </KapiSplitModal>
  );
};
