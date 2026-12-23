// Barrel público: la lógica (lo mismo que `@kapiuara/forms/logic`) y el recorrido en React, que
// dibuja un cuestionario con los controles de `@kapiuara/ui`.
export * from "./logic";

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
export { KapiQuestionnaireBuilder } from "./builder/KapiQuestionnaireBuilder";
export type {
  KapiBuilderListOption,
  KapiBuilderLocale,
  KapiBuilderPreviewOptions,
  KapiQuestionnaireBuilderProps
} from "./builder/builderProps";
export type { KapiBuilderTypeLabel, KapiQuestionnaireBuilderLabels } from "./builder/labels";
export type { KapiBuilderProperty } from "./builder/propertiesLogic";
export type { KapiBuilderConditionTrouble } from "./builder/conditionLogic";
