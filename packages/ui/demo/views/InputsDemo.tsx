import { useRef, useState } from "react";
import { Bell, GraduationCap, LayoutGrid, List, Mail, Search, Star, Trash2 } from "lucide-react";
import { KapiuaraCheckbox } from "../../src/components/inputs/KapiuaraCheckbox";
import { KapiuaraCheckCard } from "../../src/components/inputs/KapiuaraCheckCard";
import { KapiuaraDatePicker } from "../../src/components/inputs/KapiuaraDatePicker";
import {
  KapiuaraDateRangePicker,
  type KapiuaraDateRange
} from "../../src/components/inputs/KapiuaraDateRangePicker";
import {
  KapiuaraCuitInput,
  KapiuaraCurrencyInput,
  KapiuaraDniInput
} from "../../src/components/inputs/KapiuaraMaskedInput";
import { KapiuaraField } from "../../src/components/inputs/KapiuaraField";
import { KapiuaraFileUpload } from "../../src/components/inputs/KapiuaraFileUpload";
import { KapiuaraIconButton } from "../../src/components/inputs/KapiuaraIconButton";
import { KapiuaraInput } from "../../src/components/inputs/KapiuaraInput";
import { KapiuaraNumberStepper } from "../../src/components/inputs/KapiuaraNumberStepper";
import { KapiuaraRadio } from "../../src/components/inputs/KapiuaraRadio";
import { KapiuaraRating } from "../../src/components/inputs/KapiuaraRating";
import { KapiuaraSegmented, type KapiuaraSegmentedItem } from "../../src/components/inputs/KapiuaraSegmented";
import { KapiuaraSelect, type KapiuaraSelectOption } from "../../src/components/inputs/KapiuaraSelect";
import { KapiuaraSlider } from "../../src/components/inputs/KapiuaraSlider";
import { KapiuaraSwitch } from "../../src/components/inputs/KapiuaraSwitch";
import { KapiuaraTextarea } from "../../src/components/inputs/KapiuaraTextarea";
import { KapiuaraTabs, type KapiuaraTabItem } from "../../src/components/navigation/KapiuaraTabs";
import { useHotkey } from "../../src/hooks/useHotkey";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const CARRERAS: KapiuaraSelectOption[] = [
  { value: "arq", label: "Arquitectura" },
  { value: "med", label: "Medicina" },
  { value: "inf", label: "Ingeniería en Informática" },
  { value: "der", label: "Derecho" }
];

