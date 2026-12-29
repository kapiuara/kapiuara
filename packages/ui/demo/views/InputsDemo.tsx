import { useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  LayoutGrid,
  List,
  Mail,
  Search,
  Star,
  Trash2
} from "lucide-react";
import { KapiCheckbox } from "../../src/components/inputs/KapiCheckbox";
import { KapiCheckCard } from "../../src/components/inputs/KapiCheckCard";
import { KapiChecklist } from "../../src/components/inputs/KapiChecklist";
import { KapiCalendar } from "../../src/components/inputs/KapiCalendar";
import { KapiDatePicker } from "../../src/components/inputs/KapiDatePicker";
import { KapiDateRangePicker, type KapiDateRange } from "../../src/components/inputs/KapiDateRangePicker";
import { KapiCuitInput, KapiCurrencyInput, KapiDniInput } from "../../src/components/inputs/KapiMaskedInput";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiFileUpload } from "../../src/components/inputs/KapiFileUpload";
import type { KapiFileUploadItem } from "../../src/components/inputs/KapiFileUpload";
import { KapiIconButton } from "../../src/components/inputs/KapiIconButton";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiNumberStepper } from "../../src/components/inputs/KapiNumberStepper";
import { KapiPasswordRequirements } from "../../src/components/inputs/KapiPasswordRequirements";
import {
  passwordDigitRule,
  passwordMinLengthRule,
  passwordSymbolRule,
  passwordUppercaseRule
} from "../../src/components/inputs/passwordRulesLogic";
import { KapiRadio } from "../../src/components/inputs/KapiRadio";
import { KapiRating } from "../../src/components/inputs/KapiRating";
import { KapiSegmented, type KapiSegmentedItem } from "../../src/components/inputs/KapiSegmented";
import { KapiSearchChip } from "../../src/components/inputs/KapiSearchChip";
import { KapiSelect, type KapiSelectOption } from "../../src/components/inputs/KapiSelect";
import { KapiSlider } from "../../src/components/inputs/KapiSlider";
import { KapiSwitch } from "../../src/components/inputs/KapiSwitch";
import { KapiTextarea } from "../../src/components/inputs/KapiTextarea";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import { useHotkey } from "../../src/hooks/useHotkey";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import { FormPatternsDemo } from "./FormPatternsDemo";

/* Reglas fuera del componente: un array nuevo por render vuelve a evaluar sin necesidad. */
const REGLAS_CLAVE = [
  passwordMinLengthRule(8),
  passwordUppercaseRule(),
  passwordDigitRule(),
  passwordSymbolRule()
];

const AGRUPADOS: KapiSelectOption[] = ["Por mes", "Por semana", "Por día"].map((g) => ({
  value: g,
  label: g
}));
/* 5.000 legajos deterministas para el select virtual, con el id numérico tal como vendría de una API. */
const LEGAJOS: KapiSelectOption<unknown, number>[] = Array.from({ length: 5000 }, (_, i) => ({
  value: i + 1,
  label: `Legajo ${String(i + 1).padStart(4, "0")}`
}));

const ESPECIALIDADES: KapiSelectOption[] = [
  { value: "arq", label: "Arquitectura" },
  { value: "med", label: "Operaciones" },
  { value: "inf", label: "Tecnología de la Información" },
  { value: "der", label: "Legales" }
];

type EspecialidadData = { sub: string };
const CARRERAS_RICAS: KapiSelectOption<EspecialidadData>[] = [
  { value: "cont", label: "Administración", data: { sub: "Plan 2019 · Salto · Activo" } },
  { value: "admin", label: "Lic. en Administración", data: { sub: "Plan 2021 · Salto · Activo" } },
  { value: "sist", label: "Tec. de Sistemas", data: { sub: "Plan 2020 · Montevideo · Finalizado" } }
];
/** Disparador cerrado del select rico (`renderValue`): el mismo ícono que las opciones + el nombre. */
const renderEspecialidadValue = (selected: readonly KapiSelectOption<EspecialidadData>[]) => (
  <span className="kapi-optrich__value">
    <GraduationCap size={15} strokeWidth={1.9} aria-hidden="true" />
    {selected[0]?.label}
  </span>
);
const renderEspecialidad = (o: KapiSelectOption<EspecialidadData>) => (
  <div className="kapi-optrich">
    <span className="kapi-optrich__ico">
      <GraduationCap size={17} strokeWidth={1.9} />
    </span>
    <div>
      <div className="kapi-optrich__t">{o.label}</div>
      <div className="kapi-optrich__s">{o.data?.sub}</div>
    </div>
  </div>
);

