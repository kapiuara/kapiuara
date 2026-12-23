// La entrada sin React del paquete: el modelo, el evaluador y sus ayudantes. La puede importar un
// script, un backend en Node o un Server Component. No importa `react` ni `@kapiuara/ui` por
// ningún camino, y el build falla si llegara a llevar "use client".
export * from "./model";
export * from "./answerLogic";
export * from "./evaluateLogic";
export * from "./textLogic";
export * from "./shuffleLogic";
export * from "./schemaLogic";
// Del armador, lo que un backend necesita igual: crear ids válidos y describir errores y bloqueos.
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
