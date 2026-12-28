# Changelog — @kapiuara/forms

## 0.11.1 — 2026-12-28

### Corregido

- Armador: al cambiar la lista de una sección que contiene a otra, la de adentro quedaba apuntando a la lista anterior y sus
  preguntas no se veían nunca. Ahora vuelve a ser una sección repetida común.
- Vista previa: la sección de adentro no aparecía si la app daba elementos de ejemplo para una sola de las dos listas.

## 0.11.0 — 2026-12-28

### Agregado

- **Una sección repetida dentro de otra:** `repeatFor.within: { section, key }` pone, después de cada elemento de una sección
  repetida, los de otra que le corresponden (cada materia seguida de sus docentes). Los pasos, la numeración, los errores y el
  avance siguen ese orden. Sin `within`, todo queda igual. Un backend que valide los mismos cuestionarios tiene que sumar los
  casos de `testdata/logic/nested.json`.
- `validateQuestionnaire`: código `invalid_within`, cuando la sección no va justo después de la que la contiene.
- Armador: `lists[].within: { list, key }` dice que una lista depende de otra, y ofrece "Dentro de cada elemento de…".

### Corregido

- Armador: "Solo lectura", sin tilde.

## 0.10.3 — 2026-12-28

### Cambiado

- **Comillas comunes en los textos visibles:** «Otro» pasa a "Otro", y lo mismo al quitar un elemento y en las ayudas del armador. Una prueba que espere el texto anterior hay que actualizarla.

## 0.10.2 — 2026-12-27

### Corregido

- Armador: el total del índice no coincidía con el de las secciones. Una sección vacía ya no se cuenta dos
  veces, y debajo del total se lee lo que falta en el cuestionario mismo («Título del cuestionario: Escribe
  el título.»).

## 0.10.1 — 2026-12-27

### Corregido

- Recorrido: con `@kapiuara/ui` 2.68 o posterior, una fecha escrita que no es válida no deja avanzar. Antes
  se seguía con la respuesta anterior. El foco va a la pregunta.

## 0.10.0 — 2026-12-23

### Agregado

- Armador: con errores a la vista, la barra suma «Ir al error» o «Ir a los errores (N)». Cada clic abre
  y enfoca el siguiente, en el orden del cuestionario, y después del último vuelve al primero. Sirve
  para los que llegaron mientras se escribía, que no mueven el foco. Texto: `goToErrors`.

### Cambiado

- Armador: el aviso para lectores de pantalla de un error que llega mientras se escribe dice dónde
  está («3. Motivo: Muy largo»). Texto: `errorIn`.

## 0.9.1 — 2026-12-23

### Corregido

- Armador: un error de `errors` que llega mientras la persona escribe ya no le saca el foco. Con una
  validación que tarda, el resto de la palabra terminaba en otro campo. Ahora se anuncia y se marca, y
  el foco se mueve sólo si no hay un campo de texto en uso.

## 0.9.0 — 2026-12-23

Todo es aditivo en la API: el modelo, el evaluador y el recorrido no cambian. Cambia cómo se ven el
armador y los resultados.

### Agregado

- Armador: `surface` dice sobre qué se apoya. `"page"` (por defecto), tarjetas sobre el fondo;
  `"panels"`, el índice en una tarjeta y el contenido en otra; `"nested"`, sin sombras, para ponerlo
  dentro de una tarjeta de la app.
- Armador: `defaultAllowNotApplicable`, cómo empieza «Se puede saltear un elemento» al activar la
  repetición de una sección.

### Cambiado

- Armador: la tarjeta de una sección contiene sus preguntas, que ya no llevan sombra, y «Agregar
  pregunta» al final. En una sección vacía, el aviso también va adentro.
- Resultados: la nota del mínimo de respuestas va en la tarjeta «Respuestas», y el título de cada
  sección, con sus cantidades, en una tarjeta. Los niveles de encabezado no cambian.

## 0.8.0 — 2026-12-23

El armador pasa a su propia entrada. El modelo, el evaluador, el recorrido y los resultados no cambian.

### Rompe

- **`KapiQuestionnaireBuilder` se importa de `@kapiuara/forms/builder`**, con `createBuilderIds` y todos
  los tipos `KapiBuilder*` y `KapiQuestionnaireBuilder*`. La raíz ya no los exporta: cambia
  `from "@kapiuara/forms"` por `from "@kapiuara/forms/builder"` en esos nombres. Un backend los sigue
  teniendo en `/logic`. Quien sólo responde o mira resultados ya no descarga el armador ni
  `lucide-react`.

### Agregado

- Errores de una parte de un campo (`part`): los extremos de la escala de una matriz, y la comparación
  o el valor de una condición, se ven en su control y toman el foco.
