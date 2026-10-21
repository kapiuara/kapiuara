import { useCallback, useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import {
  CapyButton,
  CapyDatePicker,
  CapyDescriptionList,
  CapyField,
  CapyFileUpload,
  CapyIconButton,
  CapyInput,
  CapyNumberStepper,
  CapySegmented,
  CapySelect,
  CapySplitModal,
  CapySwitch,
  CapyTextarea,
  CapyWizard,
  capyLoading,
  capyToast,
  type CapySelectOption
} from "@capy/ui";
import {
  ALUMNOS,
  AREAS,
  CARRERAS,
  MATERIAS,
  MOTIVOS_CERT,
  TIPOS,
  TIPOS_LICENCIA,
  TIPO_IDS,
  TRAMITES_NOW,
  alumnoLabel,
  buscarAlumnos,
  estadoDef,
  fmtDate,
  type Alumno,
  type Area,
  type DatosTramite,
  type MateriaEquiv,
  type TipoId,
  type Tramite
} from "../../mock/tramites";
import { addAdjunto, createTramite, mockDelay } from "./store";

const opts = (list: readonly string[]): CapySelectOption[] => list.map((v) => ({ value: v, label: v }));
const AREA_OPTIONS = opts(AREAS);
const CARRERA_OPTIONS = opts(CARRERAS);
const MOTIVO_OPTIONS = opts(MOTIVOS_CERT);
const LICENCIA_OPTIONS = opts(TIPOS_LICENCIA);
const MATERIA_OPTIONS = opts(MATERIAS);

/** Opciones iniciales del select async (antes de tipear). */
const ALUMNO_INICIALES: CapySelectOption<Alumno>[] = ALUMNOS.slice(0, 5).map((a) => ({
  value: a.numero,
  label: `${alumnoLabel(a)} · N.º ${a.numero}`,
  data: a
}));

type Form = {
  alumno: Alumno | null;
  carrera: string | null;
  motivo: string | null;
  destinatario: string;
  copias: number;
  observaciones: string;
  institucion: string;
  carreraOrigen: string;
  materias: MateriaEquiv[];
  docente: string;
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
  alumno: null,
  carrera: null,
  motivo: null,
  destinatario: "",
  copias: 1,
  observaciones: "",
  institucion: "",
  carreraOrigen: "",
  materias: [{ nombre: "", nota: 7, anio: 2025, cargaHoraria: 64 }],
  docente: "",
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
    if (!f.alumno) miss.push("alumno");
    if (!f.carrera) miss.push("carrera");
  }
  if (tipo === "CERT" && !f.motivo) miss.push("motivo");
  if (tipo === "EQUIV") {
    if (!f.institucion.trim()) miss.push("institucion");
    if (f.materias.some((m) => !m.nombre.trim())) miss.push("materias");
  }
  if (tipo === "LIC") {
    if (!f.docente.trim()) miss.push("docente");
    if (!f.tipoLicencia) miss.push("tipoLicencia");
    if (!f.desde) miss.push("desde");
    if (!f.hasta || (f.desde && f.hasta < f.desde)) miss.push("hasta");
  }
  if (tipo === "ACTA") {
    if (!f.materia) miss.push("materia");
    if (!f.carrera) miss.push("carrera");
    if (!f.fechaMesa) miss.push("fechaMesa");
  }
  return miss;
};

const datosDe = (tipo: TipoId, f: Form): DatosTramite => {
  const alumno = f.alumno ?? ALUMNOS[0]!;
  switch (tipo) {
    case "CERT":
      return {
        kind: "CERT",
        alumno: { ...alumno, carrera: f.carrera ?? alumno.carrera },
        motivo: f.motivo ?? "Otro",
        destinatario: f.destinatario || "A quien corresponda",
        copias: f.copias,
        observaciones: f.observaciones
      };
    case "EQUIV":
      return {
        kind: "EQUIV",
        alumno: { ...alumno, carrera: f.carrera ?? alumno.carrera },
        institucionOrigen: f.institucion,
        carreraOrigen: f.carreraOrigen,
        materias: f.materias
      };
    case "LIC":
      return {
        kind: "LIC",
        docente: f.docente,
        legajo: "—",
        tipoLicencia: f.tipoLicencia ?? "Razones particulares",
        desde: f.desde ?? TRAMITES_NOW,
        hasta: f.hasta ?? TRAMITES_NOW,
        conGoce: f.conGoce,
        motivo: f.motivoLic
      };
    case "ACTA":
      return {
        kind: "ACTA",
        materia: f.materia ?? "",
        carrera: f.carrera ?? "",
        llamado: `${f.llamado}º llamado · Turno octubre`,
        fechaMesa: f.fechaMesa ?? TRAMITES_NOW,
        inscriptos: 0,
        docente: f.docente || "A designar"
      };
  }
};

