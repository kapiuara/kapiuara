import { useMemo, useState } from "react";
import {
  Download,
  FileDown,
  FileText,
  FileUp,
  History,
  MessageSquarePlus,
  Paperclip,
  Share2,
  ShieldCheck,
  Undo2
} from "lucide-react";
import {
  KapiuaraBadge,
  KapiuaraBreadcrumb,
  KapiuaraButton,
  KapiuaraCard,
  KapiuaraInput,
  KapiuaraMenuButton,
  KapiuaraSelect,
  KapiuaraStat,
  KapiuaraTabs,
  KapiuaraUnsavedBar,
  kapiuaraToast,
  useUnsavedGuard,
  type KapiuaraBadgeVariant,
  type KapiuaraMenuItem,
  type KapiuaraSelectOption
} from "@kapiuara/ui";
const act = (name: string) => () => kapiuaraToast.info(name);

const MORE_ACTIONS: KapiuaraMenuItem[] = [
  { label: "Importar planilla", icon: <FileUp size={16} />, onClick: act("Importar planilla") },
  { label: "Traer notas de Campus", icon: <Download size={16} />, onClick: act("Traer notas de Campus") },
  { header: "Acta" },
  { label: "Agregar comentario", icon: <MessageSquarePlus size={16} />, onClick: act("Agregar comentario") },
  { label: "Adjuntar archivo", icon: <Paperclip size={16} />, onClick: act("Adjuntar archivo") },
  { label: "Compartir", icon: <Share2 size={16} />, onClick: act("Compartir") },
  { label: "Ver PDF", icon: <FileText size={16} />, onClick: act("Ver PDF") },
  {
    label: "Descargar planilla (Excel)",
    icon: <FileDown size={16} />,
    onClick: act("Descargar planilla (Excel)")
  },
  { label: "Versiones del acta", icon: <History size={16} />, onClick: act("Versiones del acta") },
  { label: "Verificar firmas", icon: <ShieldCheck size={16} />, onClick: act("Verificar firmas") },
  { sep: true },
  {
    label: "Devolver para corregir",
    icon: <Undo2 size={16} />,
    danger: true,
    onClick: act("Devolver para corregir")
  }
];

// TODO(ensamblado): cuando overlays/data exporten estos nombres, importar todo desde "@kapiuara/ui".
import { KapiuaraTable, type KapiuaraTableColumn } from "../../src/components/data/KapiuaraTable";
import { KapiuaraFilterChips } from "../../src/components/navigation/KapiuaraFilterChips";
import { KapiuaraConfirm } from "../../src/components/overlays/KapiuaraConfirm";
import "./ActaDemo.css";

type Asistencia = "presente" | "ausente" | "ausente-cert";
type Alumno = {
  id: number;
  nombre: string;
  dni: string;
  asistencia: Asistencia;
  escrito: string;
  oral: string;
  /** Nota final como texto editable ("" = sin nota). */
  nota: string;
};

const ASISTENCIA: KapiuaraSelectOption[] = [
  { value: "presente", label: "Presente" },
  { value: "ausente", label: "Ausente" },
  { value: "ausente-cert", label: "Ausente c/cert." }
];

const INICIAL: Alumno[] = [
  {
    id: 1,
    nombre: "Agustina Barrios",
    dni: "5.123.456-7",
    asistencia: "presente",
    escrito: "8",
    oral: "9",
    nota: "9"
  },
  {
    id: 2,
    nombre: "Bruno Cabrera",
    dni: "4.987.321-0",
    asistencia: "presente",
    escrito: "6",
    oral: "7",
    nota: "7"
  },
  {
    id: 3,
    nombre: "Camila Duarte",
    dni: "5.402.118-3",
    asistencia: "presente",
    escrito: "2",
    oral: "4",
    nota: "2"
  },
  {
    id: 4,
    nombre: "Diego Estévez",
    dni: "4.756.904-1",
    asistencia: "ausente",
    escrito: "",
    oral: "",
    nota: ""
  },
  {
    id: 5,
    nombre: "Emilia Ferreira",
    dni: "5.288.745-9",
    asistencia: "presente",
    escrito: "10",
    oral: "11",
    nota: "11"
  },
  {
    id: 6,
    nombre: "Facundo Giménez",
    dni: "4.611.230-5",
    asistencia: "presente",
    escrito: "3",
    oral: "3",
    nota: "3"
  },
  {
    id: 7,
    nombre: "Guadalupe Hernández",
    dni: "5.337.092-6",
    asistencia: "ausente-cert",
    escrito: "",
    oral: "",
    nota: ""
  },
  {
    id: 8,
    nombre: "Ignacio Techera",
    dni: "4.845.671-2",
    asistencia: "presente",
    escrito: "5",
    oral: "6",
    nota: "5"
  },
  {
    id: 9,
    nombre: "Julieta Izquierdo",
    dni: "5.510.883-4",
    asistencia: "presente",
    escrito: "1",
    oral: "2",
    nota: "1"
  },
  {
    id: 10,
    nombre: "Lautaro Montero",
    dni: "4.903.557-8",
    asistencia: "presente",
    escrito: "9",
    oral: "9",
    nota: "9"
  },
  {
    id: 11,
    nombre: "Martina Núñez",
    dni: "5.074.219-0",
    asistencia: "presente",
    escrito: "4",
    oral: "5",
    nota: "4"
  },
  {
    id: 12,
    nombre: "Nicolás Olivera",
    dni: "4.692.806-3",
    asistencia: "ausente",
    escrito: "",
    oral: "",
    nota: ""
  }
];

