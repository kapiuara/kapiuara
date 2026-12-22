# Changelog — @kapiuara/forms

## 0.2.0 — 2026-12-22

El recorrido se deja llevar desde afuera (el paso, los errores de una API, el texto del envío
fallido) y se cierran las observaciones que quedaron abiertas de la 0.1.0. Sin las props nuevas, el
recorrido se comporta como en la 0.1.0. Los 144 casos de contrato de la 0.1.0 siguen iguales, byte
por byte; hay 11 nuevos.

### Agregado

- Una escala de más de siete puntos (NPS 0–10) usa `KapiScale stack="wrap"`: en un teléfono envuelve en renglones en vez de apilar una caja por punto.
- **El paso controlado**: `step` / `defaultStep` / `onStepChange` en `KapiQuestionnaireRunner`. El
  paso es un número que se puede escribir en una URL (`-1` la portada, `0` el primer paso, el que
  sigue al último la revisión), así el botón Atrás vuelve al paso anterior y un borrador se retoma
  donde quedó. Un paso pedido más allá del primero incompleto se recorta a ese, y el recorte se
  avisa. El recorte es para lo que se pide desde afuera y se responde una sola vez: una app que
  todavía no aplicó la corrección no ve recortar el mismo número en cada render, y si `value`
  cambia desde afuera con el pedido recortado todavía en `step` (un borrador que llega después), se
  resuelve de nuevo. `onStepChange` recibe además la clave estable del paso (`seccion`, `seccion.pregunta`,
  `@elemento`) y el motivo del cambio (`navigation`, `clamp`, `shift`, `errors`). Exporta
  `KAPI_QUESTIONNAIRE_COVER_STEP` y los tipos `KapiQuestionnaireStepChange` y
  `KapiQuestionnaireStepReason`.
- **Errores de afuera**: `errors` (`KapiQuestionnaireError`: `{ sectionId, elementId?, questionId,
message }`) y `onErrorsChange`. Cuando llegan, por ejemplo de una API que respondió 422, el
  recorrido va al paso del primero, muestra cada mensaje en su campo y en el resumen, que toma el
  foco, y lo quita cuando la persona cambia esa respuesta. Los de una pregunta oculta o que no
  existe se ignoran, y también una entrada que no es un error (`null`). «Llegar» es traer un error
  que la lista anterior no tenía, o una lista con errores después de que un envío terminó: mientras
  el envío está en curso, la misma lista en un arreglo nuevo no mueve nada.
- **El texto del envío fallido**: `onSubmit` puede rechazar con un `KapiQuestionnaireSubmitError`,
  cuyo mensaje reemplaza el texto del aviso, y la prop `submitError` deja que lo ponga la app
  (`""`, `false` y `null` son «sin valor»). Cualquier otro rechazo muestra el texto de siempre. En
  el último paso con `review={false}`, el aviso no se dibuja mientras el paso muestra su resumen de
  errores: hay un solo anuncio a la vez.
- Al volver a la portada (con `step`), el foco va a su encabezado.
- Casos de contrato: `unicode.json` (9) y `matrix.json` (2). Son 155 en total.
- El README trae la tabla de los códigos de `validateQuestionnaire`, y el demo lleva el paso en la
  URL y simula un 422.

### Cambiado

- **Los textos se recortan y se comparan igual que en Go.** `cleanFormText` y la comparación de una
  respuesta de texto con el `value` de una regla usaban `trim()` y `toLowerCase()`, que difieren de
  `strings.TrimSpace` y `strings.ToLower` en cuatro casos: U+0085 ahora se recorta, U+FEFF ya no se
  recorta, una `Σ` al final da `σ` (no `ς`) y `İ` da `i` (sin punto combinable). Un backend en Go
  ya decidía así; ahora el front decide lo mismo. Lo mismo vale para lo que
  `validateQuestionnaire` considera un texto vacío.
