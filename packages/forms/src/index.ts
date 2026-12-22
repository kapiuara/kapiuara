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
