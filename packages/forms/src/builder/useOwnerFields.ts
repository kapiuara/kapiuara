import type { KapiFormQuestion, KapiFormSection, KapiFormText } from "../model";
import { isErrorOf } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { ownerKey, useBuilderApi, useBuilderData } from "./builderContext";
import { updateQuestion, updateSection } from "./structureLogic";
import { readText, writeText } from "./textEditLogic";
import type { KapiBuilderOwner, KapiBuilderQuestionPatch, KapiBuilderSectionPatch } from "./types";

/** Cuántas opciones o archivos: no hay medio. */
const WHOLE = new Set(["maxFiles"]);

type Patch = KapiBuilderQuestionPatch & KapiBuilderSectionPatch;

/** Lo que necesita un campo de una pregunta o de una sección: leer, escribir, su `id` y su error. */
export const useOwnerFields = (owner: KapiBuilderOwner, holder: KapiFormQuestion | KapiFormSection) => {
  const { apply, domId, readOnly } = useBuilderApi();
  const { errors, text } = useBuilderData();
  const record = holder as unknown as Record<string, unknown>;

  /** Cambia propiedades. Con `group`, escribir seguido es un solo paso para deshacer. */
  const set = (patch: Patch, group?: string): void =>
    apply(
      (questionnaire, options) =>
        owner.kind === "question"
          ? updateQuestion(questionnaire, owner.questionId, patch)
          : updateSection(questionnaire, owner.sectionId, patch, options),
      { at: owner, ...(group !== undefined && { group: ownerKey(owner, group) }) }
    );
  const errorsAt = (field: string): KapiQuestionnaireBuilderError[] =>
    errors.filter((error) => error.field === field && isErrorOf(error, owner));
  const idOf = (field: string): string => domId(ownerKey(owner, field));

  return {
    set,
    readOnly,
    idOf,
    errorsAt,
    /** El error del campo entero, sin los de una opción o una condición. */
    errorAt: (field: string): string | undefined =>
      errorsAt(field).find((error) => error.itemId === undefined && error.index === undefined)?.message,
    /** Las props de un texto del cuestionario, en el idioma que se edita. */
    textProps: (field: string, { required = false } = {}) => ({
      id: idOf(field),
      value: readText(record[field] as KapiFormText | undefined, text),
      readOnly,
      error: errorsAt(field)[0]?.message,
      errorAnnounce: false,
      onChange: (event: { target: { value: string } }) => {
        const next = writeText(record[field] as KapiFormText | undefined, event.target.value, text);
        set({ [field]: next === "" && !required ? undefined : next } as Patch, field);
      }
    }),
    /** Las props de un número que puede faltar. */
    numberProps: (field: string) => ({
      id: idOf(field),
      value: typeof record[field] === "number" ? (record[field] as number) : null,
      align: "start" as const,
      clamp: false,
      decimals: (WHOLE.has(field) ? 0 : "auto") as number | "auto",
      readOnly,
      error: errorsAt(field)[0]?.message,
      errorAnnounce: false,
      onChange: (value: number | null) => set({ [field]: value ?? undefined } as Patch, field)
    }),
    /** Las props de un interruptor: apagado, la propiedad se quita. */
    switchProps: (field: string) => ({
      id: idOf(field),
      checked: record[field] === true,
      disabled: readOnly,
      invalid: errorsAt(field).length > 0,
      help: errorsAt(field)[0]?.message,
      onChange: (event: { target: { checked: boolean } }) =>
        set({ [field]: event.target.checked || undefined } as Patch)
    })
  };
};

export type OwnerFields = ReturnType<typeof useOwnerFields>;