- **`validateQuestionnaire` marca las plantillas que no resuelven**: `unknown_pipe` para un
  `{{algo}}` que no nombra ninguna pregunta y `element_outside_repeated` para `{{element.label}}`
  fuera de una sección repetida. Antes pasaban y la persona veía la plantilla escrita tal cual. Un
  cuestionario que las tenga deja de ser publicable hasta corregirlas.
- **`validateQuestionnaire` marca `shuffleSections: true`** con `shuffle_sections`. El tipo ya lo
  prohibía; faltaba para el JSON que no pasó por el tipo.
- **`migrateQuestionnaire` rechaza un objeto sin lista `sections`** con `not_a_questionnaire`. Antes
  alcanzaba con que trajera `schemaVersion`.
- **Con `shuffleQuestions`, los bloques `info` conservan su lugar** y sólo las preguntas se mezclan
  entre los lugares que quedan. En una sección mezclada **que tiene bloques informativos**, el orden
  que le toca a cada semilla cambia; en las demás queda igual que en la 0.1.0.

- **Requiere `@kapiuara/ui >= 2.53.0`** (antes `>= 2.52.1`): el recorrido usa las props nuevas de
  esa versión y deja sus arreglos propios.
- **La pregunta de archivo tiene una sola lista, dentro del control** (`KapiFileUpload` controlado).
  Muestra los archivos que ya estaban en la respuesta, con su tamaño si se conoce, los que están
  subiendo y los que fallaron. Antes eran un texto «Subiendo…» suelto y una lista aparte para los
  de un borrador. Lo que recibe y devuelve `onUpload` y lo que guarda la respuesta no cambian.
- **Una subida que falla queda en la lista como fallida**, con el mensaje (`labels.fileUploadError`)
  y un botón «Reintentar» que vuelve a llamar a `onUpload` con el mismo archivo. Antes el mensaje
  salía como error del campo y el archivo quedaba en la lista como si estuviera bien. La falla la
  anuncia su fila, una vez; el error de validación lo sigue anunciando sólo el resumen del paso.
- En una pregunta de un solo archivo, elegir otro saca al anterior de la respuesta en el momento,
  no cuando termina la subida del nuevo.
- Mientras el recorrido envía, la lista de archivos no admite quitar ni reintentar.
- **Con `maxFiles`, elegir más archivos de los que caben toma sólo los primeros** hasta completar
  el máximo; el resto no se sube. Antes se subían y se guardaban todos.
- `labels.fileRemove` y `labels.fileUploading` se pasan al control, que arma el texto: de
  `fileRemove` se usa lo que va antes del nombre («Quitar») y de `fileUploading` el texto sin los
  puntos suspensivos. En `fileRemove` el nombre tiene que ir al final: si va en otro lugar, el
  botón lleva el texto del control. Los textos nuevos de la lista («Subido», «Reintentar», «No se pudo subir»)
  son los de `KapiFileUpload` y se cambian con `KapiLocaleProvider` (clave `fileUpload`).
- **La pregunta de número** usa `decimals="auto"` y `clamp={false}` de `KapiNumberInput`. Se ve
  igual que antes (30 se lee «30», el rango es un error del evaluador y no un ajuste), y ahora
  conserva hasta diez decimales en vez de seis.
- **Matriz, ordenar y repartir muestran la ayuda arriba del control**, entre el título y las
  opciones, como el resto de las preguntas. Antes quedaba abajo.

### Quitado (rompe)

- `labels.fileAttached`: nombraba la lista aparte de archivos de un borrador, que ya no existe.
  Quien la pasaba en `labels` la borra.

### Arreglado

- `validateQuestionnaire` lanzaba un `TypeError` ante una sección, pregunta, opción, fila o
  condición que no fuera un objeto (`null`, un número), y ante un `value` de condición que no fuera
  texto. Ahora no lanza nunca: devuelve `not_an_object` con la ruta, también en modo borrador.
