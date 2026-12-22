import { useState } from "react";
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
  useQuestionnaireDraft,
  validateQuestionnaire
} from "@kapiuara/forms";
import type {
  KapiFormAnswers,
  KapiFormFile,
  KapiFormMode,
  KapiQuestionnaireStatusValue
} from "@kapiuara/forms";
import { DEMO_LISTS, DEMO_QUESTIONNAIRE } from "./questionnaire";

// Lo que se puede fijar desde la URL, para mirar un estado sin recorrer todo:
// `?theme=dark`, `?mode=question`, `?status=closed`, `?fail=1` (el envío falla).
const params = new URLSearchParams(window.location.search);
const initialTheme = params.get("theme") === "dark" ? "dark" : "light";
const initialMode: KapiFormMode = params.get("mode") === "question" ? "question" : "section";
const statusParam = params.get("status");
const initialStatus = KAPI_QUESTIONNAIRE_STATUSES.find((status) => status === statusParam) ?? null;
const failSubmit = params.get("fail") === "1";

const problems = validateQuestionnaire(DEMO_QUESTIONNAIRE);

/** La «subida» del demo: espera un momento y devuelve los datos del archivo, sin mandarlo a ningún lado. */
const fakeUpload = (file: File): Promise<KapiFormFile> =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve({ id: crypto.randomUUID(), name: file.name, size: file.size }), 600);
  });

export const App = () => {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [mode, setMode] = useState<KapiFormMode>(initialMode);
  const [status, setStatus] = useState<KapiQuestionnaireStatusValue | null>(initialStatus);
  const [sent, setSent] = useState<KapiFormAnswers | null>(null);
  const [answers, setAnswers, draft] = useQuestionnaireDraft({
    key: "forms-demo:borrador",
    questionnaire: DEMO_QUESTIONNAIRE,
    version: "demo-1"
  });

  const submit = async (cleaned: KapiFormAnswers) => {
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    if (failSubmit) throw new Error("El demo se pidió con ?fail=1");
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
                seed="persona-de-ejemplo"
                value={answers}
                onChange={setAnswers}
                onSubmit={submit}
                onUpload={fakeUpload}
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