const NOTA_MIN_APROBADO = 3;
const NOTA_MAX = 12;

type Resultado = { label: string; variant: KapiuaraBadgeVariant };

/** Resultado derivado de asistencia + nota final. */
const resultadoDe = (a: Pick<Alumno, "asistencia" | "nota">): Resultado => {
  if (a.asistencia !== "presente") return { label: "Ausente", variant: "neutral" };
  if (a.nota.trim() === "") return { label: "Sin nota", variant: "info" };
  return Number(a.nota) >= NOTA_MIN_APROBADO
    ? { label: "Aprobado", variant: "success" }
    : { label: "Aplazado", variant: "danger" };
};

const TABS = [
  { id: "alumnos", label: "Alumnos y notas" },
  { id: "firmas", label: "Firmas" },
  { id: "adjuntos", label: "Adjuntos" },
  { id: "versiones", label: "Versiones" },
  { id: "actividad", label: "Actividad" },
  { id: "config", label: "Configuración" }
];

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "Aprobado", label: "Aprobados" },
  { id: "Aplazado", label: "Aplazados" },
  { id: "Ausente", label: "Ausentes" }
] as const;

const PASOS = ["Abierto", "Cerrado", "Controlado", "Validado"];

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="acta__fact">
    <span>{label}</span>
    <span className="kapiuara-strong">{value}</span>
  </div>
);

