import { useState } from "react";
import { KapiBarChart } from "../../src/components/data/KapiBarChart";
import { KapiSaveStatus } from "../../src/components/feedback/KapiSaveStatus";
import { KapiConstantSum } from "../../src/components/inputs/KapiConstantSum";
import { KapiMatrix } from "../../src/components/inputs/KapiMatrix";
import { KapiRankList } from "../../src/components/inputs/KapiRankList";
import { validateConstantSum } from "../../src/components/inputs/constantSumLogic";
import { KapiStack } from "../../src/components/layout/KapiStack";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const SERVICIOS = [
  { id: "atencion", label: "Atención en ventanilla" },
  { id: "web", label: "Trámites por la web" },
  { id: "tiempos", label: "Tiempos de respuesta" }
] as const;
const ACUERDO = [
  { id: "1", label: "Muy en desacuerdo" },
  { id: "2", label: "En desacuerdo" },
  { id: "3", label: "Neutral" },
  { id: "4", label: "De acuerdo" },
  { id: "5", label: "Muy de acuerdo" }
] as const;
type Servicio = (typeof SERVICIOS)[number]["id"];
type Acuerdo = (typeof ACUERDO)[number]["id"];

const AVISOS = [
  { id: "correo", label: "Avisos por correo" },
  { id: "sms", label: "Avisos por mensaje" }
] as const;
const FRECUENCIA = [
  { id: "nunca", label: "Nunca" },
  { id: "a-veces", label: "A veces" },
  { id: "siempre", label: "Siempre" }
] as const;
type Aviso = (typeof AVISOS)[number]["id"];
type Frecuencia = (typeof FRECUENCIA)[number]["id"];

const PRIORIDADES = [
  { id: "horarios", label: "Ampliar horarios", description: "Atención por la tarde" },
  { id: "turnos", label: "Turnos en línea" },
  { id: "avisos", label: "Avisos por correo" },
  { id: "pagos", label: "Más medios de pago" }
] as const;
type Prioridad = (typeof PRIORIDADES)[number]["id"];

const CANALES = [
  { id: "web", label: "Web" },
  { id: "telefono", label: "Teléfono" },
  { id: "presencial", label: "En persona" }
] as const;
type Canal = (typeof CANALES)[number]["id"];

const SUMA_ERROR = {
  required: "Reparte los 100 puntos.",
  under: "Faltan puntos por repartir.",
  over: "Te pasaste del total."
};

/** Fixed clock: the relative time of the save status must not change between captures. */
const AHORA = new Date("2026-03-10T12:00:00");
const GUARDADO = new Date("2026-03-10T11:58:00");

/** Second batch of survey controls: matrix (both narrow layouts), ranking, constant sum, save status and diverging results. */
export const SurveyGridsDemo = () => {
  const [matriz, setMatriz] = useState<Partial<Record<Servicio, Acuerdo>>>({ atencion: "4" });
  const [lectura, setLectura] = useState<Partial<Record<Aviso, Frecuencia>>>({ correo: "siempre" });
  const [orden, setOrden] = useState<Prioridad[]>(["turnos", "horarios", "pagos", "avisos"]);
  const [reparto, setReparto] = useState<Partial<Record<Canal, number>>>({ web: 50, telefono: 30 });
  const motivo = validateConstantSum({ value: reparto, total: 100, required: true });

  return (
    <DemoPage
      title="Encuesta · grillas y orden"
      subtitle="Matriz de preguntas, orden de preferencia, reparto de un total, estado del guardado y resultados en barras divergentes."
    >
      <DemoCard title="Matriz">
        <KapiStack gap="md">
          <KapiSaveStatus status="saved" savedAt={GUARDADO} now={AHORA} />
          <KapiMatrix
            label="¿Qué tan de acuerdo estás con cada afirmación?"
            help="Una respuesta por fila."
            narrowLayout="inline"
            rows={SERVICIOS}
            columns={ACUERDO}
            value={matriz}
            onChange={setMatriz}
            invalidRows={["tiempos"]}
            required
          />
          {/* Sin `narrowLayout`: en un contenedor angosto queda la lista por defecto, una pregunta por fila. */}
          <KapiMatrix
            label="¿Con qué frecuencia lees cada aviso?"
            rows={AVISOS}
            columns={FRECUENCIA}
            value={lectura}
            onChange={setLectura}
          />
        </KapiStack>
      </DemoCard>
      <DemoCard title="Orden y reparto">
        <KapiStack gap="lg">
          <KapiRankList
            label="Ordena las mejoras según tu prioridad"
            help="Cuentan las tres primeras."
            helpPosition="above"
            options={PRIORIDADES}
            max={3}
            value={orden}
            onChange={setOrden}
          />
          <KapiConstantSum
            label="Reparte 100 puntos entre los canales que usas"
            options={CANALES}
            total={100}
            unit="pts"
            value={reparto}
            onChange={setReparto}
            invalid={motivo !== null}
            error={motivo ? SUMA_ERROR[motivo] : undefined}
          />
          <KapiSaveStatus status="error" onRetry={() => {}} />
        </KapiStack>
      </DemoCard>
      <DemoCard title="Resultados">
        <KapiBarChart
          title="Acuerdo por afirmación"
          categories={SERVICIOS.map((s) => s.label)}
          series={[
            { id: "1", label: "Muy en desacuerdo", values: [4, 10, 18] },
            { id: "2", label: "En desacuerdo", values: [8, 14, 22] },
            { id: "3", label: "Neutral", values: [12, 16, 20] },
            { id: "4", label: "De acuerdo", values: [40, 36, 26] },
            { id: "5", label: "Muy de acuerdo", values: [36, 24, 14] }
          ]}
          diverging
        />
      </DemoCard>
    </DemoPage>
  );
};
