import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiChoiceList } from "../../src/components/inputs/KapiChoiceList";
import { validateChoice, type KapiChoiceOtherId } from "../../src/components/inputs/choiceListLogic";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiMatrix } from "../../src/components/inputs/KapiMatrix";
import { KapiNumberInput } from "../../src/components/inputs/KapiNumberInput";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiRating } from "../../src/components/inputs/KapiRating";
import { KapiScale } from "../../src/components/inputs/KapiScale";
import { KapiRangeSlider } from "../../src/components/inputs/KapiRangeSlider";
import { KapiSlider } from "../../src/components/inputs/KapiSlider";
import { KapiErrorSummary, type KapiErrorSummaryItem } from "../../src/components/feedback/KapiErrorSummary";
import { KapiStack } from "../../src/components/layout/KapiStack";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const NPS_ENDS = { startLabel: "Nada probable", endLabel: "Muy probable" } as const;
const LIKERT = [
  { value: 1, label: "Muy en desacuerdo" },
  { value: 2, label: "En desacuerdo" },
  { value: 3, label: "Ni de acuerdo ni en desacuerdo" },
  { value: 4, label: "De acuerdo" },
  { value: 5, label: "Muy de acuerdo" }
];
const SATISFACCION = ["Muy insatisfecho", "Insatisfecho", "Neutral", "Satisfecho", "Muy satisfecho"];
const MEDIOS = [
  { id: "web", label: "Desde la web", description: "Computadora o notebook" },
  { id: "app", label: "Desde el celular" },
  { id: "presencial", label: "En persona" }
] as const;
type Medio = (typeof MEDIOS)[number]["id"] | KapiChoiceOtherId;

const ATENCION_FILAS = [
  { id: "espera", label: "El tiempo de espera" },
  { id: "trato", label: "El trato del personal" }
] as const;
// The ends of the scale go in the header of their column, not in the help of the question.
const ATENCION_COLUMNAS = [
  { id: "1", label: "1", description: "Muy malo" },
  { id: "2", label: "2" },
  { id: "3", label: "3" },
  { id: "4", label: "4" },
  { id: "5", label: "5", description: "Muy bueno" }
] as const;

const ERRORES_INICIALES: KapiErrorSummaryItem[] = [
  { id: "enc-nps", label: "Recomendación", message: "Elige un valor del 0 al 10." },
  { id: "enc-nombre", label: "Nombre", message: "Completa tu nombre." }
];

const MOTIVO_LABEL = {
  required: "Elige al menos una opción.",
  "too-few": "Elige al menos dos opciones.",
  "too-many": "Elige hasta dos opciones.",
  "other-empty": "Escribe cuál es el otro medio."
} as const;