- El campo de «Otro» del recorrido cortaba el texto a 500 unidades UTF-16 y no a 500 puntos de
  código, que es lo que admite el evaluador: 300 emoji no entraban. Ya no usa el `maxLength` nativo.

### Sin cambios, y documentado

- Una matriz obligatoria a medias da `incomplete` y no se guarda, así que volver a evaluar `cleaned`
  da `required`. Es lo que hace el evaluador de origen, y cambiarlo rompería el contrato: queda
  escrito en el README y fijado por `matrix.json`.

## 0.1.0 — 2026-12-22

La versión tiene dos mitades: la lógica (`@kapiuara/forms/logic`) y el
recorrido en React (la raíz del paquete).

### Agregado

- **El modelo** (`KapiQuestionnaire`): secciones, preguntas, opciones y reglas, como JSON con
  `schemaVersion: 1`. Catorce tipos de pregunta en una unión discriminada por `type`: texto corto y
  largo, número, fecha, sí/no, opción única y múltiple (con «Otro»), escala (NPS, Likert 5 y 7,
  diferencial semántico), matriz, ordenar, repartir un total, archivo, consentimiento y bloque
  informativo. Textos por idioma (`KapiFormText`) y secciones que se repiten por una lista que da
  la app.
- **El evaluador** (`evaluateQuestionnaire`): qué se muestra, qué hay que corregir, qué se guarda y
  qué número lleva cada pregunta. `checkFormAnswer` revisa una sola respuesta.
- **Lo que se deriva**: `getFormProgress` y `listFormSteps` (por sección o por pregunta).
- **Estructura**: `validateQuestionnaire` (con modo borrador) y `migrateQuestionnaire`, que lanza
  `KapiFormSchemaError` ante una versión del esquema que no entiende.
- **Textos**: `resolveText` para elegir el idioma y `pipeText` para las plantillas `{{id}}` y
  `{{element.label}}`.
- **Mezcla**: `shuffleItems`, determinista por semilla, con «Otro» y las opciones `fixed` en su
  lugar.
- **Casos de contrato** en `testdata/logic`: 144 casos que viajan en el paquete para que un backend
  valide igual que el front.
- La entrada `@kapiuara/forms/logic` no importa React ni `@kapiuara/ui`, y `check:package` lo
  verifica sobre el tarball: ningún paquete importado y ningún chunk con `"use client"`.
- **El recorrido** (`KapiQuestionnaireRunner`), en la raíz del paquete: dibuja un cuestionario con
  los controles de `@kapiuara/ui`, un paso por sección o por pregunta (`mode`), con «Anterior»,
  avance, numeración del evaluador, textos con plantillas, mezclas por semilla (`seed`), secciones
  repetidas con «No corresponde», validación por paso con resumen de errores que toma el foco,
  revisión antes de enviar con «Editar» por sección, y envío de las respuestas limpias. Las
  preguntas de archivo suben con `onUpload`, que pone la app, y `renderQuestion` deja dibujar un
  tipo a medida.
- **La portada** (`KapiQuestionnaireCover`): título, presentación, cantidad de preguntas, tiempo
  estimado y si es anónimo. El recorrido la muestra primero; `cover={false}` la saltea.
- **Los estados terminales** (`KapiQuestionnaireStatus`, `KAPI_QUESTIONNAIRE_STATUSES`):
  `submitted`, `closed`, `not_open`, `already_answered`, `not_found` y `expired`, sobre `KapiEmpty`.
- **El borrador** (`useQuestionnaireDraft`): las respuestas en `localStorage`, con descarte por
  versión, por vencimiento y por forma, y el motivo del descarte.
- **Los textos** (`DEFAULT_QUESTIONNAIRE_LABELS`): todo lo que dice el recorrido, la portada, la
  revisión, los estados y los errores, en español neutro, reemplazable con `labels`.
- La raíz abre con `"use client"`; `/logic` no. El paquete no trae hoja de estilos.
- Un demo (`pnpm --filter @kapiuara/forms dev`) con todos los tipos de pregunta.