- `maxLengths`: el largo máximo de cada clase de texto. No corta: avisa cerca, y pasado es un error.
- `allowCustomList`: escribir el nombre de una lista que no está en `lists`.
- `readOnlyTitle`, y `"questionnaire.title"` en `hiddenProperties`.
- `preview` acepta `cover`: con `false`, la vista previa empieza sin portada.
- `DEFAULT_QUESTIONNAIRE_BUILDER_LABELS`, y `labels` se combina también dentro de las tablas (`types`,
  `operators`, `scalePresets`, `conditionProblems`): alcanza con lo que cambia.

### Corregido

- Escribir y apretar Enter enseguida podía llevar el foco al título de la pregunta, y el espacio
  siguiente la cerraba. Ya no hace falta `flushSync` en `onChange`: quítalo.
- Si la app aplica un cambio tarde o lo rechaza, el foco espera donde está en vez de ir a ese título.
- Con un índice largo, su buscador ya no se achica.
- Un error del cuestionario en un campo que no se muestra se ve arriba; antes no se veía.
- Un error de la escala entera de una matriz toma el foco.

## 0.7.0 — 2026-12-23

Todo es aditivo: el modelo, el evaluador, el recorrido y los resultados no cambian.

### Agregado

- **`KapiQuestionnaireBuilder`**: la pantalla para armar un cuestionario, con secciones, preguntas de
  todos los tipos, opciones, condiciones, índice con buscador, deshacer y rehacer, y vista previa con
  el recorrido de verdad. Es controlado (`questionnaire`, `onChange`) y no guarda ni publica. Acepta
  borradores incompletos y dice qué falta en cada pregunta.
- La app decide qué se ofrece (`types`, `hiddenProperties`, `lists`, `maxConditions`), qué ya no se
  puede cambiar (`locks`) y le pasa los errores de su API (`errors`), que se ven en su campo.
- **`createBuilderIds`**, también en `/logic`: los ids que usa el armador si la app no pasa `createId`.
- `lucide-react` pasa a ser un peer opcional, por los íconos del armador. Ya lo pide `@kapiuara/ui`.

## 0.6.0 — 2026-12-23

Pide `@kapiuara/ui` 2.55.0. No cambia ningún tipo: la app no toca nada.

### Cambiado

- Resultados: las barras de un porcentaje llegan siempre a 100 %, así que un 75 % no ocupa todo el
  ancho; el valor va entero después de su barra y la columna de rótulos se ajusta al más largo.
- Resultados: en una matriz de escala (la que trae promedio) los colores siguen el orden de la
  escala. Si va en tabla, el lado y sus respuestas quedan debajo del nombre de la fila, y en un
  teléfono cada fila es una tarjeta en vez de deslizarse de costado.
- Resultados: un orden con filtro lleva una fila por lado, no dos columnas por lado: el nombre del
  corte ya no alarga los encabezados.
- Resultados: las respuestas del total y del corte van en un renglón, y una pregunta las repite sólo
  si no son las de su sección.
- Resultados: un filtro que no entra en la barra se guarda en «Más filtros»; antes las acciones de la
  app bajaban solas a otro renglón.
- El desplegable opcional se vacía sólo con «Borrar mi respuesta», como las demás preguntas; antes
  mostraba también la X del campo. La tecla Retroceso ya no lo vacía.

## 0.5.0 — 2026-12-23

Todo es aditivo: el modelo, el evaluador, los casos de contrato y el recorrido no cambian.

### Agregado

- **`KapiQuestionnaireResults`**: la pantalla de resultados de un cuestionario, con participación,
  filtros controlados por la app y una tarjeta por pregunta, por sección. No pide ni calcula nada:
  los porcentajes y promedios se muestran con el texto que llega.
- **`KapiQuestionResult`**: los resultados de una sola pregunta. Dibuja cada tipo a su manera
  (opciones, escala, número, fecha, matriz, orden, texto) y pone el total y el corte en el mismo
  gráfico.
- **«No hay suficientes respuestas» es un caso propio** (`kind: "absent"`), por pregunta y por lado:
  no puede llevar cifras, y un corte sin detalle no tapa al total.
- La app suma lo suyo sin que el paquete conozca sus reglas: campos propios en la barra de filtros
  (`filterFields`, `activeFilterFields`, `onClearFilters`), el resumen del corte (`cutSummary`), su
  nombre (`cutLabel`) y sus acciones (`actions`).
- Los tipos de los datos (`KapiQuestionnaireResultsData` y sus partes) y los textos
  (`DEFAULT_QUESTIONNAIRE_RESULTS_LABELS`, `KapiQuestionnaireResultsLabels`).

## 0.4.0 — 2026-12-22

Ajustes de aspecto del recorrido, pedidos por una app que lo usa en una encuesta real. Necesita
`@kapiuara/ui` 2.54.0 o posterior (cambia el rango del peer). El evaluador, el modelo y los casos
de contrato no cambian.

### Cambiado

