import { useMemo, useState } from "react";
import {
  KapiAlert,
  KapiBreadcrumb,
  KapiCard,
  KapiCheckbox,
  KapiCluster,
  KapiCuitInput,
  KapiCurrencyInput,
  KapiDescriptionList,
  KapiDniInput,
  KapiField,
  KapiGrid,
  KapiInput,
  KapiPageHeader,
  KapiRadio,
  KapiSelect,
  KapiTagInput,
  KapiUnsavedBar,
  KapiWizard,
  kapiToast,
  type KapiWizardStep
} from "@kapiuara/ui";
import {
  CARRERAS,
  DOCUMENTACION,
  documentoDisponible,
  MODALIDADES,
  getCarrera,
  matricula,
  type Modalidad
} from "../mock/inscripcion";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import "./screens.css";

type Form = {
  dni: string;
  cuit: string;
  nombre: string;
  apellido: string;
  email: string;
  carrera: string;
  sede: string;
  modalidad: Modalidad;
  turno: string;
  beca: boolean;
  aporte: number | null;
  documentos: string[];
  estudios: string[];
  condiciones: boolean;
};

const VACIO: Form = {
  dni: "",
  cuit: "",
  nombre: "",
  apellido: "",
  email: "",
  carrera: "",
  sede: "",
  modalidad: "Presencial",
  turno: "",
  beca: false,
  aporte: null,
  documentos: [],
  estudios: [],
  condiciones: false
};

const moneda = (n: number): string =>
  n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