/** Pantalla "Acta de trámite" con guard de cambios sin guardar. */
export const ActaDemo = () => {
  const [alumnos, setAlumnos] = useState<Alumno[]>(INICIAL);
  const [tab, setTab] = useState("alumnos");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("todos");
  const [saving, setSaving] = useState(false);
  // Línea base contra la que se mide "cambiado"; "Firmar y guardar" la reemplaza.
  const [base, setBase] = useState<Alumno[]>(INICIAL);

  const changedCount = useMemo(
    () => alumnos.filter((a, i) => a.nota !== base[i]!.nota || a.asistencia !== base[i]!.asistencia).length,
    [alumnos, base]
  );
  const dirty = changedCount > 0;
  const guard = useUnsavedGuard(dirty);

  const patch = (id: number, p: Partial<Alumno>) =>
    setAlumnos((prev) => prev.map((a) => (a.id === id ? { ...a, ...p } : a)));

  const reset = () => setAlumnos(base);

  const save = () => {
    setSaving(true);
    window.setTimeout(() => {
      setBase(alumnos);
      setSaving(false);
      kapiuaraToast.success("Acta firmada y guardada");
    }, 600);
  };

  // Navegación protegida: sólo avanza si no hay cambios o el usuario elige descartar.
  const goTab = async (id: string) => {
    if (id === tab) return;
    if (!(await guard.confirmLeave())) return;
    setAlumnos(base);
    setTab(id);
  };
  const volver = async () => {
    if (!(await guard.confirmLeave())) return;
    setAlumnos(base);
    kapiuaraToast.info("Volverías al listado de actas");
  };

  // Contadores en vivo por resultado (sobre todos los alumnos, sin búsqueda).
  const conteo = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of alumnos) {
      const l = resultadoDe(a).label;
      c[l] = (c[l] ?? 0) + 1;
    }
    return c;
  }, [alumnos]);

  const visibles = alumnos.filter((a) => {
    const q = busqueda.trim().toLowerCase();
    if (q && !a.nombre.toLowerCase().includes(q) && !a.dni.includes(q)) return false;
    return filtro === "todos" || resultadoDe(a).label === filtro;
  });

  const columns: KapiuaraTableColumn<Alumno>[] = [
    { key: "id", label: "#", width: 44 },
    {
      key: "nombre",
      label: "Alumno",
      flex: true,
      render: (a) => (
        <div>
          <div className="kapiuara-strong">{a.nombre}</div>
          <div className="kapiuara-muted">DNI {a.dni}</div>
        </div>
      )
    },
    {
      key: "asistencia",
      label: "Asistencia",
      width: 190,
      render: (a) => (
        <div className="acta__sel">
          <KapiuaraSelect
            size="sm"
            aria-label={`Asistencia de ${a.nombre}`}
            options={ASISTENCIA}
            value={a.asistencia}
            searchable={false}
            onChange={(v) => {
              if (v === null) return;
              patch(a.id, { asistencia: v, ...(v === "presente" ? {} : { nota: "" }) });
            }}
          />
        </div>
      )
    },
    { key: "escrito", label: "Escrito", width: 72, align: "center", render: (a) => a.escrito || "—" },
    { key: "oral", label: "Oral", width: 72, align: "center", render: (a) => a.oral || "—" },
    {
      key: "nota",
      label: "Nota final",
      width: 110,
      render: (a) => (
        <div className="acta__nota">
          <KapiuaraInput
            size="sm"
            num
            inputMode="numeric"
            aria-label={`Nota final de ${a.nombre}`}
            value={a.nota}
            disabled={a.asistencia !== "presente"}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 2);
              if (v === "" || Number(v) <= NOTA_MAX) patch(a.id, { nota: v });
            }}
          />
        </div>
      )
    },
    {
      key: "resultado",
      label: "Resultado",
      width: 120,
      render: (a) => {
        const r = resultadoDe(a);
        return (
          <KapiuaraBadge variant={r.variant} dot>
            {r.label}
          </KapiuaraBadge>
        );
      }
    }
  ];

  return (
    <div className="kapiuara-stack acta">
      <div className="acta__head">
        <KapiuaraBreadcrumb
          items={[{ label: "Actas", onClick: () => void volver() }, { label: "ACTA-2026-000338" }]}
        />
        <div className="acta__titlerow">
          <h1 className="acta__title">Derecho Procesal II</h1>
          <KapiuaraBadge variant="success" dot>
            Abierto
          </KapiuaraBadge>
          <KapiuaraBadge variant="neutral" size="sm">
            v1 · original
          </KapiuaraBadge>
        </div>
        <div className="acta__meta">
          <span>Mesa 02/12/2026 · 18:30 · Abogacía · Sede Central</span>
          <span>
            Tu rol: <b>Superadmin</b>
          </span>
        </div>
      </div>

      <KapiuaraTabs
        aria-label="Secciones del acta"
        tabs={TABS}
        value={tab}
        onChange={(id) => void goTab(id)}
      />

      <div className="acta__layout">
        <div className="acta__main">
          {tab === "alumnos" ? (
            <>
              <div className="kapiuara-statgrid">
                <KapiuaraStat label="Inscriptos" value={72} />
                <KapiuaraStat label="Presentes" value={57} />
                <KapiuaraStat label="Sin examen" value={10} />
                <KapiuaraStat label="Anulados" value={3} />
                <KapiuaraStat label="Aprobados" value={35} tone="success" />
                <KapiuaraStat label="Aplazados" value={22} tone="danger" />
              </div>

              <div className="acta__toolbar">
                <div className="acta__search">
                  <KapiuaraInput
                    placeholder="Buscar por nombre o DNI"
                    aria-label="Buscar alumno"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
                <KapiuaraFilterChips
                  aria-label="Filtrar por resultado"
                  size="sm"
                  value={filtro}
                  onChange={(id) => setFiltro(id as (typeof FILTROS)[number]["id"])}
                  items={FILTROS.map((f) => ({
                    id: f.id,
                    label: f.label,
                    count: f.id === "todos" ? alumnos.length : (conteo[f.id] ?? 0),
                    tone: f.id === "Aprobado" ? "success" : f.id === "Aplazado" ? "danger" : "neutral"
                  }))}
                />
              </div>

              <KapiuaraTable columns={columns} rows={visibles} />
            </>
          ) : (
            <KapiuaraCard>
              <div className="acta__placeholder">
                {TABS.find((t) => t.id === tab)?.label}: contenido de ejemplo, sin implementar en esta demo.
              </div>
            </KapiuaraCard>
          )}
        </div>

        <aside className="acta__side">
          <KapiuaraCard title="Siguiente paso">
            <div className="kapiuara-stack">
              <KapiuaraButton variant="primary" onClick={() => kapiuaraToast.info("Cerrar y firmar")}>
                Cerrar y firmar
              </KapiuaraButton>
              <div className="acta__actions">
                <KapiuaraButton onClick={() => kapiuaraToast.info("Abriendo PDF…")}>Ver PDF</KapiuaraButton>
                <KapiuaraMenuButton label="Más" variant="ghost" items={MORE_ACTIONS} />
              </div>
              <div className="acta__facts">
                <Fact label="Firmas" value="0/3" />
                <Fact label="Tribunal" value="M. Rodríguez, A. Pérez, L. Sosa" />
                <Fact label="Versión" value="v1 · original" />
                <Fact label="Área" value="Abogacía" />
              </div>
            </div>
          </KapiuaraCard>

          <KapiuaraCard>
            <div className="acta__circ">CIRCUITO</div>
            <ol className="acta__steps">
              {PASOS.map((p, i) => (
                <li key={p} className={`acta__step${i === 0 ? " acta__step--active" : ""}`}>
                  <span className="acta__dot" />
                  {p}
                </li>
              ))}
            </ol>
          </KapiuaraCard>
        </aside>
      </div>

      {dirty && (
        <div className="acta__bar">
          <KapiuaraUnsavedBar
            count={changedCount}
            onDiscard={reset}
            onSave={save}
            saving={saving}
            saveLabel="Firmar y guardar"
          />
        </div>
      )}
      <KapiuaraConfirm {...guard.dialogProps} />
    </div>
  );
};

export default ActaDemo;