- **El título de cada pregunta es la etiqueta del control con `labelSize="xl"`**, no un texto
  aparte: el espacio hasta el control y la ayuda acompañan el tamaño, en todos los tipos de
  pregunta (antes el título quedaba pegado al desplegable, al número, a la fecha y al orden, y la
  ayuda chica a su lado). El peso pasa de 600 a 700, el de toda etiqueta.
- **La pregunta numérica va a la izquierda en un campo angosto** (160 px), junto a su título.
- **«Borrar mi respuesta» es un enlace** alineado con el borde del control, sin la caja que lo
  corría hacia adentro. Su texto toma el tamaño de letra de la página.
- **Matriz con escala: los textos de los extremos van en el encabezado de la primera y la última
  columna**, no agregados a la ayuda, que queda sólo con lo que escribió quien armó la encuesta.
  Siguen formando parte del nombre accesible de cada opción.
- El demo suma una matriz con escala opcional.

## 0.3.0 — 2026-12-22

Lo que encontró una app al integrar el recorrido de la 0.2.0 en una encuesta real. Sin las opciones
nuevas el recorrido se comporta igual, salvo tres cosas: el `id` de los controles de una sección
repetida cambia de forma, el título de cada pregunta es más grande y el cambio de paso ya no falla
donde no hay `scrollIntoView`. El evaluador y los casos de contrato no cambian.

### Agregado

- **«Borrar mi respuesta»**: una pregunta opcional ya respondida de sí o no, opción única (tarjetas
  o desplegable), escala, matriz de una opción por fila u orden muestra un botón que la deja sin
  responder. Esos controles no volvían a «sin responder» por su cuenta, así que un toque por error
  quedaba como respuesta. `onChange` recibe las respuestas sin esa clave y el foco pasa al control.
  El texto es `labels.clearAnswer` («Borrar mi respuesta») y el nombre accesible le suma el título
  de la pregunta. Una obligatoria no lo ofrece; los demás tipos se vacían desde su propio control
  (borrando, desmarcando o quitando el archivo). El desplegable opcional además pasa `clearable` a
  `KapiSelect`.
- **`questionSurface`** (`"plain"` de entrada, o `"card"`): con `"card"` cada pregunta del paso va
  en su propia `KapiCard`, para ver dónde termina una cuando hay varias por paso. El encabezado, el
  resumen de errores, los bloques informativos y los botones quedan fuera. Exporta el tipo
  `KapiQuestionSurface`.
- **Los textos de error reciben la pregunta** como último argumento, para decir «Escribe un número»
  o «Escribe una fecha válida» según el tipo. `errorRequired`, `errorFormat`, `errorOption`,
  `errorOther` y `errorIncomplete` aceptan un texto o una función de la pregunta (tipo
  `KapiQuestionnaireErrorText`, exportado); `errorTooLong`, `errorRange`, `errorCount`, `errorSum` y
  `errorSize` la reciben después de sus números. Los textos y las funciones escritos para la 0.2.0
  compilan y dicen lo mismo.
- El demo dibuja las preguntas sueltas o en tarjetas (`?surface=card`).

### Cambiado

- **El título de cada pregunta es más grande** que sus opciones y que su ayuda (`KapiText` `xl`,
  seminegrita, dentro de la etiqueta o la leyenda del control). Es el aspecto de siempre del
  recorrido, sin prop: en un cuestionario la pregunta es lo principal. El nombre accesible de cada
  control no cambia.
- **El `id` de los controles en una sección repetida** pasa de `prefijo-pregunta@elemento` a
  `prefijo-pregunta-elemento`, con el elemento codificado (cada carácter que no es letra sin acento
  ni número va como `_` + su código hexadecimal + `_`). Fuera de una sección repetida es el mismo.
  Quien buscaba un control por ese `id` armado a mano tiene que usar el que recibe `renderQuestion`.
- Para un tipo distinto en TypeScript: `KapiQuestionnaireLabels["errorFormat"]` (y los otros cuatro
  textos de error sin números) ya no es `string` sino `string | (pregunta) => string`. Pasar un
  texto sigue compilando; leerlo de un `KapiQuestionnaireLabels` propio como `string` pide
  distinguirlo. En `DEFAULT_QUESTIONNAIRE_LABELS` siguen tipados como `string`.

### Corregido

- **Ids con espacios en una sección repetida.** Con un elemento `C 1`, el control llevaba
  `id="…-puntaje@C 1"` y `aria-labelledby="…-puntaje@C 1-label"`, que el navegador parte en dos ids:
  la escala y el sí o no quedaban sin nombre y sin descripción, y el enlace del resumen de errores
  no llegaba al campo. Valía para cualquier carácter que un `id` no admite y para todos los tipos de
  pregunta. La clave de la respuesta no cambia (`formItemKey` sigue igual).
- **El cambio de paso ya no falla donde no hay `scrollIntoView`** (jsdom): el recorrido llamaba a
  `heading.scrollIntoView(...)` sin comprobar que existiera y rompía las pruebas de quien lo usa.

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
