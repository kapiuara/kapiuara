import { useState } from "react";
import { KapiBox, KapiButton, KapiCluster, KapiShell, KapiStack, KapiTitle } from "@kapiuara/ui";
import { KapiQuestionnaireBuilder } from "@kapiuara/forms";
import type { KapiQuestionnaireBuilderError } from "@kapiuara/forms";
import { EMPTY, ERRORS, LISTS, LOCKS, QUESTIONNAIRE } from "./builder";

// `?vista=armador` abre esta pantalla: `&vacio=1` empieza sin nada, `&lectura=1` no deja cambiar y
// `&theme=dark` la muestra oscura. «Guardar» responde con dos errores, como lo haría un servidor.
const params = new URLSearchParams(window.location.search);
const empty = params.get("vacio") === "1";
const NONE: KapiQuestionnaireBuilderError[] = [];

export const BuilderScreen = () => {
  const [questionnaire, setQuestionnaire] = useState(empty ? EMPTY : QUESTIONNAIRE);
  const [errors, setErrors] = useState(NONE);
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    setErrors(NONE);
    window.setTimeout(() => {
      setSaving(false);
      setErrors(empty ? NONE : ERRORS);
    }, 400);
  };
  return (
    <KapiShell theme={params.get("theme") === "dark" ? "dark" : "light"}>
      <KapiCluster justify="center" align="start">
        <KapiBox maxWidth="xl" grow>
          <KapiStack>
            <KapiTitle level={1} size="xl">
              Armar el cuestionario
            </KapiTitle>
            <KapiQuestionnaireBuilder
              questionnaire={questionnaire}
              onChange={setQuestionnaire}
              errors={errors}
              lists={LISTS}
              locks={LOCKS}
              maxConditions={5}
              readOnly={params.get("lectura") === "1"}
              actions={
                <KapiButton loading={saving} onClick={save}>
                  Guardar
                </KapiButton>
              }
            />
          </KapiStack>
        </KapiBox>
      </KapiCluster>
    </KapiShell>
  );
};
