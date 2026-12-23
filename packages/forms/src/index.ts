// Barrel público: la lógica, el recorrido y los resultados en React, con los controles de
// `@kapiuara/ui`. El armador es otra entrada (`@kapiuara/forms/builder`): por eso no se reexporta
// `./logic` entero, que trae además lo que un backend usa del armador.
export * from "./model";
export * from "./answerLogic";
export * from "./evaluateLogic";
export * from "./textLogic";
export * from "./shuffleLogic";
export * from "./schemaLogic";

export { KapiQuestionnaireRunner } from "./runner/KapiQuestionnaireRunner";
export type {
  KapiQuestionnaireRunnerProps,
  KapiQuestionnaireSaveStatus,
  KapiQuestionnaireStepChange,
  KapiQuestionnaireStepReason
} from "./runner/KapiQuestionnaireRunner";
export type { KapiQuestionSurface } from "./runner/questions/QuestionField";
export { KAPI_QUESTIONNAIRE_COVER_STEP } from "./runner/stepLogic";
export type { KapiQuestionnaireError } from "./runner/externalErrorsLogic";
export { KapiQuestionnaireSubmitError } from "./runner/submitLogic";
export type {
  KapiQuestionRender,
  KapiQuestionRenderContext,
  KapiQuestionnaireUpload,
  KapiQuestionnaireUploadContext
} from "./runner/questions/types";

export { KapiQuestionnaireCover } from "./runner/KapiQuestionnaireCover";
export type {
  KapiQuestionnaireCoverOptions,
  KapiQuestionnaireCoverProps
} from "./runner/KapiQuestionnaireCover";

export { KAPI_QUESTIONNAIRE_STATUSES, KapiQuestionnaireStatus } from "./runner/KapiQuestionnaireStatus";
export type {
  KapiQuestionnaireStatusProps,
  KapiQuestionnaireStatusValue
} from "./runner/KapiQuestionnaireStatus";

export { useQuestionnaireDraft } from "./runner/useQuestionnaireDraft";
export type {
  UseQuestionnaireDraftOptions,
  UseQuestionnaireDraftResult
} from "./runner/useQuestionnaireDraft";

export { DEFAULT_QUESTIONNAIRE_LABELS } from "./runner/labels";
export type {
  KapiQuestionnaireErrorText,
  KapiQuestionnaireLabels,
  KapiQuestionnaireLimit
} from "./runner/labels";

export { KapiQuestionnaireResults } from "./results/KapiQuestionnaireResults";
export type { KapiQuestionnaireResultsProps } from "./results/KapiQuestionnaireResults";
export { KapiQuestionResult } from "./results/KapiQuestionResult";
export type { KapiQuestionResultProps } from "./results/KapiQuestionResult";
export { DEFAULT_QUESTIONNAIRE_RESULTS_LABELS } from "./results/labels";
export type { KapiQuestionnaireResultsLabels } from "./results/labels";
export type {
  KapiAbsentResult,
  KapiDateResult,
  KapiMatrixResult,
  KapiMatrixResultRow,
  KapiNumberResult,
  KapiOptionsResult,
  KapiQuestionnaireResultsData,
  KapiRankingResult,
  KapiRankingResultItem,
  KapiResultAbsenceReason,
  KapiResultDetail,
  KapiResultFilter,
  KapiResultFilterOption,
  KapiResultFilterValue,
  KapiResultOption,
  KapiResultParticipation,
  KapiResultQuestion,
  KapiResultSection,
  KapiResultSectionCounts,
  KapiResultSectionSide,
  KapiResultTexts,
  KapiScaleResult,
  KapiTextResult
} from "./results/types";
