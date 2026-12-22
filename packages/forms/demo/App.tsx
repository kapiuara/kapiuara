import { useEffect, useState } from "react";
import {
  KapiBox,
  KapiButton,
  KapiCallout,
  KapiCluster,
  KapiSegmented,
  KapiShell,
  KapiStack,
  KapiTitle
} from "@kapiuara/ui";
import {
  KAPI_QUESTIONNAIRE_STATUSES,
  KapiQuestionnaireRunner,
  KapiQuestionnaireStatus,
  KapiQuestionnaireSubmitError,
  useQuestionnaireDraft,
  validateQuestionnaire
} from "@kapiuara/forms";
import type {
  KapiFormAnswers,
  KapiFormFile,
  KapiFormMode,
  KapiQuestionSurface,
  KapiQuestionnaireError,
  KapiQuestionnaireStatusValue,
  KapiQuestionnaireStepChange
} from "@kapiuara/forms";
import { DEMO_LISTS, DEMO_QUESTIONNAIRE } from "./questionnaire";

// Lo que se puede fijar desde la URL, para mirar un estado sin recorrer todo:
// `?theme=dark`, `?mode=question`, `?surface=card` (cada pregunta en su tarjeta), `?status=closed`,
// `?paso=2` (el paso: 0 o nada es la portada), `?fail=1` (el envío falla), `?fail=red` (falla con un texto propio) y `?fail=422` (la «API»
// rechaza dos respuestas).
const params = new URLSearchParams(window.location.search);
const initialTheme = params.get("theme") === "dark" ? "dark" : "light";
const initialMode: KapiFormMode = params.get("mode") === "question" ? "question" : "section";
const initialSurface: KapiQuestionSurface = params.get("surface") === "card" ? "card" : "plain";
const statusParam = params.get("status");
const initialStatus = KAPI_QUESTIONNAIRE_STATUSES.find((status) => status === statusParam) ?? null;
const failParam = params.get("fail");

/** El paso que dice la URL: `?paso=1` es el primero, y sin `paso` es la portada. */
const readStep = (): number => Number(new URLSearchParams(window.location.search).get("paso") ?? 0) - 1;

/** Escribe el paso en la URL. Un paso nuevo suma una entrada al historial; una corrección la reemplaza. */
const writeStep = (step: number, replace: boolean) => {
  const url = new URL(window.location.href);
  if (step < 0) url.searchParams.delete("paso");
  else url.searchParams.set("paso", String(step + 1));
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
};

/** Lo que respondería una API con un 422: dos respuestas rechazadas, una en una sección repetida. */
const REJECTED: KapiQuestionnaireError[] = [
  {
    sectionId: "sobre_ti",
    questionId: "visitas",
    message: "Según el registro de la biblioteca no viniste tantas veces: revisa el número."
  },
  {
    sectionId: "por_sala",
    elementId: "silenciosa",
    questionId: "mejora",
    message: "Este texto tiene un enlace, y no se aceptan enlaces."
  }
];

const problems = validateQuestionnaire(DEMO_QUESTIONNAIRE);

/** La «subida» del demo: espera un momento y devuelve los datos del archivo, sin mandarlo a ningún lado. */
const fakeUpload = (file: File): Promise<KapiFormFile> =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve({ id: crypto.randomUUID(), name: file.name, size: file.size }), 600);
  });