const CIUDADES = [
  "Artigas",
  "Canelones",
  "Colonia del Sacramento",
  "Durazno",
  "Florida",
  "Maldonado",
  "Melo",
  "Mercedes",
  "Minas",
  "Montevideo",
  "Paysandú",
  "Rivera",
  "Rocha",
  "Salto",
  "San José de Mayo",
  "Tacuarembó",
  "Treinta y Tres"
].map((label) => ({ value: label.toLowerCase().replace(/\s+/g, "-"), label }));

/** Búsqueda falsa contra el servidor: tarda ~400 ms y respeta la cancelación. */
const buscarCiudades = (query: string, { signal }: { signal: AbortSignal }) =>
  new Promise<KapiSelectOption[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      const q = query.trim().toLowerCase();
      resolve(CIUDADES.filter((c) => c.label.toLowerCase().includes(q)).slice(0, 8));
    }, 400);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Cancelado", "AbortError"));
    });
  });

const PLANES = [
  { id: "mensual", nombre: "Pago mensual", sub: "Diez cuotas de marzo a diciembre" },
  { id: "anual", nombre: "Pago anual", sub: "Un solo pago con 10% de descuento" }
];

const AREAS = [
  { id: "rrhh", label: "Recursos Humanos" },
  { id: "liq", label: "Liquidación de haberes" },
  { id: "leg", label: "Legajos" },
  { id: "lic", label: "Licencias", description: "Incluye licencias por convenio" },
  { id: "asi", label: "Asistencia" },
  { id: "cap", label: "Capacitación" },
  { id: "arch", label: "Archivo histórico", disabled: true },
  { id: "mesa", label: "Mesa de entradas" },
  { id: "comp", label: "Compras" }
];

const BOX_OPTS = [
  { id: "mat", nombre: "Inscripción a materias", sub: "Primer cuatrimestre" },
  { id: "exa", nombre: "Inscripción a evaluaciones", sub: "Evaluación de diciembre" },
  { id: "bec", nombre: "Solicitud de beca", sub: "Requiere documentación" }
];

type Estado = "todos" | "activos" | "pendientes" | "baja";
const ESTADOS: KapiSegmentedItem<Estado>[] = [
  { id: "todos", label: "Todos", count: 128 },
  { id: "activos", label: "Activos", count: 96, activeTone: "success" },
  { id: "pendientes", label: "Pendientes", count: 24, activeTone: "warning" },
  { id: "baja", label: "Baja", count: 8, activeTone: "danger" }
];

// `tone` frente a `color`: el tono se ve siempre, el color sólo cuando la opción está activa.
type Tramite = "todos" | "analisis" | "demorados";
const TRAMITES: KapiSegmentedItem<Tramite>[] = [
  { id: "todos", label: "Todos", count: 312 },
  { id: "analisis", label: "En análisis", count: 57, tone: "info" },
  { id: "demorados", label: "Demorados", count: 41, tone: "danger" }
];

type Vista = "lista" | "grilla" | "favoritos";
const VISTAS: KapiSegmentedItem<Vista>[] = [
  { id: "lista", label: "Lista", icon: <List size={15} strokeWidth={2} /> },
  { id: "grilla", label: "Grilla", icon: <LayoutGrid size={15} strokeWidth={2} /> },
  { id: "favoritos", label: "Favoritos", icon: <Star size={15} strokeWidth={2} /> }
];

const TABS: KapiTabItem[] = [
  { id: "texto", label: "Texto" },
  { id: "selects", label: "Selects y fechas" },
  { id: "opciones", label: "Opciones y archivos" },
  { id: "numericos", label: "Rangos y más" }
];

const UNIDADES = [
  { value: "rect", label: "Rectorado" },
  { value: "fcj", label: "Ciencias Jurídicas" },
  { value: "fce", label: "Ciencias Económicas" }
];

const SELECT_SIZE_OPTIONS: KapiSelectOption[] = [
  { value: "a", label: "Centro" },
  { value: "b", label: "Norte" }
];