/** Survey controls: scale, choice cards, faces, slider with ends and the error summary. */
export const SurveyDemo = () => {
  const [nps, setNps] = useState<number | null>(null);
  const [acuerdo, setAcuerdo] = useState<number | null>(4);
  const [medios, setMedios] = useState<Medio[]>([]);
  const [otro, setOtro] = useState("");
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState<number | null>(12500);
  // Starts with errors on screen so the contrast gate and the captures see the summary; it only takes
  // the focus after a real submit.
  const [errores, setErrores] = useState<KapiErrorSummaryItem[]>(ERRORES_INICIALES);
  const [enviado, setEnviado] = useState(false);

  const enviar = () => {
    const next: KapiErrorSummaryItem[] = [];
    if (nps === null)
      next.push({ id: "enc-nps", label: "Recomendación", message: "Elige un valor del 0 al 10." });
    const motivo = validateChoice({ value: medios, max: 2, otherText: otro, required: true });
    if (motivo) next.push({ id: "enc-medios", label: "Medios", message: MOTIVO_LABEL[motivo] });
    if (!nombre.trim()) next.push({ id: "enc-nombre", label: "Nombre", message: "Completa tu nombre." });
    setEnviado(true);
    setErrores(next);
  };
  const errorDe = (id: string) => errores.find((e) => e.id === id)?.message;

  return (
    <DemoPage
      title="Encuesta"
      subtitle="Controles para cuestionarios: escalas sin color por valor, elección en tarjetas con «Otro», caritas, deslizador sin responder y el resumen de errores al enviar."
    >
      <DemoCard title="Escalas">
        <KapiStack gap="lg">
          <KapiScale
            label="¿Qué tan probable es que nos recomiendes?"
            min={0}
            max={10}
            {...NPS_ENDS}
            stack="wrap"
            value={nps}
            onChange={setNps}
          />
          <KapiScale label="La atención fue clara" points={LIKERT} value={acuerdo} onChange={setAcuerdo} />
          <KapiScale label="El trámite te resultó…" min={1} max={7} startLabel="Difícil" endLabel="Fácil" />
        </KapiStack>
      </DemoCard>

      <DemoCard title="Caritas y deslizador">
        <KapiStack gap="lg">
          <KapiField label="¿Cómo calificas la atención?">
            <KapiRating icon="face" defaultValue={4} valueLabels={SATISFACCION} onChange={() => {}} />
          </KapiField>
          <KapiSlider
            label="¿Cuánto tiempo esperaste? (minutos)"
            showValue
            defaultValue={null}
            max={60}
            step={10}
            marks
            startLabel="Nada"
            endLabel="Una hora o más"
          />
          <KapiRangeSlider
            label="¿En qué horario te queda mejor?"
            showValue
            defaultValue={[10, 16]}
            min={8}
            max={20}
            step={2}
            marks
            formatValue={(h) => `${h} h`}
          />
        </KapiStack>
      </DemoCard>

      <DemoCard title="Envío con resumen de errores">
        <KapiStack gap="lg">
          <KapiErrorSummary errors={errores} focusOnMount={enviado} />
          <KapiScale
            id="enc-nps"
            label="Recomendación (0 a 10)"
            min={0}
            max={10}
            {...NPS_ENDS}
            value={nps}
            onChange={setNps}
            required
            error={errorDe("enc-nps")}
          />
          <KapiChoiceList
            id="enc-medios"
            label="¿Por dónde hiciste el trámite?"
            multiple
            max={2}
            options={MEDIOS}
            other={{ fieldLabel: "¿Cuál?", maxLength: 60 }}
            help="Puedes elegir hasta dos."
            helpPosition="above"
            value={medios}
            onChange={setMedios}
            otherText={otro}
            onOtherTextChange={setOtro}
            columns={2}
            required
            error={errorDe("enc-medios")}
          />
          <KapiNumberInput
            label="¿Cuánto pagaste por el trámite?"
            help="Con coma o punto; los miles se ponen solos al salir del campo y los decimales quedan como los escribas."
            prefix="$"
            decimals="auto"
            clamp={false}
            value={monto}
            onChange={setMonto}
          />
          <KapiField
            label="Nombre"
            htmlFor="enc-nombre"
            required
            error={errorDe("enc-nombre")}
            // The summary already announces the errors once.
            errorAnnounce={false}
          >
            <KapiInput value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </KapiField>
          <div>
            <KapiButton onClick={enviar}>Enviar</KapiButton>
          </div>
        </KapiStack>
      </DemoCard>

      <DemoCard title="Título de pregunta · labelSize">
        <KapiStack gap="lg">
          <KapiChoiceList
            label="¿Cómo te enteraste del trámite?"
            labelSize="xl"
            help="Elige la que más se acerque."
            helpPosition="above"
            options={MEDIOS}
          />
          <KapiNumberInput
            label="¿Cuántas veces viniste este año?"
            labelSize="xl"
            help="Un número entero."
            helpPosition="above"
            align="start"
            width="xs"
            decimals={0}
            defaultValue={3}
          />
          <KapiMatrix
            label="Califica la atención"
            labelSize="xl"
            rows={ATENCION_FILAS}
            columns={ATENCION_COLUMNAS}
            defaultValue={{ espera: "4" }}
          />
          <KapiInput label="Etiqueta lg" labelSize="lg" help="La ayuda acompaña al tamaño de la etiqueta." />
          <KapiInput label="Etiqueta md, la de siempre" help="La ayuda de siempre." />
        </KapiStack>
      </DemoCard>
    </DemoPage>
  );
};