/** Pantalla de inscripción de un aspirante: un formulario largo partido en pasos. */
export const InscripcionView = ({ ctx }: { ctx: ScreenCtx }) => {
  const [form, setForm] = useState<Form>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviada, setEnviada] = useState(false);
  const [comprobando, setComprobando] = useState(false);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrores((e) => (e[key] ? { ...e, [key]: "" } : e));
  };

  const carrera = getCarrera(form.carrera);
  const sucia = useMemo(() => JSON.stringify(form) !== JSON.stringify(VACIO), [form]);

  /* La validación vive acá y no en el wizard: `validate` sólo dice sí o no, así que el paso
     guarda sus propios mensajes antes de devolver false. Sin eso el botón no haría nada y el
     aspirante no sabría por qué. */
  /* Asíncrono a propósito: lo local se chequea acá mismo, pero "¿este documento ya está
     inscripto?" sólo lo sabe el servidor. Mientras espera, el wizard deja los botones ocupados. */
  const validarIdentidad = async (): Promise<boolean> => {
    const e: Record<string, string> = {};
    if (form.dni.replace(/\D/g, "").length < 7) e.dni = "Son 7 u 8 dígitos.";
    if (!form.nombre.trim()) e.nombre = "Obligatorio.";
    if (!form.apellido.trim()) e.apellido = "Obligatorio.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Revisá el correo.";
    if (Object.keys(e).length > 0) {
      setErrores(e);
      return false;
    }
    setComprobando(true);
    try {
      if (!(await documentoDisponible(form.dni))) {
        setErrores({ dni: "Ese documento ya tiene una inscripción abierta." });
        return false;
      }
    } finally {
      setComprobando(false);
    }
    setErrores({});
    return true;
  };

  const validarCarrera = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.carrera) e.carrera = "Elegí una carrera.";
    if (!form.sede) e.sede = "Elegí una sede.";
    if (!form.turno) e.turno = "Elegí un turno.";
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const validarCondiciones = (): boolean => {
    const ok = form.condiciones;
    setErrores(ok ? {} : { condiciones: "Hay que aceptar las condiciones para enviar." });
    return ok;
  };

  const campo = (key: keyof Form) => (errores[key] ? { status: "err" as const, help: errores[key] } : {});

  const pasos: KapiWizardStep[] = [
    {
      title: "Identidad",
      desc: "Quién se inscribe",
      validate: validarIdentidad,
      content: (
        <KapiGrid min={240} gap="4">
          <KapiField
            label="Documento"
            help={
              comprobando
                ? "Comprobando contra el padrón…"
                : "Probá con 30111222: el chequeo contra el servidor lo rechaza."
            }
            {...(comprobando ? { status: "pending" as const } : campo("dni"))}
          >
            <KapiDniInput value={form.dni} onValueChange={(v) => set("dni", v)} />
          </KapiField>
          <KapiField label="CUIT / CUIL" help="Opcional: si no lo tenés, lo completa la secretaría.">
            <KapiCuitInput value={form.cuit} onValueChange={(v) => set("cuit", v)} />
          </KapiField>
          <KapiField label="Nombre" {...campo("nombre")}>
            <KapiInput
              value={form.nombre}
              onChange={(e) => set("nombre", e.currentTarget.value)}
              placeholder="Camila"
            />
          </KapiField>
          <KapiField label="Apellido" {...campo("apellido")}>
            <KapiInput
              value={form.apellido}
              onChange={(e) => set("apellido", e.currentTarget.value)}
              placeholder="Ferreira"
            />
          </KapiField>
          <KapiField label="Correo" {...campo("email")}>
            <KapiInput
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.currentTarget.value)}
              placeholder="camila@example.com"
            />
          </KapiField>
        </KapiGrid>
      )
    },
    {
      title: "Carrera",
      desc: "Qué va a estudiar",
      validate: validarCarrera,
      content: (
        <div className="kapi-stack">
          <KapiGrid min={240} gap="4">
            <KapiField label="Carrera" {...campo("carrera")}>
              <KapiSelect
                value={form.carrera || null}
                onChange={(v) => {
                  set("carrera", v ?? "");
                  set("sede", "");
                  set("turno", "");
                }}
                options={CARRERAS.map((c) => ({ value: c.id, label: c.nombre }))}
                placeholder="Elegí una carrera…"
              />
            </KapiField>
            <KapiField
              label="Sede"
              help={carrera ? undefined : "Primero elegí la carrera."}
              {...campo("sede")}
            >
              <KapiSelect
                value={form.sede || null}
                onChange={(v) => set("sede", v ?? "")}
                options={(carrera?.sedes ?? []).map((s) => ({ value: s, label: s }))}
                disabled={!carrera}
              />
            </KapiField>
            <KapiField label="Turno" {...campo("turno")}>
              <KapiSelect
                value={form.turno || null}
                onChange={(v) => set("turno", v ?? "")}
                options={(carrera?.turnos ?? []).map((t) => ({ value: t, label: t }))}
                disabled={!carrera}
              />
            </KapiField>
          </KapiGrid>

          <fieldset className="demo-insc__fieldset">
            <legend className="kapi-strong">Modalidad</legend>
            <KapiCluster gap="4" wrap>
              {MODALIDADES.map((m) => (
                <KapiRadio
                  key={m}
                  name="modalidad"
                  label={m}
                  checked={form.modalidad === m}
                  onChange={() => set("modalidad", m)}
                />
              ))}
            </KapiCluster>
          </fieldset>

          {carrera && (
            <KapiAlert variant="info" title={`Arancel de ${carrera.nombre}`}>
              {moneda(carrera.arancel)} por mes · matrícula {moneda(matricula(carrera))}.
            </KapiAlert>
          )}
        </div>
      )
    },
    {
      title: "Documentación",
      desc: "Qué trae y qué paga",
      content: (
        <div className="kapi-stack">
          <fieldset className="demo-insc__fieldset">
            <legend className="kapi-strong">Documentación que ya tenés</legend>
            <p className="kapi-muted demo-doc">Lo que falte se entrega en secretaría.</p>
            <div className="demo-insc__checks">
              {DOCUMENTACION.map((doc) => (
                <KapiCheckbox
                  key={doc}
                  label={doc}
                  checked={form.documentos.includes(doc)}
                  onChange={(e) =>
                    set(
                      "documentos",
                      e.currentTarget.checked
                        ? [...form.documentos, doc]
                        : form.documentos.filter((d) => d !== doc)
                    )
                  }
                />
              ))}
            </div>
          </fieldset>

          <KapiField label="Otros estudios o certificaciones" help="Lista abierta: escribí y presioná Enter.">
            <KapiTagInput
              value={form.estudios}
              onChange={(v) => set("estudios", v)}
              placeholder="Inglés B2, programación…"
            />
          </KapiField>

          <KapiCheckbox
            label="Solicito beca o ayuda económica"
            checked={form.beca}
            onChange={(e) => set("beca", e.currentTarget.checked)}
          />

          {form.beca && (
            <KapiField
              label="Aporte mensual que podés afrontar"
              help="Es una estimación; la evalúa Bienestar Estudiantil."
            >
              <KapiCurrencyInput value={form.aporte} onValueChange={(v) => set("aporte", v)} />
            </KapiField>
          )}
        </div>
      )
    },
    {
      title: "Confirmación",
      desc: "Revisá antes de enviar",
      validate: validarCondiciones,
      content: (
        <div className="kapi-stack">
          <KapiDescriptionList
            items={[
              { label: "Aspirante", value: `${form.nombre} ${form.apellido}`.trim() || "—" },
              { label: "Documento", value: form.dni || "—" },
              { label: "Correo", value: form.email || "—" },
              { label: "Carrera", value: carrera?.nombre ?? "—" },
              { label: "Sede y turno", value: [form.sede, form.turno].filter(Boolean).join(" · ") || "—" },
              { label: "Modalidad", value: form.modalidad },
              {
                label: "Documentación",
                value: form.documentos.length ? form.documentos.join(", ") : "Nada todavía"
              },
              {
                label: "Otros estudios",
                value: form.estudios.length ? form.estudios.join(", ") : "—"
              },
              {
                label: "Beca",
                value: form.beca
                  ? `Solicitada · aporte ${form.aporte === null ? "sin indicar" : moneda(form.aporte)}`
                  : "No solicita"
              }
            ]}
          />
          <KapiCheckbox
            label="Declaro que los datos son correctos y acepto las condiciones de inscripción"
            checked={form.condiciones}
            onChange={(e) => set("condiciones", e.currentTarget.checked)}
            invalid={Boolean(errores.condiciones)}
          />
          {errores.condiciones && (
            <KapiAlert variant="danger" title="Falta un paso">
              {errores.condiciones}
            </KapiAlert>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="kapi-stack">
      <KapiBreadcrumb
        items={[
          { label: "Inicio", onClick: () => ctx.go(SCREEN_GROUP, "portal") },
          { label: "Inscripciones" },
          { label: "Aspirante" }
        ]}
      />

      <KapiPageHeader
        title="Inscripción de aspirante"
        subtitle="Un formulario largo partido en pasos: cada uno valida lo suyo antes de dejar avanzar."
        actions={<div className="scr__railtoggle">{ctx.demoChrome}</div>}
      />

      {enviada ? (
        <KapiAlert variant="success" title="Inscripción enviada">
          Le llega un correo a {form.email} con el número de trámite. La secretaría revisa la documentación y
          confirma la matrícula.
        </KapiAlert>
      ) : (
        <KapiCard>
          <KapiWizard
            steps={pasos}
            orientation="horizontal"
            finishLabel="Enviar inscripción"
            onCancel={() => ctx.go(SCREEN_GROUP, "portal")}
            onFinish={() => {
              setEnviada(true);
              kapiToast.success("Inscripción enviada");
            }}
          />
        </KapiCard>
      )}

      {sucia && !enviada && (
        <KapiUnsavedBar
          onDiscard={() => {
            setForm(VACIO);
            setErrores({});
          }}
          onSave={() => kapiToast.info("Borrador guardado")}
          saveLabel="Guardar borrador"
          discardLabel="Empezar de nuevo"
        />
      )}
    </div>
  );
};
