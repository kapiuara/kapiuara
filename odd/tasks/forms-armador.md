# forms-armador

Objective: `KapiQuestionnaireBuilder` in `@kapiuara/forms`, to create and edit a `KapiQuestionnaire`. Delivery: its own PR after `graficos-y-detalles`, release forms 0.7.0. Test runner: `pnpm exec vitest run` inside `packages/forms`.

## Specs

Quotes come from the consumer session (`ucu-3d`), which read its current editor. Marked (A) = my assumption.

- S1 Contract with the app: «valor controlado (cuestionario y onChange), errores desde afuera por id y campo, ids generados por la app o con prefijo propio, y lugar para acciones propias. Guardar, conflictos y publicar quedan de nuestro lado.»
- S2 «Necesitamos elegir qué tipos y propiedades ofrece el armador.» Their API has no: «constant_sum, file, consent, imagen y `fixed` en opciones, mezclar, presets, límites de fecha, `multiple` en matriz, `max` en ranking, ni textos por idioma.» What is not offered is never lost: a property already in the questionnaire survives any edit.
- S3 Question actions: add, move up/down, duplicate («queda debajo»), take to another section, remove with confirmation. Section: add, move up/down, remove. «El foco acompaña cada movimiento.»
- S4 Insert anywhere, and move without opening the question. Today: «No se puede insertar en un lugar: siempre al final, y después subir de a uno», «hay que abrirla».
- S5 Options and rows: «Enter agrega, pegar varias líneas agrega todas»; and they can be reordered (today «no se reordenan»).
- S6 Properties per type: «Comunes: título, tipo, ayuda, obligatoria, regla. Número: mínimo y máximo. Escala: desde (0 o 1), hasta (2 a 10) y los textos de los extremos. Opción única: opciones, Otro y su texto, desplegable. Opción múltiple: opciones, Otro, mínimo y máximo. Ordenar: opciones. Matriz: filas, y escala u opciones. Sección: título, texto, repetir por una lista (nombre, si se puede saltear y con qué texto), regla. Cambiar el tipo conserva lo que sirve al nuevo.» Plus the rest of the package's own types and properties, for whoever offers them.
- S7 Conditions, in a question and in a section: «casilla «Mostrar solo en algunos casos», todas/alguna», with a cap given by the app (theirs shows 10), one level. «Cada una: pregunta, comparación según el tipo y valor con el control que corresponde. Solo miran preguntas anteriores; las de una sección repetida, solo desde la misma sección. Si al mover algo una condición queda mirando hacia adelante, se marca el error y no se corrige sola.»
- S8 «Al quitar algo de lo que dependen condiciones se avisa cuántas y se quitan también.»
- S9 Locks: «Una pregunta ya publicada no puede cambiar de tipo ni pasar de una sección repetida a una que no lo es (ni al revés)»; «Convendría poder pasar qué preguntas tienen el tipo fijo, con el motivo.» The builder prevents it on screen and shows the reason. Read-only mode for a closed survey.
- S10 Long surveys: an index, and sections that fold. Today «es una página muy larga, sin índice ni forma de plegar secciones».
- S11 Undo and redo. Today «Sin deshacer: solo descartar todo».
- S12 Summary card per question: «número, título, tipo, Obligatoria, Según otra respuesta, N cosas que corregir». One question open at a time. With external errors, the first question with an error opens and its field takes the focus.
- S13 Preview with the package's own runner, «no guarda nada», and starting from any step. Today: «Para probar una condición hay que ir a la otra pestaña y empezar desde el primer paso.»
- S14 Package rules: composed with `@kapiuara/ui` only, no CSS here (a gap in ui is reported, not patched), labels in neutral Spanish through the package's mechanism, keyboard and screen reader complete (dragging, if any, is never the only way), no business concept (recipients, dates, permissions, templates, publishing).
- S15 First real use (consumer feedback on 0.7.0, forms 0.8.0). Quoted from the consumer:
  - a. «escribir una opción y apretar Enter enseguida a veces lleva el foco al título de la pregunta, y el espacio siguiente cierra la tarjeta. Causa probable: useBuilderFocus tiene un efecto sin dependencias, y el efecto pendiente del render anterior consume el pedido de foco antes de que exista la opción nueva. Lo evitamos con flushSync en onChange; nos gustaría poder sacarlo.»
  - b. «con un índice largo, "Buscar una pregunta" se achica a 17 px de alto (hijo flex que se encoge: columna de 659 px, contenido de 825).»
  - c. «el armador está en el mismo módulo que el recorrido, así que quien solo responde también lo descarga [...]. Una entrada aparte, @kapiuara/forms/builder, lo resuelve.»
  - d. «lists solo admite nombres conocidos; necesitamos escribir uno libre, porque lo conoce solo el sistema externo.»
  - e. «Errores de la escala de una matriz (from, to) y del operador o valor de una condición: se muestran en la escala entera o en el selector de pregunta, no en su campo.»
  - f. «questionnaire.title no se puede ocultar ni dejar de solo lectura.»
  - g. «Falta un largo máximo por campo (título, ayuda, opciones, etiquetas).»
  - h. «preview no acepta cover: false.»
  - i. «Textos con rows={1} y autosize miden 64 px vacíos, y agregan desplazamiento.» (belongs to ui, 2.58.0)
  - j. «Las etiquetas por defecto no se exportan: cambiar un nombre en types u operators obliga a reescribir toda la tabla.»

