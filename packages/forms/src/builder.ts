// La entrada del armador (`@kapiuara/forms/builder`). Va aparte para que quien sólo responde o mira
// resultados no lo descargue.
export { KapiQuestionnaireBuilder } from "./builder/KapiQuestionnaireBuilder";
export type {
  KapiBuilderListOption,
  KapiBuilderLocale,
  KapiBuilderPreviewOptions,
  KapiQuestionnaireBuilderProps
} from "./builder/builderProps";
export { DEFAULT_QUESTIONNAIRE_BUILDER_LABELS } from "./builder/labels";
export type {
  KapiBuilderTypeLabel,
  KapiQuestionnaireBuilderLabels,
  KapiQuestionnaireBuilderLabelsOverride
} from "./builder/labels";
export type { KapiBuilderProperty } from "./builder/propertiesLogic";
export type { KapiBuilderConditionTrouble } from "./builder/conditionLogic";
export type { KapiBuilderMaxLengths, KapiBuilderTextKind } from "./builder/textLimitsLogic";
// Un backend también los necesita: están además en `@kapiuara/forms/logic`.
export { createBuilderIds } from "./builder/idLogic";
export type { KapiBuilderIdsOptions } from "./builder/idLogic";
export type { KapiQuestionnaireBuilderError } from "./builder/builderErrorsLogic";
export type {
  KapiBuilderCreateId,
  KapiBuilderFixed,
  KapiBuilderIdKind,
  KapiBuilderIdRequest,
  KapiBuilderLock,
  KapiBuilderLocks
} from "./builder/types";
