import type { KapiFormQuestion, KapiFormSection, KapiFormText } from "../model";
import { isErrorOf } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { ownerKey, useBuilderApi, useBuilderData } from "./builderContext";
import { updateQuestion, updateSection } from "./structureLogic";
import { readText, writeText } from "./textEditLogic";
import { nearLimit } from "./textLimitsLogic";
import type { KapiBuilderTextKind } from "./textLimitsLogic";
import type { KapiBuilderOwner, KapiBuilderQuestionPatch, KapiBuilderSectionPatch } from "./types";

/** Cuántas opciones o archivos: no hay medio. */
const WHOLE = new Set(["maxFiles"]);

type Patch = KapiBuilderQuestionPatch & KapiBuilderSectionPatch;

/** La ayuda de un texto cerca de su máximo: cuánto va escrito. */
export const useTextLimit = () => {
  const { tx } = useBuilderApi();
  const { maxLengths } = useBuilderData();
  return (kind: KapiBuilderTextKind, value: string): string | undefined => {
    const near = nearLimit(value, maxLengths?.[kind]);
    return near === null ? undefined : tx.textLength(near.length, near.max);
  };
};

/** Lo que necesita un campo de una pregunta o de una sección: leer, escribir, su `id` y su error. */
export const useOwnerFields = (owner: KapiBuilderOwner, holder: KapiFormQuestion | KapiFormSection) => {
  const { apply, domId, readOnly } = useBuilderApi();
  const { errors, text } = useBuilderData();
  const limitHelp = useTextLimit();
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
    /** El error del campo entero, sin los de una opción, una condición o una de `parts`, que se ven en lo suyo. */
    errorAt: (field: string, parts: readonly string[] = []): string | undefined =>
      errorsAt(field).find(
        ({ itemId, index, part }) =>
          itemId === undefined && index === undefined && (part === undefined || !parts.includes(part))
      )?.message,
    /** El error de una parte del campo. */
    partErrorAt: (field: string, part: string): string | undefined =>
      errorsAt(field).find((error) => error.part === part)?.message,
    /** Las props de un texto del cuestionario, en el idioma que se edita. */
    textProps: (field: string, kind: KapiBuilderTextKind, { required = false } = {}) => ({
      id: idOf(field),
      value: readText(record[field] as KapiFormText | undefined, text),
      readOnly,
      help: limitHelp(kind, readText(record[field] as KapiFormText | undefined, text)),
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