type CarreraData = { sub: string };
const CARRERAS_RICAS: KapiuaraSelectOption<CarreraData>[] = [
  { value: "cont", label: "Contador Público", data: { sub: "Plan 2019 · Salto · Activo" } },
  { value: "admin", label: "Lic. en Administración", data: { sub: "Plan 2021 · Salto · Activo" } },
  { value: "sist", label: "Ing. en Sistemas", data: { sub: "Plan 2020 · Montevideo · Egresado" } }
];
const renderCarrera = (o: KapiuaraSelectOption<CarreraData>) => (
  <div className="kapiuara-optrich">
    <span className="kapiuara-optrich__ico">
      <GraduationCap size={17} strokeWidth={1.9} />
    </span>
    <div>
      <div className="kapiuara-optrich__t">{o.label}</div>
      <div className="kapiuara-optrich__s">{o.data?.sub}</div>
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
  new Promise<KapiuaraSelectOption[]>((resolve, reject) => {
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

const BOX_OPTS = [
  { id: "mat", nombre: "Inscripción a materias", sub: "Primer cuatrimestre" },
  { id: "exa", nombre: "Inscripción a exámenes", sub: "Mesa de diciembre" },
  { id: "bec", nombre: "Solicitud de beca", sub: "Requiere documentación" }
];

type Estado = "todos" | "activos" | "pendientes" | "baja";
const ESTADOS: KapiuaraSegmentedItem<Estado>[] = [
  { id: "todos", label: "Todos", count: 128 },
  { id: "activos", label: "Activos", count: 96, color: "success" },
  { id: "pendientes", label: "Pendientes", count: 24, color: "warning" },
  { id: "baja", label: "Baja", count: 8, color: "danger" }
];

type Vista = "lista" | "grilla" | "favoritos";
const VISTAS: KapiuaraSegmentedItem<Vista>[] = [
  { id: "lista", label: "Lista", icon: <List size={15} strokeWidth={2} /> },
  { id: "grilla", label: "Grilla", icon: <LayoutGrid size={15} strokeWidth={2} /> },
  { id: "favoritos", label: "Favoritos", icon: <Star size={15} strokeWidth={2} /> }
];

const TABS: KapiuaraTabItem[] = [
  { id: "texto", label: "Texto" },
  { id: "selects", label: "Selects y fechas" },
  { id: "opciones", label: "Opciones y archivos" },
  { id: "numericos", label: "Rangos y más" }
];

export const InputsDemo = () => {
  const [tab, setTab] = useState("texto");
  const [email, setEmail] = useState("40.91");
  const [carrera, setCarrera] = useState<string | null>(null);
  const [multi, setMulti] = useState<string[]>([]);
  const [fecha, setFecha] = useState<Date | null>(null);
  const [hora, setHora] = useState<Date | null>(null);
  const [dt, setDt] = useState<Date | null>(new Date(2026, 9, 14, 9, 30));
  const [rango, setRango] = useState<KapiuaraDateRange>({
    from: new Date(2026, 9, 5),
    to: new Date(2026, 9, 16)
  });
  const [dni, setDni] = useState("12345678");
  const [cuit, setCuit] = useState("");
  const [cuitOk, setCuitOk] = useState(false);
  const [monto, setMonto] = useState<number | null>(1234.56);
  const [radio, setRadio] = useState<"alumno" | "agente">("alumno");
  const [notif, setNotif] = useState(true);
  const [box, setBox] = useState<string[]>(["mat"]);
  const [plan, setPlan] = useState("mensual");
  const atajoRef = useRef<HTMLInputElement>(null);
  // La app registra la tecla; KapiuaraInput solo la muestra (`shortcut`) y la anuncia (aria-keyshortcuts).
  useHotkey("/", () => atajoRef.current?.focus());
  const [estado, setEstado] = useState<Estado>("todos");
  const [vista, setVista] = useState<Vista>("lista");
  const [vistaBoth, setVistaBoth] = useState<Vista>("grilla");
  const [archivos, setArchivos] = useState<File[]>([]);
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
  const [stars, setStars] = useState(3);
  const [half, setHalf] = useState(3.5);

  const toggleBox = (id: string) => setBox((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const dniOk = /^\d{2}\.\d{3}\.\d{3}$/.test(email);

  return (
    <DemoPage
      title="Inputs"
      subtitle="Toda la familia de inputs en un solo lugar: texto, selects, fechas, opciones, archivos, slider, stepper y rating."
    >
      <KapiuaraTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Grupos de inputs" />
      {tab === "texto" && (
        <>
          <DemoCard title="Texto y números">
            <div className="kapiuara-gal__sub">Input · tamaños</div>
            <div className="kapiuara-sizes">
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">sm</span>
                <KapiuaraInput size="sm" placeholder="Chico" aria-label="Chico" />
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">md</span>
                <KapiuaraInput placeholder="Mediano" aria-label="Mediano" />
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">lg</span>
                <KapiuaraInput size="lg" placeholder="Grande" aria-label="Grande" />
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">num</span>
                <KapiuaraInput num defaultValue="8" aria-label="Nota" />
              </div>
            </div>

            <div className="kapiuara-gal__sub">Input · adornos (íconos, prefijo/sufijo, limpiar)</div>
            <div className="kapiuara-sizes">
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">sm</span>
                <KapiuaraInput
                  size="sm"
                  type="search"
                  aria-label="Buscar alumno (chico)"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">md</span>
                <KapiuaraInput
                  type="search"
                  aria-label="Buscar alumno"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">lg</span>
                <KapiuaraInput
                  size="lg"
                  type="search"
                  aria-label="Buscar alumno (grande)"
                  placeholder="Buscar…"
                  startIcon={<Search />}
                  clearable
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
            </div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraInput label="Monto" prefix="$" suffix="ARS" inputMode="decimal" defaultValue="1500" />
              <KapiuaraInput label="Peso" suffix="kg" inputMode="decimal" placeholder="0" clearable />
              <KapiuaraInput
                ref={atajoRef}
                label="Buscar (atajo /)"
                type="search"
                placeholder="Buscar…"
                startIcon={<Search />}
                shortcut="/"
                clearable
              />
              <KapiuaraInput
                label="Email institucional"
                endIcon={<Mail />}
                status="err"
                help="Tiene que terminar en @ucu.edu.ar"
                defaultValue="marcos@gmail"
              />
              <KapiuaraInput label="Deshabilitado" prefix="$" disabled value="2000" readOnly />
            </div>

            <div className="kapiuara-gal__sub">Input · label, ayuda y validación</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraInput
                label="Correcto"
                defaultValue="marcos.diaz@ucu.edu.ar"
                status="ok"
                help="Email válido"
              />
              <KapiuaraInput
                label="DNI"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                status={dniOk ? "ok" : "err"}
                help={dniOk ? "DNI válido" : "DNI incompleto (00.000.000)"}
                placeholder="00.000.000"
              />
              <KapiuaraInput label="Deshabilitado" disabled value="No editable" readOnly />
            </div>
          </DemoCard>

          <DemoCard title="Con máscara (Argentina)">
            <div className="kapiuara-gal__sub">DNI · CUIT con dígito verificador · moneda es-AR</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraDniInput
                label="Documento (DNI)"
                value={dni}
                onValueChange={setDni}
                help={`Valor: "${dni}"`}
              />
              <KapiuaraCuitInput
                label="CUIT"
                value={cuit}
                onValueChange={(digits, valid) => {
                  setCuit(digits);
                  setCuitOk(valid);
                }}
                status={cuitOk ? "ok" : undefined}
                help={cuitOk ? "CUIT válido" : "Probá 20-12345678-6 (válido) o 20-12345678-9"}
              />
              <KapiuaraCurrencyInput
                label="Importe"
                value={monto}
                onValueChange={setMonto}
                help={`Valor: ${monto === null ? "null" : monto}`}
              />
            </div>
          </DemoCard>

          <DemoCard title="Texto largo">
            <div className="kapiuara-gal__sub">Textarea · fijo, validación y deshabilitado</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraTextarea
                label="Observaciones"
                placeholder="Escribí una nota…"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                help={`${nota.length}/200 caracteres`}
                maxLength={200}
              />
              <KapiuaraTextarea
                label="Motivo"
                required
                status="err"
                defaultValue=""
                help="El motivo es obligatorio"
                placeholder="Contanos el motivo"
              />
              <KapiuaraTextarea label="Deshabilitado" disabled value="No editable" readOnly />
            </div>

            <div className="kapiuara-gal__sub">Textarea · autosize (hasta 6 filas)</div>
            <KapiuaraTextarea
              autosize
              rows={2}
              maxRows={6}
              label="Comentario"
              placeholder="Crece mientras escribís…"
              value={auto}
              onChange={(e) => setAuto(e.target.value)}
              fieldClassName="kapiuara-field--wide"
            />
          </DemoCard>
        </>
      )}
      {tab === "selects" && (
        <>
          <DemoCard title="Selects">
            <div className="kapiuara-gal__sub">KapiuaraField envolviendo un control propio</div>
            <KapiuaraField
              label="Carrera"
              required
              help="Se usa para armar el plan"
              className="kapiuara-field--sel"
            >
              <KapiuaraSelect options={CARRERAS} value={carrera} onChange={setCarrera} clearable />
            </KapiuaraField>

            <div className="kapiuara-gal__sub">Select · tamaños y múltiple</div>
            <div className="kapiuara-sizes">
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">sm</span>
                <div className="kapiuara-sizes__sel">
                  <KapiuaraSelect size="sm" options={CARRERAS} />
                </div>
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">md</span>
                <div className="kapiuara-sizes__sel">
                  <KapiuaraSelect options={CARRERAS} />
                </div>
              </div>
              <div className="kapiuara-sizes__row">
                <span className="kapiuara-sizes__tag">lg</span>
                <div className="kapiuara-sizes__sel">
                  <KapiuaraSelect size="lg" options={CARRERAS} />
                </div>
              </div>
            </div>
            <KapiuaraField label="Varias carreras" className="kapiuara-field--sel">
              <KapiuaraSelect multiple options={CARRERAS} value={multi} onChange={setMulti} />
            </KapiuaraField>

            <div className="kapiuara-gal__sub">Select con ítems ricos (ícono, título y sub-label)</div>
            <KapiuaraField label="Carrera" className="kapiuara-field--sel">
              <KapiuaraSelect<CarreraData>
                options={CARRERAS_RICAS}
                value={rica}
                onChange={setRica}
                renderOption={renderCarrera}
                searchable={false}
              />
            </KapiuaraField>
          </DemoCard>

          <DemoCard title="Select async y creatable">
            <div className="kapiuara-gal__sub">
              Async · carga al tipear (debounce y cancelación de pedidos viejos)
            </div>
            <KapiuaraField label="Ciudad" help={`Valor: ${ciudad ?? "—"}`} className="kapiuara-field--sel">
              <KapiuaraSelect loadOptions={buscarCiudades} value={ciudad} onChange={setCiudad} clearable />
            </KapiuaraField>

            <div className="kapiuara-gal__sub">Creatable · múltiple (escribe una etiqueta que no exista)</div>
            <KapiuaraField label="Etiquetas" className="kapiuara-field--sel">
              <KapiuaraSelect
                multiple
                options={[
                  { value: "urgente", label: "Urgente" },
                  { value: "revisar", label: "Revisar" }
                ]}
                value={etiquetas}
                onChange={setEtiquetas}
                onCreate={(text) => ({ value: text.toLowerCase(), label: text })}
              />
            </KapiuaraField>
          </DemoCard>

          <DemoCard title="Fechas y horas">
            <div className="kapiuara-gal__sub">Fecha · hora · fecha y hora (se puede tipear)</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraField label="Fecha">
                <KapiuaraDatePicker mode="date" value={fecha} onChange={setFecha} />
              </KapiuaraField>
              <KapiuaraField label="Hora">
                <KapiuaraDatePicker mode="time" value={hora} onChange={setHora} />
              </KapiuaraField>
              <KapiuaraField label="Fecha y hora">
                <KapiuaraDatePicker mode="datetime" value={dt} onChange={setDt} />
              </KapiuaraField>
            </div>
            <div className="kapiuara-gal__sub">Rango de fechas (click inicio y fin, o tipear)</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraField
                label="Período"
                help={`Desde ${rango.from?.toLocaleDateString("es-AR") ?? "—"} hasta ${rango.to?.toLocaleDateString("es-AR") ?? "—"}`}
              >
                <KapiuaraDateRangePicker value={rango} onChange={setRango} />
              </KapiuaraField>
            </div>
            <div className="kapiuara-gal__row">
              <KapiuaraIconButton
                aria-label="Poner hoy"
                icon={<Star size={16} strokeWidth={2} />}
                onClick={() => setFecha(new Date())}
              />
              <span className="kapiuara-muted">
                Controlado: este botón setea la fecha desde afuera (
                {fecha ? fecha.toLocaleDateString("es-UY") : "vacía"}).
              </span>
            </div>
          </DemoCard>
        </>
      )}
      {tab === "opciones" && (
        <>
          <DemoCard title="Opciones">
            <div className="kapiuara-gal__sub">Checkbox · Radio · Switch</div>
            <div className="kapiuara-gal__row">
              <KapiuaraCheckbox label="Libre deuda" defaultChecked />
              <KapiuaraCheckbox label="Solo activos" />
              <KapiuaraCheckbox label="Deshabilitado" disabled />
            </div>
            <div className="kapiuara-gal__row">
              <KapiuaraRadio
                name="rol"
                label="Alumno"
                checked={radio === "alumno"}
                onChange={() => setRadio("alumno")}
              />
              <KapiuaraRadio
                name="rol"
                label="Agente"
                checked={radio === "agente"}
                onChange={() => setRadio("agente")}
              />
            </div>
            <div className="kapiuara-gal__row">
              <KapiuaraSwitch
                aria-label="Notificaciones"
                checked={notif}
                onChange={(e) => setNotif(e.target.checked)}
              />
              <span className="kapiuara-muted">
                {notif ? "Notificaciones activadas" : "Notificaciones apagadas"}
              </span>
            </div>

            <div className="kapiuara-gal__sub">Selección tipo caja</div>
            <div className="kapiuara-stacklist">
              {BOX_OPTS.map((o) => (
                <KapiuaraCheckCard
                  key={o.id}
                  label={o.nombre}
                  description={o.sub}
                  checked={box.includes(o.id)}
                  onChange={() => toggleBox(o.id)}
                />
              ))}
            </div>
            <div className="kapiuara-gal__sub">
              Selección tipo caja · radio (una de varias, flechas nativas)
            </div>
            <div className="kapiuara-stacklist" role="radiogroup" aria-label="Forma de pago">
              {PLANES.map((o) => (
                <KapiuaraCheckCard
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

          <DemoCard title="Segmentado">
            <div className="kapiuara-gal__sub">Segmentado</div>
            <KapiuaraSegmented items={ESTADOS} value={estado} onChange={setEstado} aria-label="Estado" />
            <KapiuaraSegmented
              items={VISTAS}
              value={vista}
              onChange={setVista}
              variant="icon"
              aria-label="Vista"
            />
            <KapiuaraSegmented
              items={VISTAS}
              value={vistaBoth}
              onChange={setVistaBoth}
              variant="both"
              aria-label="Vista con texto"
            />
          </DemoCard>

          <DemoCard title="Archivos">
            <div className="kapiuara-gal__sub">Carga de archivos</div>
            <KapiuaraFileUpload onChange={setArchivos} />
            <span className="kapiuara-muted">onChange emitió {archivos.length} archivo(s).</span>
          </DemoCard>
        </>
      )}
      {tab === "numericos" && (
        <>
          <DemoCard title="Slider">
            <div className="kapiuara-gal__sub">Slider · etiqueta y valor</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraSlider
                label="Volumen"
                showValue
                formatValue={(v) => `${v}%`}
                value={vol}
                onChange={setVol}
              />
              <KapiuaraSlider
                label="Nota mínima"
                showValue
                min={1}
                max={12}
                step={0.5}
                value={minimo}
                onChange={setMinimo}
              />
              <KapiuaraSlider label="Deshabilitado" showValue value={30} onChange={() => {}} disabled />
            </div>

            <div className="kapiuara-gal__sub">Slider · tonos</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraSlider tone="success" aria-label="Éxito" showValue value={ok} onChange={setOk} />
              <KapiuaraSlider tone="warning" aria-label="Aviso" showValue value={warn} onChange={setWarn} />
              <KapiuaraSlider
                tone="danger"
                aria-label="Peligro"
                showValue
                value={danger}
                onChange={setDanger}
              />
            </div>
          </DemoCard>

          <DemoCard title="Stepper numérico">
            <div className="kapiuara-gal__sub">Stepper numérico · tamaños, límites y decimales</div>
            <div className="kapiuara-gal__row kapiuara-gal__row--top">
              <KapiuaraNumberStepper
                size="sm"
                aria-label="Chico"
                value={creditos}
                onChange={setCreditos}
                min={0}
                max={8}
              />
              <KapiuaraNumberStepper
                label="Créditos (0–8)"
                value={creditos}
                onChange={setCreditos}
                min={0}
                max={8}
              />
              <KapiuaraNumberStepper
                size="lg"
                aria-label="Grande"
                value={cupos}
                onChange={setCupos}
                min={0}
                step={5}
              />
              <KapiuaraNumberStepper
                label="Paso decimal"
                value={decimal}
                onChange={setDecimal}
                step={0.25}
                min={0}
                max={2}
              />
              <KapiuaraNumberStepper label="Deshabilitado" value={3} onChange={() => {}} disabled />
            </div>
          </DemoCard>

          <DemoCard title="Rating">
            <div className="kapiuara-gal__sub">Rating · interactivo, medias estrellas y tamaños</div>
            <div className="kapiuara-gal__row">
              <KapiuaraRating value={stars} onChange={setStars} />
              <span className="kapiuara-muted">{stars} de 5 (clic en el valor actual lo borra)</span>
            </div>
            <div className="kapiuara-gal__row">
              <KapiuaraRating
                value={half}
                onChange={setHalf}
                allowHalf
                size="lg"
                aria-label="Calificación con medias"
              />
              <span className="kapiuara-muted">{half} de 5</span>
            </div>
            <div className="kapiuara-gal__row">
              <KapiuaraRating value={2} onChange={() => {}} size="sm" aria-label="Chico" />
              <KapiuaraRating value={4} onChange={() => {}} max={10} size="sm" aria-label="Diez estrellas" />
            </div>

            <div className="kapiuara-gal__sub">Rating · solo lectura y deshabilitado</div>
            <div className="kapiuara-gal__row">
              <KapiuaraRating value={4} />
              <KapiuaraRating value={2.5} allowHalf />
              <KapiuaraRating value={0} />
              <KapiuaraRating value={3} onChange={() => {}} disabled />
            </div>
          </DemoCard>

          <DemoCard title="Botón de ícono">
            <div className="kapiuara-gal__sub">Botón de ícono</div>
            <div className="kapiuara-cluster">
              <KapiuaraIconButton aria-label="Más acciones" />
              <KapiuaraIconButton aria-label="Notificaciones" icon={<Bell size={16} strokeWidth={2} />} />
              <KapiuaraIconButton
                aria-label="Eliminar"
                icon={<Trash2 size={16} strokeWidth={2} />}
                disabled
              />
            </div>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