const asuntoSugerido = (tipo: TipoId, f: Form): string => {
  if ((tipo === "CERT" || tipo === "EQUIV") && f.alumno)
    return `${tipo === "CERT" ? "Certificado de alumno regular" : "Equivalencias"} · ${alumnoLabel(f.alumno)}`;
  if (tipo === "LIC" && f.docente)
    return `Licencia${f.tipoLicencia ? ` por ${f.tipoLicencia.toLowerCase()}` : ""} · ${f.docente}`;
  if (tipo === "ACTA" && f.materia) return `Acta ${f.materia} · ${f.llamado}º llamado`;
  return TIPOS[tipo].nombre;
};

type Props = {
  open: boolean;
  onClose: () => void;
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

  const loadAlumnos = useCallback(
    async (query: string, { signal }: { signal: AbortSignal }) =>
      (await buscarAlumnos(query, signal)).map((a) => ({
        value: a.numero,
        label: `${alumnoLabel(a)} · N.º ${a.numero}`,
        data: a
      })),
    []
  );

  const tiposVisibles = useMemo(() => {
    const needle = buscarTipo.trim().toLowerCase();
    return TIPO_IDS.filter((id) => !needle || `${TIPOS[id].nombre} ${id}`.toLowerCase().includes(needle));
  }, [buscarTipo]);

  const miss = tipo ? faltantes(tipo, f) : [];
  const err = (key: string) => (intentado[1] && miss.includes(key) ? ({ status: "err" } as const) : {});
  const errArea = intentado[2] && !f.area ? ({ status: "err" } as const) : {};

  const alumnoValue = f.alumno?.numero ?? null;
  const alumnoField = (
    <CapyField label="Alumno" required help="Busca por apellido, DNI o N.º de alumno" {...err("alumno")}>
      <CapySelect<Alumno>
        options={ALUMNO_INICIALES}
        loadOptions={loadAlumnos}
        value={alumnoValue}
        onChange={(v) => {
          const a = ALUMNOS.find((x) => x.numero === v) ?? null;
          set({ alumno: a, carrera: a?.carrera ?? null });
        }}
        clearable
        placeholder="Escribe para buscar…"
      />
    </CapyField>
  );

  const carreraField = (
    <CapyField label="Carrera" required {...err("carrera")}>
      <CapySelect
        options={CARRERA_OPTIONS}
        value={f.carrera}
        onChange={(v) => set({ carrera: v })}
        searchable
      />
    </CapyField>
  );

  const formFor = (t: TipoId) => {
    switch (t) {
      case "CERT":
        return (
          <div className="trm-form">
            {alumnoField}
            {f.alumno && (
              <CapyDescriptionList
                className="trm-form__wide"
                columns={3}
                items={[
                  { label: "N.º de alumno", value: f.alumno.numero },
                  { label: "DNI", value: f.alumno.dni },
                  { label: "Apellido y nombre", value: alumnoLabel(f.alumno) }
                ]}
              />
            )}
            {carreraField}
            <CapyField label="Motivo" required {...err("motivo")}>
              <CapySelect options={MOTIVO_OPTIONS} value={f.motivo} onChange={(v) => set({ motivo: v })} />
            </CapyField>
            <CapyInput
              label="Destinatario"
              placeholder="A quien corresponda"
              value={f.destinatario}
              onChange={(e) => set({ destinatario: e.target.value })}
            />
            <CapyNumberStepper
              label="Copias"
              min={1}
              max={5}
              value={f.copias}
              onChange={(copias) => set({ copias })}
            />
            <CapyTextarea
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
            {alumnoField}
            {carreraField}
            <CapyInput
              label="Institución de origen"
              required
              value={f.institucion}
              onChange={(e) => set({ institucion: e.target.value })}
              {...err("institucion")}
            />
            <CapyInput
              label="Carrera de origen"
              value={f.carreraOrigen}
              onChange={(e) => set({ carreraOrigen: e.target.value })}
            />
            <fieldset className="trm-form__wide trm-materias">
              <legend className="capy-strong">Materias aprobadas</legend>
              {f.materias.map((m, i) => {
                const upd = (patch: Partial<MateriaEquiv>) =>
                  set({ materias: f.materias.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="trm-materias__row">
                    <CapyInput
                      aria-label={`Materia ${i + 1}`}
                      placeholder="Nombre de la materia"
                      value={m.nombre}
                      onChange={(e) => upd({ nombre: e.target.value })}
                      {...(intentado[1] && !m.nombre.trim() ? { status: "err" as const } : {})}
                    />
                    <CapyNumberStepper
                      aria-label={`Nota de la materia ${i + 1}`}
                      min={4}
                      max={10}
                      value={m.nota}
                      onChange={(nota) => upd({ nota })}
                    />
                    <CapyInput
                      aria-label={`Año de la materia ${i + 1}`}
                      type="number"
                      num
                      min={1990}
                      max={2026}
                      value={m.anio}
                      onChange={(e) => upd({ anio: Number(e.target.value) })}
                    />
                    <CapyInput
                      aria-label={`Carga horaria de la materia ${i + 1}`}
                      type="number"
                      num
                      suffix="h"
                      value={m.cargaHoraria}
                      onChange={(e) => upd({ cargaHoraria: Number(e.target.value) })}
                    />
                    <CapyIconButton
                      aria-label={`Quitar materia ${i + 1}`}
                      icon={<Trash2 size={15} />}
                      disabled={f.materias.length === 1}
                      onClick={() => set({ materias: f.materias.filter((_, j) => j !== i) })}
                    />
                  </div>
                );
              })}
              <CapyButton
                size="sm"
                variant="tonal-primary"
                icon={<Plus size={14} />}
                onClick={() => set({ materias: [...f.materias, { ...EMPTY.materias[0]! }] })}
              >
                Agregar materia
              </CapyButton>
            </fieldset>
          </div>
        );
      case "LIC":
        return (
          <div className="trm-form">
            <CapyInput
              label="Docente"
              required
              placeholder="Apellido y nombre"
              value={f.docente}
              onChange={(e) => set({ docente: e.target.value })}
              {...err("docente")}
            />
            <CapyField label="Tipo de licencia" required {...err("tipoLicencia")}>
              <CapySelect
                options={LICENCIA_OPTIONS}
                value={f.tipoLicencia}
                onChange={(v) => set({ tipoLicencia: v })}
              />
            </CapyField>
            <CapyField label="Desde" required {...err("desde")}>
              <CapyDatePicker value={f.desde} onChange={(desde) => set({ desde })} />
            </CapyField>
            <CapyField
              label="Hasta"
              required
              help={f.desde && f.hasta && f.hasta < f.desde ? "Tiene que ser posterior a «Desde»" : undefined}
              {...err("hasta")}
            >
              <CapyDatePicker value={f.hasta} onChange={(hasta) => set({ hasta })} />
            </CapyField>
            <label className="trm-switch trm-form__wide">
              <CapySwitch checked={f.conGoce} onChange={(e) => set({ conGoce: e.target.checked })} />
              Con goce de haberes
            </label>
            <CapyTextarea
              fieldClassName="trm-form__wide"
              label="Motivo"
              autosize
              value={f.motivoLic}
              onChange={(e) => set({ motivoLic: e.target.value })}
            />
          </div>
        );
      case "ACTA":
        return (
          <div className="trm-form">
            <CapyField label="Materia" required {...err("materia")}>
              <CapySelect
                options={MATERIA_OPTIONS}
                value={f.materia}
                onChange={(v) => set({ materia: v })}
                searchable
              />
            </CapyField>
            {carreraField}
            <CapyField label="Llamado">
              <CapySegmented<"1" | "2">
                items={[
                  { id: "1", label: "1º llamado" },
                  { id: "2", label: "2º llamado" }
                ]}
                value={f.llamado}
                onChange={(llamado) => set({ llamado })}
              />
            </CapyField>
            <CapyField label="Fecha de la mesa" required {...err("fechaMesa")}>
              <CapyDatePicker
                mode="datetime"
                value={f.fechaMesa}
                onChange={(fechaMesa) => set({ fechaMesa })}
              />
            </CapyField>
            <CapyInput
              label="Docente a cargo"
              value={f.docente}
              onChange={(e) => set({ docente: e.target.value })}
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
        <div className="trm-types">
          <CapyInput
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
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`trm-type${on ? " trm-type--on" : ""}`}
                  onClick={() => {
                    if (tipo !== id) set({ asunto: "" });
                    setTipo(id);
                  }}
                >
                  <span className="trm-type__name">{def.nombre}</span>
                  <span className="capy-muted">{def.descripcion}</span>
                  <span className="trm-type__meta">
                    {def.categoria} · {def.estados.length} estados
                  </span>
                </button>
              );
            })}
            {!tiposVisibles.length && <p className="capy-muted">Ningún tipo coincide con la búsqueda.</p>}
          </div>
          {intentado[0] && !tipo && (
            <p className="trm-error" role="alert">
              Elige un tipo de trámite para continuar.
            </p>
          )}
        </div>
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
          <CapyField
            label="Área de destino"
            required
            help="La primera área que recibe el trámite"
            {...errArea}
          >
            <CapySelect
              options={AREA_OPTIONS}
              value={f.area}
              onChange={(v) => set({ area: (v as Area | null) ?? null })}
            />
          </CapyField>
          <CapyInput
            label="Asunto"
            help="Es el título que todos ven en el listado"
            value={f.asunto || (tipo ? asuntoSugerido(tipo, f) : "")}
            onChange={(e) => set({ asunto: e.target.value })}
          />
          <CapyField label="Adjuntos (opcional)" className="trm-form__wide">
            <CapyFileUpload
              multiple
              accept=".pdf,.png,.jpg,.txt"
              hint="PDF, imagen o texto · hasta 10 MB"
              onChange={(archivos) => set({ archivos })}
            />
          </CapyField>
        </div>
      )
    }
  ];

  const finish = async () => {
    if (!tipo || !f.area) return;
    const area = f.area;
    const asunto = f.asunto.trim() || asuntoSugerido(tipo, f);
    await capyLoading.run(mockDelay(900), "Creando trámite…");
    const t = createTramite({ tipo, asunto, area, datos: datosDe(tipo, f) });
    f.archivos.forEach((file) => addAdjunto(t.id, file, "Otro"));
    capyToast.success(`Se creó ${t.numero}`);
    close();
    onCreated(t);
  };

  const def = tipo ? TIPOS[tipo] : null;

  return (
    <CapySplitModal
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
          <div className="trm-aside">
            <p className="capy-muted">{def.descripcion}</p>
            <ol className="trm-steps">
              {def.camino.map((s, i) => {
                const e = estadoDef(def.id, s);
                return (
                  <li key={s} className={`trm-step${i === 0 ? " trm-step--current" : ""}`}>
                    <span className="trm-step__dot" aria-hidden />
                    <span className="trm-step__body">
                      <span className="capy-strong">{e.label}</span>
                      <span className="capy-muted">
                        {e.area}
                        {e.plazoDias !== undefined ? ` · ${e.plazoDias} días` : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
            {f.desde && f.hasta && tipo === "LIC" && (
              <p className="capy-muted">
                Del {fmtDate(f.desde)} al {fmtDate(f.hasta)}
              </p>
            )}
          </div>
        ) : null
      }}
    >
      <CapyWizard
        steps={steps}
        step={step}
        onStepChange={setStep}
        onCancel={close}
        onFinish={() => void finish()}
        finishLabel="Crear trámite"
      />
    </CapySplitModal>
  );
};