export const App = () => {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [mode, setMode] = useState<KapiFormMode>(initialMode);
  const [surface, setSurface] = useState<KapiQuestionSurface>(initialSurface);
  const [status, setStatus] = useState<KapiQuestionnaireStatusValue | null>(initialStatus);
  const [sent, setSent] = useState<KapiFormAnswers | null>(null);
  const [step, setStep] = useState(readStep);
  const [rejected, setRejected] = useState<KapiQuestionnaireError[]>([]);
  const [answers, setAnswers, draft] = useQuestionnaireDraft({
    key: "forms-demo:borrador",
    questionnaire: DEMO_QUESTIONNAIRE,
    version: "demo-1"
  });

  // El botón Atrás del navegador (o del teléfono) vuelve al paso anterior.
  useEffect(() => {
    const onPop = () => setStep(readStep());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const changeStep = (next: number, change: KapiQuestionnaireStepChange) => {
    setStep(next);
    writeStep(next, change.reason !== "navigation");
  };

  const submit = async (cleaned: KapiFormAnswers) => {
    setRejected([]);
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    if (failParam === "1") throw new Error("El demo se pidió con ?fail=1");
    if (failParam === "red") {
      throw new KapiQuestionnaireSubmitError(
        "No hay conexión. No se envió nada: puedes reintentar sin que tus respuestas se dupliquen."
      );
    }
    if (failParam === "422") {
      // Un 422 no es un envío caído: la promesa termina bien y los errores van por `errors`.
      setRejected(REJECTED);
      return;
    }
    setSent(cleaned);
    draft.clear();
    setStatus("submitted");
  };

  return (
    <KapiShell theme={theme}>
      <KapiCluster justify="center" align="start">
        <KapiBox maxWidth="reading">
          <KapiStack density="relaxed">
            <KapiCluster justify="between">
              <KapiTitle level={1} size="xl">
                Biblioteca del barrio
              </KapiTitle>
              <KapiCluster>
                <KapiSegmented
                  aria-label="Recorrido"
                  size="sm"
                  items={[
                    { id: "section", label: "Por sección" },
                    { id: "question", label: "Por pregunta" }
                  ]}
                  value={mode}
                  onChange={setMode}
                />
                <KapiSegmented
                  aria-label="Preguntas"
                  size="sm"
                  items={[
                    { id: "plain", label: "Sueltas" },
                    { id: "card", label: "En tarjetas" }
                  ]}
                  value={surface}
                  onChange={setSurface}
                />
                <KapiSegmented
                  aria-label="Tema"
                  size="sm"
                  items={[
                    { id: "light", label: "Claro" },
                    { id: "dark", label: "Oscuro" }
                  ]}
                  value={theme}
                  onChange={setTheme}
                />
              </KapiCluster>
            </KapiCluster>

            {problems.length > 0 && (
              <KapiCallout tone="danger" title="El cuestionario del demo no es válido">
                {problems.map((problem) => `${problem.path}: ${problem.code}`).join(" · ")}
              </KapiCallout>
            )}
            {draft.discarded !== null && (
              <KapiCallout tone="warning">
                Había un borrador guardado que ya no sirve ({draft.discarded}): empiezas de cero.
              </KapiCallout>
            )}

            {status === null && (
              <KapiCluster justify="between">
                <KapiCallout>
                  El paso está en la URL (<code>?paso=</code>): prueba el botón Atrás del navegador.
                </KapiCallout>
                <KapiButton size="sm" variant="outline" onClick={() => setRejected([...REJECTED])}>
                  Simular un 422
                </KapiButton>
              </KapiCluster>
            )}

            {status !== null ? (
              <KapiStack>
                <KapiQuestionnaireStatus
                  status={status}
                  action={
                    <KapiButton
                      onClick={() => {
                        setStatus(null);
                        setSent(null);
                      }}
                    >
                      Responder de nuevo
                    </KapiButton>
                  }
                />
                {sent !== null && (
                  <KapiCallout title="Lo que recibió onSubmit">
                    <code>{JSON.stringify(sent)}</code>
                  </KapiCallout>
                )}
              </KapiStack>
            ) : (
              <KapiQuestionnaireRunner
                key={mode}
                questionnaire={DEMO_QUESTIONNAIRE}
                lists={DEMO_LISTS}
                mode={mode}
                questionSurface={surface}
                seed="persona-de-ejemplo"
                value={answers}
                onChange={setAnswers}
                onSubmit={submit}
                onUpload={fakeUpload}
                step={step}
                onStepChange={changeStep}
                errors={rejected}
                onErrorsChange={setRejected}
                cover={{ anonymous: true, estimatedMinutes: 5 }}
                saveStatus="saved"
              />
            )}
          </KapiStack>
        </KapiBox>
      </KapiCluster>
    </KapiShell>
  );
};
