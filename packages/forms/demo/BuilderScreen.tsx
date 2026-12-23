import { useState } from "react";
import { KapiBox, KapiButton, KapiCluster, KapiShell, KapiStack, KapiTitle } from "@kapiuara/ui";
// En una app es `@kapiuara/forms/builder`; el demo lo toma del fuente.
import { KapiQuestionnaireBuilder } from "../src/builder";
import type { KapiQuestionnaireBuilderError } from "../src/builder";
import { EMPTY, ERRORS, LISTS, LOCKS, QUESTIONNAIRE } from "./builder";

// `?vista=armador` abre esta pantalla: `&vacio=1` empieza sin nada, `&lectura=1` no deja cambiar y
// `&largos=1` pone un máximo a los textos, `&listas=1` deja escribir otra lista, `&titulo=fijo` u
// `&titulo=oculto` cambian el del cuestionario, `&portada=0` prueba sin portada y
// `&theme=dark` la muestra oscura. «Guardar» responde con dos errores, como lo haría un servidor.
const params = new URLSearchParams(window.location.search);
const empty = params.get("vacio") === "1";
const title = params.get("titulo");
const limits =
  params.get("largos") === "1"
    ? { "question.title": 60, "question.help": 80, "option.label": 40, "row.label": 40 }
    : undefined;
const HIDDEN_TITLE = ["questionnaire.title"] as const;
const NO_COVER = { cover: false } as const;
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
              maxLengths={limits}
              allowCustomList={params.get("listas") === "1"}
              readOnlyTitle={title === "fijo"}
              hiddenProperties={title === "oculto" ? HIDDEN_TITLE : undefined}
              preview={params.get("portada") === "0" ? NO_COVER : undefined}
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