- S16 (from the visual review of the builder in a real app, relayed by the consumer session on 2026-12-23) — forms 0.9.0
  - a. «Esta sección no tiene preguntas» and «Agregar pregunta» go inside the card of the section.
  - b. An option to put the index and the content in separate panels, and a nested style, without shadow, for the cards when the builder sits inside a card.
  - c. (rewritten, L10) The index is sticky inside the container that scrolls, not the window; its maximum height is the visible height of that container; no scroll of its own when it fits; the current item stays in view while the content scrolls; the wheel passes on to the page when the index reaches its end.
  - d. `KapiQuestionnaireResults`: the note about the minimum of answers and the section headings sit loose on the background.
  - e. An option for the initial value of «Se puede saltear» when the repetition is switched on.

## Tasks

- [x] B1 pure logic, no React: S2 (preservation), S3–S5 operations, S6 type change, S7–S9 rules, S11 history — delegated (parallel to G1 of `graficos-y-detalles`, disjoint surfaces)
- [x] B2 components, demo: S1, S3–S14 — delegated, after B1 is reviewed
- [x] B3 README, CHANGELOG, version, verification, consumer feedback, PR, release 0.7.0 — inline — PR 258, `forms-v0.7.0` on npm; the consumer feedback arrived as B4 (S15)
- [x] B4 first real use: S15 a–h and j — delegated (parallel to N3 of `notificaciones`, separate worktree) — forms 0.8.0
- [x] B5 S15 i in ui — inline, with ui 2.58.0 — PR 261
- [x] B6 second visual review: S16 a, b, d, e — delegated (context backstop) — forms 0.9.0 — PR 263
- [x] B7 sticky index: S16 c — in `KapiSplit`, ui 2.59.0

## Log

- L1 (2026-12-23, user): «dale hace todo en la libira lo que sea las mejroas lascosas metele a ver».
- L2: consumer facts: all its types and properties exist in the model. Its API returns errors by position and it translates them to ids. The draft is validated with fewer rules than the publication, so the builder must accept an incomplete questionnaire at any moment.
- L3 (2026-12-23): B1 done in `packages/forms/src/builder/` (RED 101 failed against stubs, then green). Parent correction, test-first: the copy of a section looks at and quotes its own questions, not the original ones. 104 tests in `src/builder`, tsc and eslint clean. B2 runs next to G2 of `graficos-y-detalles` (disjoint surfaces: `src/results` is G2's).
- L4 (2026-12-23): B2 done. Parent changes: the «+» goes in the actions of each row (a row of its own doubled the height of the list) and the icons come from `lucide-react`, a new optional peer. Review of the logic commit approved with 5 advisories; the screen commit exceeds the reviewer budget, so an independent verifier covered it in Chrome.
- L5: the verifier found 7 blockers, all reproduced as tests (RED 19 failed) and fixed in one batch with the advisories: held Backspace, focus lost when correcting an option (root cause in ui: a field without label is wrapped only while it has an error), other languages of an option, the `repeat` lock of a section that repeats, drafts with missing parts, a rejected change coming back, steps wrongly unreachable in the preview. Forms suite: 952 passed.
- L6 (open, not blocking): an app that applies `onChange` late loses letters of fast typing; repeated question ids are edited by the first one; an error on the scale of a matrix is shown but takes no focus; with `scale.preset` hidden, the range of an NPS question can not be edited; columns → scale → columns drops the columns without asking (undo brings them back); no drag and drop. For ui: keep the wrapper of a field without label, `KapiTextarea rows={1}`, a sticky `KapiToolbar`, `KapiTree searchable`.
- L7 (2026-12-23): recheck in Chrome: the 7 blockers are fixed, no regression in paste or typing speed. Review of the correction commit approved. Open, not blocking: after several rejected characters the earlier undo steps are gone, and redo offers the rejected text.
- L8 (2026-12-23, consumer session): the builder replaced its own editor, «con los 11 tipos, condiciones, matriz y secciones repetidas; un cuestionario existente se guarda idéntico». Ten findings, in S15; «1, 2 y 3 son los que más importan» (a, b, c).
- L9 (2026-12-23): B4 verified by an independent verifier in Chrome and by a native review (one correction, approved). Two blockers, both fixed test first: a list name that starts like a known one could not be typed, and with an app that answers late the answer to the letter before Enter was taken for the one to Enter, so the focus went to the title and the next space closed the card. After the fix, 0 of 24 runs of the verifier's script did it (delays of 100 to 300 ms, keys every 70 to 160 ms). Four minor findings of the two reviews were fixed too. Known limit, documented: text typed before a late app answers is lost. The original race with an app that answers at once was reproduced only in a test, never in Chrome.
- L10 (2026-12-23, consumer session): the window was 1366×768 and the scroll is the one of the `main` of `KapiAppFrame` (`layout="flow"`, `surface="inset"`), with a header, status and tabs above the builder; 15 questions in 4 sections. The end of an index that does not fit must be reachable, so it keeps its own scroll. «That replaces our "single scroll" request.»
- L11 (2026-12-23): B6. RED: 13 tests failed before the code, 3 of them for an error of the test itself. 1004 tests pass; seen in Chrome at 1366, 1280 and 390, light and dark. The printed results keep 6 pages, but the padding of the heading cards moves some page breaks. The preview does not follow `surface`: the runner draws its own cards.
- L12 (2026-12-23): forms 0.9.1. The verifier of `KapiBlockEditor` (ui 2.59.0) found that a late error of another block took the focus in the middle of a word; the builder had the same defect. RED: 1 test failed; now the error is announced and marked, and the focus moves only when no text field is in use. Two older tests sent a second error with the focus still in a field: they now leave the field first, as when pressing «Guardar».
- L13 (2026-12-23, user): «dale arreglá los límites que quedaron del armador». Two limits of 0.9.1: an error that arrived while typing did not open after leaving the field, and its announcement did not name the question. Decision: leaving the field still moves nothing (opening another card between the press and the release of a click can lose the click); the toolbar gets a button that goes to each error in order, and the announcement names the place. forms 0.10.0.