export const InputsDemo = () => {
  const [tab, setTab] = useState("texto");
  const [email, setEmail] = useState("40.91");
  const [especialidad, setEspecialidad] = useState<string | null>(null);
  const [multi, setMulti] = useState<string[]>([]);
  const [fecha, setFecha] = useState<Date | null>(null);
  const [hora, setHora] = useState<Date | null>(null);
  const [dt, setDt] = useState<Date | null>(new Date(2026, 9, 14, 9, 30));
  const [rango, setRango] = useState<KapiDateRange>({
    from: new Date(2026, 9, 5),
    to: new Date(2026, 9, 16)
  });
  const [agrupado, setAgrupado] = useState("Por mes");
  const [abierto, setAbierto] = useState<KapiDateRange>({ from: new Date(2026, 9, 5), to: null });
  const [dni, setDni] = useState("12345678");
  const [cuit, setCuit] = useState("");
  const [cuitOk, setCuitOk] = useState(false);
  const [monto, setMonto] = useState<number | null>(1234.56);
  const [radio, setRadio] = useState<"participante" | "agente">("participante");
  const [notif, setNotif] = useState(true);
  const [box, setBox] = useState<string[]>(["mat"]);
  const [areas, setAreas] = useState<string[]>(["leg", "lic"]);
  const [plan, setPlan] = useState("mensual");
  const atajoRef = useRef<HTMLInputElement>(null);
  // La app registra la tecla; KapiInput solo la muestra (`shortcut`) y la anuncia (aria-keyshortcuts).
  useHotkey("/", () => atajoRef.current?.focus());
  const [estado, setEstado] = useState<Estado>("todos");
  const [tramite, setTramite] = useState<Tramite>("todos");
  const [vista, setVista] = useState<Vista>("lista");
  const [vistaBoth, setVistaBoth] = useState<Vista>("grilla");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [subidas, setSubidas] = useState<KapiFileUploadItem[]>([
    { id: "a", name: "constancia.pdf", size: 184_320, status: "done", href: "#" },
    { id: "b", name: "foto-carnet.jpg", size: 2_411_520, status: "uploading", progress: 60 },
    { id: "c", name: "recibo.png", size: 96_000, status: "error", error: "Se cortó la conexión." }
  ]);
  const [, setPegados] = useState<File[]>([]);
  const [rica, setRica] = useState<string | null>(CARRERAS_RICAS[0]?.value ?? null);
  const [ciudad, setCiudad] = useState<string | null>(null);
  const [etiquetas, setEtiquetas] = useState<string[]>(["urgente"]);
  const [nota, setNota] = useState("");
  const [busqueda, setBusqueda] = useState("Pereira");
  const [auto, setAuto] = useState("");
  const [vol, setVol] = useState(40);
  const [minimo, setMinimo] = useState(7.5);
  const [ok, setOk] = useState(80);
  const [warn, setWarn] = useState(55);
  const [danger, setDanger] = useState(20);
  const [creditos, setCreditos] = useState(4);
  const [cupos, setCupos] = useState(10);
  const [decimal, setDecimal] = useState(0.5);
  const [limite, setLimite] = useState<number | null>(null);
  const [stars, setStars] = useState(3);
  const [half, setHalf] = useState(3.5);
  const [clave, setClave] = useState("Kapi2026");

  const toggleBox = (id: string) => setBox((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const dniOk = /^\d{2}\.\d{3}\.\d{3}$/.test(email);

  return (
    <DemoPage
      title="Inputs"
      subtitle="Toda la familia de inputs en un solo lugar: texto, selects, fechas, opciones, archivos, slider, stepper y rating."
    >
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Grupos de inputs" />
      {tab === "texto" && (
        <>
          <DemoCard title="Contraseña con requisitos">
            <div className="kapi-gal__sub">
              KapiPasswordRequirements · cada regla dice si se cumple con ícono y texto, no sólo con color
            </div>
            <KapiInput
              label="Contraseña nueva"
              type="password"
              reveal
              autoComplete="new-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              aria-describedby="demo-pwreq"
            />
            <KapiPasswordRequirements
              id="demo-pwreq"
              aria-label="Requisitos de la contraseña"
              value={clave}
              rules={REGLAS_CLAVE}
            />
          </DemoCard>
          <DemoCard title="Texto y números">
            <div className="kapi-gal__sub">Input · tamaños</div>
            <div className="kapi-sizes">
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">sm</span>
                <KapiInput size="sm" placeholder="Chico" aria-label="Chico" />
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">md</span>
                <KapiInput placeholder="Mediano" aria-label="Mediano" />
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">lg</span>
                <KapiInput size="lg" placeholder="Grande" aria-label="Grande" />
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">num</span>
                <KapiInput num defaultValue="8" aria-label="Nota" />
              </div>
            </div>

            <div className="kapi-gal__sub">Input · adornos (íconos, prefijo/sufijo, limpiar)</div>
            <div className="kapi-sizes">
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">sm</span>
                <KapiInput
                  size="sm"
                  type="search"
                  aria-label="Buscar participante (chico)"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">md</span>
                <KapiInput
                  type="search"
                  aria-label="Buscar participante"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">lg</span>
                <KapiInput
                  size="lg"
                  type="search"
                  aria-label="Buscar participante (grande)"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
            </div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiInput label="Monto" prefix="$" suffix="ARS" inputMode="decimal" defaultValue="1500" />
              <KapiInput label="Peso" suffix="kg" inputMode="decimal" placeholder="0" clearable />
              <KapiInput
                ref={atajoRef}
                label="Buscar (atajo /)"
                type="search"
                placeholder="Buscar…"
                startIcon={<Search />}
                shortcut="/"
                clearable
              />
              <KapiInput
                label="Email institucional"
                endIcon={<Mail />}
                invalid
                help="Tiene que terminar en @example.com"
                defaultValue="marcos@gmail"
              />
              <KapiInput label="Deshabilitado" prefix="$" disabled value="2000" readOnly />
            </div>

            <div className="kapi-gal__sub">Input · label, ayuda y validación</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiInput
                label="Correcto"
                defaultValue="marcos.diaz@example.com"
                status="ok"
                help="Email válido"
              />
              <KapiInput
                label="DNI"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                {...(dniOk ? { status: "ok" as const } : { invalid: true })}
                help={dniOk ? "DNI válido" : "DNI incompleto (00.000.000)"}
                placeholder="00.000.000"
              />
              <KapiInput label="Deshabilitado" disabled value="No editable" readOnly />
            </div>
            <div className="kapi-gal__sub">mono · valores que se leen carácter por carácter</div>
            <KapiInput mono defaultValue="sk_live_51H8xQ2eZvKYlo2C" aria-label="Clave de la API" />
            <KapiTextarea mono rows={2} defaultValue={'{ "timeout": 30 }'} aria-label="Parámetro JSON" />
          </DemoCard>

          <DemoCard title="Con máscara (Argentina)">
            <div className="kapi-gal__sub">DNI · CUIT con dígito verificador · moneda es-AR</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiDniInput
                label="Documento (DNI)"
                value={dni}
                onValueChange={setDni}
                help={`Valor: "${dni}"`}
              />
              <KapiCuitInput
                label="CUIT"
                value={cuit}
                onValueChange={(digits, valid) => {
                  setCuit(digits);
                  setCuitOk(valid);
                }}
                status={cuitOk ? "ok" : undefined}
                help={cuitOk ? "CUIT válido" : "Prueba 20-12345678-6 (válido) o 20-12345678-9"}
              />
              <KapiCurrencyInput
                label="Importe"
                value={monto}
                onValueChange={setMonto}
                help={`Valor: ${monto === null ? "null" : monto}`}
              />
            </div>
          </DemoCard>

          <DemoCard title="Texto largo">
            <div className="kapi-gal__sub">Textarea · fijo, validación y deshabilitado</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiTextarea
                label="Observaciones"
                placeholder="Escribe una nota…"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                help={`${nota.length}/200 caracteres`}
                maxLength={200}
              />
              <KapiTextarea
                label="Motivo"
                required
                invalid
                defaultValue=""
                help="El motivo es obligatorio"
                placeholder="Contanos el motivo"
              />
              <KapiTextarea label="Deshabilitado" disabled value="No editable" readOnly />
            </div>

            <div className="kapi-gal__sub">Textarea · autosize (hasta 6 filas)</div>
            <KapiTextarea
              autosize
              rows={2}
              maxRows={6}
              label="Comentario"
              placeholder="Crece mientras escribes…"
              value={auto}
              onChange={(e) => setAuto(e.target.value)}
              fieldClassName="kapi-field--wide"
            />
          </DemoCard>
        </>
      )}
      {tab === "selects" && (
        <>
          <DemoCard title="Selects">
            <div className="kapi-gal__sub">KapiField envolviendo un control propio</div>
            <KapiField
              label="Especialidad"
              required
              help="Se usa para armar el plan"
              className="kapi-field--sel"
            >
              <KapiSelect
                options={ESPECIALIDADES}
                value={especialidad}
                onChange={setEspecialidad}
                clearable
              />
            </KapiField>

            <div className="kapi-gal__sub">Select · tamaños y múltiple</div>
            <div className="kapi-sizes">
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">sm</span>
                <div className="kapi-sizes__sel">
                  <KapiSelect size="sm" options={ESPECIALIDADES} />
                </div>
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">md</span>
                <div className="kapi-sizes__sel">
                  <KapiSelect options={ESPECIALIDADES} />
                </div>
              </div>
              <div className="kapi-sizes__row">
                <span className="kapi-sizes__tag">lg</span>
                <div className="kapi-sizes__sel">
                  <KapiSelect size="lg" options={ESPECIALIDADES} />
                </div>
              </div>
            </div>
            <KapiField label="Varias especialidades" className="kapi-field--sel">
              <KapiSelect multiple options={ESPECIALIDADES} value={multi} onChange={setMulti} />
            </KapiField>

            <div className="kapi-gal__sub">Select con ítems ricos (ícono, título y sub-label)</div>
            <KapiField label="Especialidad" className="kapi-field--sel">
              <KapiSelect<EspecialidadData>
                options={CARRERAS_RICAS}
                value={rica}
                onChange={setRica}
                renderOption={renderEspecialidad}
                renderValue={renderEspecialidadValue}
                searchable={false}
              />
            </KapiField>

            <div className="kapi-gal__sub">
              Vaciable · clearable + allowDeselect (elegir de nuevo la opción, la X o Backspace la quitan)
            </div>
            <KapiField label="Unidad" className="kapi-field--sel">
              <KapiSelect
                options={UNIDADES}
                defaultValue="rect"
                placeholder="Sin unidad"
                searchable={false}
                clearable
                allowDeselect
              />
            </KapiField>

            <div className="kapi-gal__sub">
              Select virtual · 5.000 opciones (sólo se dibujan las visibles)
            </div>
            <KapiField label="Legajo" className="kapi-field--sel">
              <KapiSelect options={LEGAJOS} virtual clearable />
            </KapiField>
          </DemoCard>

          <DemoCard title="Select async y creatable">
            <div className="kapi-gal__sub">
              Async · carga al tipear (debounce y cancelación de pedidos viejos)
            </div>
            <KapiField label="Ciudad" help={`Valor: ${ciudad ?? "—"}`} className="kapi-field--sel">
              <KapiSelect loadOptions={buscarCiudades} value={ciudad} onChange={setCiudad} clearable />
            </KapiField>

            <div className="kapi-gal__sub">Creatable · múltiple (escribe una etiqueta que no exista)</div>
            <KapiField label="Etiquetas" className="kapi-field--sel">
              <KapiSelect
                multiple
                options={[
                  { value: "urgente", label: "Urgente" },
                  { value: "revisar", label: "Revisar" }
                ]}
                value={etiquetas}
                onChange={setEtiquetas}
                onCreate={(text) => ({ value: text.toLowerCase(), label: text })}
              />
            </KapiField>
          </DemoCard>

          <DemoCard title="Fechas y horas">
            <div className="kapi-gal__sub">Fecha · hora · fecha y hora (se puede tipear)</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiField label="Fecha">
                <KapiDatePicker mode="date" value={fecha} onChange={setFecha} />
              </KapiField>
              <KapiField label="Hora">
                <KapiDatePicker mode="time" value={hora} onChange={setHora} />
              </KapiField>
              <KapiField label="Fecha y hora">
                <KapiDatePicker mode="datetime" value={dt} onChange={setDt} />
              </KapiField>
              <KapiField label="Fecha del asiento" help="Sólo octubre de 2026 (min y max)">
                <KapiDatePicker valueType="iso" defaultValue="2026-10-15" min="2026-10-01" max="2026-10-31" />
              </KapiField>
            </div>
            <div className="kapi-gal__sub">
              Rango de fechas: las dos puntas son independientes. Click inicio y fin, o una sola punta (eliges
              un día y confirmas cuál queda abierta en el pie; tipeando,{" "}
              <code className="kapi-code">10/03/2026 –</code>)
            </div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiField
                label="Período"
                help={`Desde ${rango.from?.toLocaleDateString("es-AR") ?? "sin límite"} hasta ${rango.to?.toLocaleDateString("es-AR") ?? "sin límite"}`}
              >
                <KapiDateRangePicker value={rango} onChange={setRango} />
              </KapiField>
            </div>
            <div className="kapi-gal__sub">
              Exigir las dos es validación de la app, no del control:{" "}
              <code className="kapi-code">required</code> y <code className="kapi-code">status</code> del{" "}
              <code className="kapi-code">KapiField</code>, igual que en cualquier otro campo
            </div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiField
                label="Período obligatorio"
                required
                invalid={!(abierto.from && abierto.to)}
                help={
                  abierto.from && abierto.to
                    ? `Desde ${abierto.from.toLocaleDateString("es-AR")} hasta ${abierto.to.toLocaleDateString("es-AR")}`
                    : "Elige las dos fechas"
                }
              >
                <KapiDateRangePicker value={abierto} onChange={setAbierto} />
              </KapiField>
            </div>
            <div className="kapi-gal__sub">
              Fila de filtros: con <code className="kapi-code">label</code> e{" "}
              <code className="kapi-code">icon</code> los pickers usan el mismo chip que{" "}
              <code className="kapi-code">{'<KapiSelect variant="chip">'}</code>, así la fila se alinea sin
              parches
            </div>
            <div className="kapi-gal__row">
              <KapiSelect
                variant="chip"
                chipLabel="Agrupado"
                icon={<LayoutGrid size={14} strokeWidth={2.2} />}
                value={agrupado}
                options={AGRUPADOS}
                onChange={(v) => v !== null && setAgrupado(v)}
              />
              <KapiDatePicker
                variant="chip"
                chipLabel="Fecha"
                icon={<CalendarDays size={14} strokeWidth={2.2} />}
                aria-label="Fecha del filtro"
                value={fecha}
                onChange={setFecha}
              />
              <KapiDateRangePicker
                variant="chip"
                chipLabel="Período"
                icon={<CalendarRange size={14} strokeWidth={2.2} />}
                aria-label="Período del filtro"
                value={rango}
                onChange={setRango}
              />
            </div>
            <div className="kapi-gal__sub">
              Calendario suelto (<code className="kapi-code">KapiCalendar</code>): el mismo motor, sin campo
              que abrir. Comparte estado con la fecha de arriba, así que se mueven juntos.
            </div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiCalendar value={fecha} onChange={setFecha} />
            </div>
            <div className="kapi-gal__row">
              <KapiIconButton
                aria-label="Poner hoy"
                icon={<Star size={16} strokeWidth={2} />}
                onClick={() => setFecha(new Date())}
              />
              <span className="kapi-muted">
                Controlado: este botón setea la fecha desde afuera (
                {fecha ? fecha.toLocaleDateString("es-UY") : "vacía"}).
              </span>
            </div>
          </DemoCard>
          <DemoCard title="Con valor y botón de limpiar · el mismo alto que vacío">
            <p className="kapi-muted" style={{ margin: "0 0 10px" }}>
              La × de limpiar aparece al escribir o elegir y no agranda el control: cada fila tiene un campo
              vacío al lado de uno con valor, en los cinco tamaños.
            </p>
            {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
              <div key={s} className="kapi-cluster" data-clear-size={s} style={{ marginBottom: 8 }}>
                <div style={{ width: 180 }}>
                  <KapiInput size={s} clearable aria-label={`Texto ${s} vacío`} placeholder={`Vacío ${s}`} />
                </div>
                <div style={{ width: 180 }}>
                  <KapiInput
                    size={s}
                    clearable
                    aria-label={`Texto ${s} con valor`}
                    defaultValue={`Con valor ${s}`}
                  />
                </div>
                <div style={{ width: 180 }}>
                  <KapiSelect
                    size={s}
                    clearable
                    aria-label={`Select ${s} vacío`}
                    options={SELECT_SIZE_OPTIONS}
                  />
                </div>
                <div style={{ width: 180 }}>
                  <KapiSelect
                    size={s}
                    clearable
                    aria-label={`Select ${s} con valor`}
                    defaultValue="a"
                    options={SELECT_SIZE_OPTIONS}
                  />
                </div>
              </div>
            ))}
            <div className="kapi-cluster" data-clear-size="chip">
              <KapiSearchChip placeholder="Buscar…" aria-label="Búsqueda vacía" />
              <KapiSearchChip defaultValue="Derecho" aria-label="Búsqueda con valor" />
              <KapiSelect
                variant="chip"
                chipLabel="Sede"
                clearable
                defaultValue="a"
                options={SELECT_SIZE_OPTIONS}
              />
              <KapiSelect variant="chip" chipLabel="Sede" options={SELECT_SIZE_OPTIONS} placeholder="Todas" />
              <KapiSelect
                multiple
                variant="chip"
                chipLabel="Varias"
                options={SELECT_SIZE_OPTIONS}
                defaultValue={SELECT_SIZE_OPTIONS.map((o) => o.value)}
              />
            </div>
          </DemoCard>
          <FormPatternsDemo />
        </>
      )}
      {tab === "opciones" && (
        <>
          <DemoCard title="Opciones">
            <div className="kapi-gal__sub">Checkbox · Radio · Switch</div>
            <div className="kapi-gal__row">
              <KapiCheckbox label="Libre deuda" defaultChecked />
              <KapiCheckbox label="Solo activos" />
              <KapiCheckbox label="Deshabilitado" disabled />
            </div>
            <div className="kapi-gal__row">
              <KapiRadio
                name="rol"
                label="Participante"
                checked={radio === "participante"}
                onChange={() => setRadio("participante")}
              />
              <KapiRadio
                name="rol"
                label="Agente"
                checked={radio === "agente"}
                onChange={() => setRadio("agente")}
              />
            </div>
            <div className="kapi-gal__row">
              <KapiSwitch
                aria-label="Notificaciones"
                checked={notif}
                onChange={(e) => setNotif(e.target.checked)}
              />
              <span className="kapi-muted">
                {notif ? "Notificaciones activadas" : "Notificaciones apagadas"}
              </span>
            </div>

            {/*
              Con ayuda la pila cambia de forma: la casilla deja de centrarse contra el bloque
              entero y se alinea con la PRIMERA línea de la etiqueta. Está en el catálogo porque
              esa alineación estuvo rota y no la vio nadie — ninguna captura la fijaba.
            */}
            <div className="kapi-gal__sub">Con ayuda</div>
            <div className="kapi-gal__row">
              <KapiCheckbox
                label="Superadmin"
                defaultChecked
                help="Reparte este acceso, edita los parámetros del sistema y activa mantenimiento."
              />
              <KapiRadio
                name="plan"
                label="Plan anual"
                defaultChecked
                help="Se cobra una vez al año y sale un 20% menos que el mensual."
              />
              <KapiSwitch
                label="Avisos por mail"
                defaultChecked
                help="Te avisamos de cada movimiento en tu legajo."
              />
            </div>

            <div className="kapi-gal__sub">Selección tipo caja</div>
            <div className="kapi-stacklist">
              {BOX_OPTS.map((o) => (
                <KapiCheckCard
                  key={o.id}
                  label={o.nombre}
                  description={o.sub}
                  checked={box.includes(o.id)}
                  onChange={() => toggleBox(o.id)}
                />
              ))}
            </div>
            <div className="kapi-gal__sub">Selección tipo caja · radio (una de varias, flechas nativas)</div>
            <div className="kapi-stacklist" role="radiogroup" aria-label="Forma de pago">
              {PLANES.map((o) => (
                <KapiCheckCard
                  key={o.id}
                  type="radio"
                  name="plan"
                  value={o.id}
                  label={o.nombre}
                  description={o.sub}
                  checked={plan === o.id}
                  onChange={(e) => setPlan(e.target.value)}
                />
              ))}
            </div>
          </DemoCard>

          <DemoCard title="Lista tildable">
            <div className="kapi-gal__sub">
              Buscador con más de 7 ítems · Shift + click marca un tramo · flechas, Espacio y Ctrl + A
            </div>
            <KapiChecklist label="Áreas" items={AREAS} value={areas} onChange={setAreas} selectAll />
            <span className="kapi-muted">
              {areas.length} {areas.length === 1 ? "área elegida" : "áreas elegidas"}
            </span>
            <div className="kapi-gal__sub">
              <code>layout=&quot;chips&quot;</code> con <code>collapse</code>: misma selección, en píldoras
            </div>
            <KapiChecklist
              aria-label="Áreas, en píldoras"
              layout="chips"
              collapse={4}
              searchable={false}
              items={AREAS}
              value={areas}
              onChange={setAreas}
            />
          </DemoCard>

          <DemoCard title="Segmentado">
            <div className="kapi-gal__sub">Segmentado</div>
            <KapiSegmented items={ESTADOS} value={estado} onChange={setEstado} aria-label="Estado" />
            <div className="kapi-gal__sub">Tono permanente (se ve sin elegir la opción)</div>
            <KapiSegmented items={TRAMITES} value={tramite} onChange={setTramite} aria-label="Trámites" />
            <KapiSegmented
              items={VISTAS}
              value={vista}
              onChange={setVista}
              variant="icon"
              aria-label="Vista"
            />
            <KapiSegmented
              items={VISTAS}
              value={vistaBoth}
              onChange={setVistaBoth}
              variant="both"
              aria-label="Vista con texto"
            />
          </DemoCard>

          <DemoCard title="Archivos">
            <div className="kapi-gal__sub">Carga de archivos</div>
            <KapiFileUpload onChange={setArchivos} />
            <span className="kapi-muted">onChange emitió {archivos.length} archivo(s).</span>
          </DemoCard>

          <DemoCard title="Archivos · lista controlada y estado por archivo">
            <div className="kapi-gal__sub">La app sube cada archivo y marca cómo le fue</div>
            <KapiFileUpload files={subidas} onFilesChange={setSubidas} onRetry={() => {}} required />
          </DemoCard>

          <DemoCard title="Archivos · pegar del portapapeles y progreso">
            <div className="kapi-gal__sub">Con foco en la zona, Ctrl/Cmd+V pega una captura</div>
            <KapiFileUpload
              paste
              onChange={setPegados}
              /* Progreso fijo y determinista: la regresión visual fotografía siempre lo mismo. */
              progress={(_f, i) => [25, 60, 90][i % 3]}
            />
            <span className="kapi-muted">
              Pegar respeta accept y multiple igual que arrastrar; el progreso es una función y no un mapa por
              nombre porque la lista admite dos archivos con el mismo nombre.
            </span>
          </DemoCard>
        </>
      )}
      {tab === "numericos" && (
        <>
          <DemoCard title="Slider">
            <div className="kapi-gal__sub">Slider · etiqueta y valor</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiSlider
                label="Volumen"
                showValue
                formatValue={(v) => `${v}%`}
                value={vol}
                onChange={setVol}
              />
              <KapiSlider
                label="Nota mínima"
                showValue
                min={1}
                max={12}
                step={0.5}
                value={minimo}
                onChange={setMinimo}
              />
              <KapiSlider label="Deshabilitado" showValue value={30} onChange={() => {}} disabled />
            </div>

            <div className="kapi-gal__sub">Slider · tonos</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiSlider tone="success" aria-label="Éxito" showValue value={ok} onChange={setOk} />
              <KapiSlider tone="warning" aria-label="Aviso" showValue value={warn} onChange={setWarn} />
              <KapiSlider tone="danger" aria-label="Peligro" showValue value={danger} onChange={setDanger} />
            </div>
          </DemoCard>

          <DemoCard title="Stepper numérico">
            <div className="kapi-gal__sub">Stepper numérico · tamaños, límites y decimales</div>
            {/* Todos llevan `label`: con label el stepper se envuelve en `KapiField` y sin él queda pelado,
                y la fila alinea arriba, así que mezclarlos los dejaba escalonados. */}
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiNumberStepper
                size="sm"
                label="Chico"
                value={creditos}
                onChange={setCreditos}
                min={0}
                max={8}
              />
              <KapiNumberStepper
                label="Créditos (0–8)"
                value={creditos}
                onChange={setCreditos}
                min={0}
                max={8}
              />
              <KapiNumberStepper
                size="lg"
                label="Grande"
                value={cupos}
                onChange={setCupos}
                min={0}
                step={5}
              />
              <KapiNumberStepper
                label="Paso decimal"
                value={decimal}
                onChange={setDecimal}
                step={0.25}
                min={0}
                max={2}
              />
              <KapiNumberStepper label="Deshabilitado" value={3} onChange={() => {}} disabled />
            </div>
            <div className="kapi-gal__sub">Stepper numérico · allowEmpty (vacío = sin límite)</div>
            <div className="kapi-gal__row kapi-gal__row--top">
              <KapiNumberStepper
                label="Límite de filas"
                help={limite === null ? "Sin límite" : `Hasta ${limite}`}
                allowEmpty
                min={1}
                value={limite}
                onChange={setLimite}
              />
            </div>
          </DemoCard>

          <DemoCard title="Rating">
            <div className="kapi-gal__sub">Rating · interactivo, medias estrellas y tamaños</div>
            <div className="kapi-gal__row">
              <KapiRating value={stars} onChange={setStars} />
              <span className="kapi-muted">{stars} de 5 (clic en el valor actual lo borra)</span>
            </div>
            <div className="kapi-gal__row">
              <KapiRating
                value={half}
                onChange={setHalf}
                allowHalf
                size="lg"
                aria-label="Calificación con medias"
              />
              <span className="kapi-muted">{half} de 5</span>
            </div>
            <div className="kapi-gal__row">
              <KapiRating value={2} onChange={() => {}} size="sm" aria-label="Chico" />
              <KapiRating value={4} onChange={() => {}} max={10} size="sm" aria-label="Diez estrellas" />
            </div>

            <div className="kapi-gal__sub">Rating · solo lectura y deshabilitado</div>
            <div className="kapi-gal__row">
              <KapiRating value={4} />
              <KapiRating value={2.5} allowHalf />
              <KapiRating value={0} />
              <KapiRating value={3} onChange={() => {}} disabled />
            </div>
          </DemoCard>

          <DemoCard title="Botón de ícono">
            <div className="kapi-gal__sub">Botón de ícono</div>
            <div className="kapi-cluster">
              <KapiIconButton aria-label="Más acciones" />
              <KapiIconButton aria-label="Notificaciones" icon={<Bell size={16} strokeWidth={2} />} />
              <KapiIconButton aria-label="Eliminar" icon={<Trash2 size={16} strokeWidth={2} />} disabled />
            </div>
            <div className="kapi-gal__sub">Con variant y tone (como KapiButton iconOnly)</div>
            <div className="kapi-cluster">
              <KapiIconButton
                aria-label="Avisos sin fondo"
                variant="ghost"
                icon={<Bell size={16} strokeWidth={2} />}
              />
              <KapiIconButton
                aria-label="Avisos destacados"
                tone="primary"
                icon={<Bell size={16} strokeWidth={2} />}
              />
              <KapiIconButton
                aria-label="Eliminar con color"
                tone="danger"
                variant="tonal"
                icon={<Trash2 size={16} strokeWidth={2} />}
              />
            </div>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
