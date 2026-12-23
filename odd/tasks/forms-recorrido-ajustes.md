# forms-recorrido-ajustes

Objective: what the consumer session found integrating `KapiQuestionnaireRunner` 0.2.0 in its survey app. Branch `feat/forms-0.3`. Delivery: `single-pr`, release `@kapiuara/forms` 0.3.0. Test runner: `pnpm exec vitest run` inside `packages/forms`.

## Specs

- S1 (defect, blocks adoption) «ids con espacios. `fieldId` usa `formItemKey(questionId, elementId)` tal cual; con un elemento `C 1` queda `id="_r_20_-puntaje@C 1"` y `aria-labelledby="_r_20_-puntaje@C 1-label"`, que el navegador parte en dos ids. El radiogroup de la escala queda con nombre vacío y se pierde también la descripción (`aria-describedby`).» «Nuestros códigos de elemento vienen de otros sistemas y admiten espacios. Pedido: codificar el id del DOM (o usar un índice).» Applies to every question type inside a repeated section.
- S2 (missing, blocks adoption) «Falta poder borrar una respuesta opcional. … sí/no, opción única, escala, matriz y ordenar no ofrecen volver a «sin responder», y el desplegable no pasa `clearable`. Hoy tenemos un botón «Borrar mi respuesta» en las no obligatorias ya respondidas; sin eso, un toque por error queda como respuesta.» «Pedido: que el Runner lo haga con un texto en `labels` (`clearAnswer`).»
- S3 «Mensajes según el tipo: `errorFormat`, `errorRange`, `errorOption` y `errorIncomplete` no reciben la pregunta. Nuestra API distingue «Escribe un número», «Escribe una fecha válida», «Responde todas las filas», «Ordena todas las opciones». Alcanza con pasar la pregunta como último argumento, sin romper lo actual.»
- S4 «El título de la pregunta se ve más chico que sus opciones (y la ayuda más todavía): en una encuesta la pregunta es lo principal. Un tamaño mayor para el título dentro del Runner.»
- S5 «Separación entre preguntas: con varias por paso quedan muy juntas y cuesta ver dónde termina una. Opción de dibujar cada una en su tarjeta (`questionSurface="card"` o parecido).»
- S6 «`heading.scrollIntoView(...)` se llama sin comprobar que exista: en jsdom tira un error y rompe las pruebas de quien lo use.»

## Tasks

- [x] R1 S1–S6 — delegated (context backstop). Package suite 665 passed, tsc, eslint, prettier, build and check-package on the 0.3.0 tarball green.
- [x] R2 verification and release 0.3.0 — inline. PR 253, on npm.

## Log

- L1 (2026-12-22, user): «dale ahce todo metele vos todo pero deicel a la otra seion y qeu de feedback y publica y reivsa todo lo necesario vos hace lo de kapiuara». The specs quote the consumer session's report of the same day.
- L2: the package has no CSS of its own and composes `@kapiuara/ui`; if S4 or S5 need something ui lacks (a label size on the controls, a surface), the writer reports the gap and it goes to ui first. Results move to forms 0.4.
- L3: R1 result. S1: DOM id from `formFieldId` (`fieldIdLogic.ts`), element encoded as `_<hex>_` per non-alphanumeric character; answer keys untouched. S2: `clearAnswer` on optional answered yes/no, single choice, scale, single matrix and ranking. S3: the question is the last argument of every error label. S4: the title is a `KapiText size="xl"` inside the label (new default, no prop). S5: `questionSurface="card"`. S6: guarded. ui gaps left for later: no label size prop on the controls, fixed legend-to-control gap, ghost button without a flush option.
