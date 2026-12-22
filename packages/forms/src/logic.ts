// La entrada sin React del paquete: el modelo, el evaluador y sus ayudantes. La puede importar un
// script, un backend en Node o un Server Component. No importa `react` ni `@kapiuara/ui` por
// ningún camino, y el build falla si llegara a llevar "use client".
export * from "./model";
export * from "./answerLogic";
export * from "./evaluateLogic";
export * from "./textLogic";
export * from "./shuffleLogic";
export * from "./schemaLogic";
