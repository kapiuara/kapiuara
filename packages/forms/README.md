# @kapiuara/forms

Motor de cuestionarios: un **modelo** que se guarda como JSON, un **evaluador puro** que decide qué se
muestra, qué está mal y qué se guarda, una **tabla de casos** que cualquier backend puede correr
para validar igual, un **recorrido en React** que dibuja el cuestionario con los controles de
`@kapiuara/ui`, la **pantalla de resultados**, que dibuja los que ya calculó un servidor, y el
**armador**, donde una persona escribe el cuestionario. No conoce ningún negocio: no sabe quién
responde ni dónde se guardan las respuestas.

> **Estado: 0.8.0.** Qué cambió en cada versión está en `packages/forms/CHANGELOG.md`, en el
> repositorio (el archivo no viaja en el paquete publicado).

## Entradas

| Entrada                   | Qué trae                                            | Necesita                             |
| ------------------------- | --------------------------------------------------- | ------------------------------------ |
| `@kapiuara/forms/logic`   | El modelo, el evaluador y sus ayudantes. Sin React. | Nada.                                |
| `@kapiuara/forms`         | Lo mismo, el recorrido y los resultados, en React.  | `react`, `react-dom`, `@kapiuara/ui` |
| `@kapiuara/forms/builder` | El [armador](#el-armador), en React.                | Lo mismo y `lucide-react`            |

El armador va aparte para que quien sólo responde no lo descargue.

Los cuatro peers son opcionales para el gestor de paquetes porque `/logic` no usa ninguno: un script,
un backend en Node o un Server Component la importan sin instalar React. El paquete no tiene
dependencias de runtime.

```ts
import { evaluateQuestionnaire, validateQuestionnaire } from "@kapiuara/forms/logic";

const problemas = validateQuestionnaire(cuestionario); // [] si se puede publicar
const { visible, errors, cleaned, numbering } = evaluateQuestionnaire(cuestionario, respuestas, listas);
```

## El modelo

Un cuestionario (`KapiQuestionnaire`) tiene secciones, cada sección tiene preguntas, y las preguntas
de opciones tienen opciones. Las reglas (`visibleIf`) deciden cuándo se muestra una sección o una
pregunta. Todo es JSON: no hay funciones ni fechas adentro.

```json
{
  "schemaVersion": 1,
  "id": "satisfaccion-2026",
  "title": { "es": "Encuesta de satisfacción", "en": "Satisfaction survey" },
  "description": "Te lleva unos cinco minutos.",
  "sections": [
    {
      "id": "general",
      "title": "Sobre ti",
      "questions": [
        { "id": "intro", "type": "info", "title": "Tus respuestas son anónimas." },
        { "id": "nombre", "type": "short_text", "title": "¿Cómo quieres que te llamemos?" },
        {
          "id": "acepta",
          "type": "consent",
          "title": "Consentimiento",
          "statement": "Acepto participar.",
          "required": true
        },
        {
          "id": "uso",
          "type": "single_choice",
          "title": "{{nombre}}, ¿con qué frecuencia usas el servicio?",
          "required": true,
          "presentation": "buttons",
          "shuffleOptions": true,
          "other": true,
          "otherLabel": "Otra",
          "options": [
            { "id": "diario", "label": "Todos los días" },
            { "id": "semanal", "label": "Todas las semanas" },
            { "id": "nunca", "label": "Nunca", "fixed": true }
          ]
        },
        {
          "id": "motivos",
          "type": "multiple_choice",
          "title": "¿Para qué lo usas?",
          "min": 1,
          "max": 2,
          "options": [
            { "id": "trabajo", "label": "Trabajo" },
            { "id": "estudio", "label": "Estudio" },
            { "id": "ocio", "label": "Ocio" }
          ],
          "visibleIf": {
            "combine": "all",
            "conditions": [{ "question": "uso", "operator": "is_not", "value": "nunca" }]
          }
        },
        {
          "id": "recomienda",
          "type": "scale",
          "title": "¿Lo recomendarías?",
          "preset": "nps",
          "from": 0,
          "to": 10
        }
      ]
    },
    {
      "id": "por_area",
      "title": "{{element.label}}",
      "repeatFor": { "list": "areas", "allowNotApplicable": true, "notApplicableLabel": "No la usé" },
      "questions": [
        {
          "id": "atencion",
          "type": "matrix",
          "title": "¿Cómo fue la atención?",
          "rows": [
            { "id": "rapidez", "label": "Rapidez" },
            { "id": "trato", "label": "Trato" }
          ],
          "scale": { "from": 1, "to": 5, "fromLabel": "Mala", "toLabel": "Muy buena" }
        },
        {
          "id": "mejora",
          "type": "long_text",
          "title": "¿Qué mejorarías?",
          "visibleIf": {
            "combine": "any",
            "conditions": [{ "question": "recomienda", "operator": "lte", "value": "6" }]
          }
        }
      ]
    },
    {
      "id": "cierre",
      "title": "Para terminar",
      "visibleIf": { "combine": "all", "conditions": [{ "question": "recomienda", "operator": "answered" }] },
      "questions": [
        {
          "id": "prioridades",
          "type": "ranking",
          "title": "Ordena las dos más importantes",
          "max": 2,
          "options": [
            { "id": "precio", "label": "Precio" },
            { "id": "calidad", "label": "Calidad" },
            { "id": "soporte", "label": "Soporte" }
          ]
        },
        {
          "id": "reparto",
          "type": "constant_sum",
          "title": "Reparte 100 puntos",
          "total": 100,
          "options": [
            { "id": "precio", "label": "Precio" },
            { "id": "calidad", "label": "Calidad" }
          ]
        },
        { "id": "desde", "type": "date", "title": "¿Desde cuándo lo usas?", "max": "2026-12-31" },
        { "id": "cuantos", "type": "number", "title": "¿Cuántas personas lo usan contigo?", "min": 0 },
        { "id": "volveria", "type": "yes_no", "title": "¿Volverías a elegirlo?" },
        {
          "id": "adjunto",
          "type": "file",
          "title": "Adjunta una captura",
          "maxFiles": 2,
          "maxSizeMb": 5,
          "accept": ["image/*"]
        }
      ]
    }
  ]
}
```

### Tipos de pregunta

Es una unión discriminada por `type` (`KapiFormQuestion`): cada tipo trae sólo sus campos. Todas
comparten `id`, `title`, `help`, `required` y `visibleIf`.

| `type`            | Campos propios                                                     | Responde con                   |
| ----------------- | ------------------------------------------------------------------ | ------------------------------ |
| `short_text`      | —                                                                  | `text` (hasta 500)             |
| `long_text`       | —                                                                  | `text` (hasta 5000)            |
| `number`          | `min`, `max`                                                       | `number`                       |
| `date`            | `min`, `max` (`AAAA-MM-DD`)                                        | `date`                         |
| `yes_no`          | —                                                                  | `yesNo`                        |
| `single_choice`   | `options`, `other`, `otherLabel`, `presentation`, `shuffleOptions` | `option` (+ `other`)           |
| `multiple_choice` | `options`, `other`, `otherLabel`, `min`, `max`, `shuffleOptions`   | `options` (+ `other`)          |
| `scale`           | `from`, `to`, `fromLabel`, `toLabel`, `preset`                     | `number` (entero)              |
| `matrix`          | `rows`, y `options` o `scale`; `multiple`                          | `rows`                         |
| `ranking`         | `options`, `max`                                                   | `order`                        |
| `constant_sum`    | `options`, `total`                                                 | `amounts`                      |
| `file`            | `maxFiles`, `accept`, `maxSizeMb`                                  | `files` (`{ id, name, size }`) |
| `consent`         | `statement`                                                        | `accepted`                     |
| `info`            | —                                                                  | nada: se lee, no se responde   |

- **«Otro»** es la opción que escribe la persona. Su id es siempre `other` (`KAPI_FORM_OTHER_ID`) y
  ninguna opción propia puede llamarse así.
- **Escalas con nombre** (`preset`): `nps` es 0 a 10, `likert5` es 1 a 5, `likert7` es 1 a 7
  (`KAPI_FORM_SCALE_PRESETS`); `semantic` (diferencial semántico) deja el rango a quien la arma. El
  `preset` dice cómo se dibuja; lo que se valida es `from` y `to`, siempre enteros entre 0 y 10.
- **Matriz**: las columnas son `options` o una `scale`, nunca las dos. Con `multiple: true` cada
  fila admite varias opciones (la celda responde con `options`).
- **Archivo**: la subida la hace la app. La respuesta guarda sólo `id`, `name` y `size` de cada
  archivo ya subido; `accept` es una pista para el selector y el evaluador no lo revisa.
- **Consentimiento**: `required` quiere decir «hay que aceptarlo». No aceptar es no responder.
- **Las secciones no se mezclan nunca**: una regla lee respuestas de secciones anteriores. El tipo
  declara `shuffleSections?: never` para que escribirlo sea un error.

### Secciones repetidas

`repeatFor: { list }` hace que una sección se responda una vez por cada elemento de una lista que da
la app (`KapiFormLists`: `{ areas: [{ id, label }] }`). El paquete no sabe qué son esos elementos.
Con `allowNotApplicable`, la persona puede saltear un elemento.

**Una dentro de otra.** Con `within`, después de cada elemento de una sección repetida van los de otra que
le corresponden: cada materia seguida de sus docentes. Las dos listas llegan planas, y `key` es el dato de
`context` que trae el id del elemento que lo contiene.

```ts
const secciones = [
  { id: "materia", title: "{{element.label}}", repeatFor: { list: "materias" }, questions: [] },
  {
    id: "docente",
    title: "{{element.label}}",
    repeatFor: { list: "docentes", within: { section: "materia", key: "materia" } },
    questions: []
  }
];
const listas: KapiFormLists = {
  materias: [{ id: "m1", label: "Álgebra" }],
  docentes: [{ id: "ana-m1", label: "Ana", context: { materia: "m1" } }]
};
```

- El orden de los pasos, los números, los errores y el avance salen de ahí. Un elemento sin ninguno adentro
  sigue de largo, y uno que apunta a un id que no existe no se muestra.
- Lo que va dentro de un elemento salteado, o de una sección oculta, no se pregunta ni se guarda.
- Los ids no se repiten en una lista: quien está en dos materias va dos veces, con dos ids.
- Las respuestas se guardan igual que siempre, por sección y elemento.
- La de adentro va justo después de la que la contiene, o de otra que también va adentro. En cualquier otro
  lugar da `invalid_within` al publicar y se recorre como una sección repetida común.
- Una condición de adentro no mira las respuestas del elemento que la contiene.

### Respuestas

```ts
const respuestas: KapiFormAnswers = {
  answers: { nombre: { text: "Ana" }, uso: { option: "other", other: "Cada tanto" } },
  repeated: {
    por_area: {
      ventas: { answers: { atencion: { rows: { rapidez: { number: 4 } } } } },
      soporte: { notApplicable: true }
    }
  }
};
```

## El evaluador

`evaluateQuestionnaire(cuestionario, respuestas, listas?)` recorre el cuestionario en orden y
devuelve:

- `visible`: cada sección que se muestra (una vez, o una por elemento) con sus preguntas visibles.
- `errors`: lo que hay que corregir, con un código estable y sus números (`params`).
- `cleaned`: sólo lo visible y válido, normalizado. Es lo que se guarda.
- `numbering`: el número de cada pregunta visible, por `formItemKey(id, elemento)`. Los bloques
  informativos no llevan número y lo oculto no deja huecos.

Las reglas:

- Una pregunta oculta no se exige, y lo respondido en algo oculto se descarta.
- Una respuesta inválida da un error, no se guarda y **no cuenta** para las reglas que siguen.
- Una condición mira sólo respuestas válidas y visibles de preguntas anteriores. Sin respuesta,
  todo operador es falso, `is_not` incluido.
- Los textos se comparan sin espacios a los costados y sin distinguir mayúsculas. `value` siempre es
  texto: `"yes"`/`"no"`, `"7.5"`, `"2026-03-01"`, el id de una opción.
- Los textos se guardan sin espacios a los costados ni caracteres de control, y su largo se cuenta
  en puntos de código Unicode (un emoji cuenta uno).
- «Espacio» y «minúscula» son los de Go, que es donde corre el evaluador de origen, y no los de
  `trim()` y `toLowerCase()` de JavaScript (ver [Unicode](#unicode-igual-que-go)).
- Lo que no está en el cuestionario se descarta: preguntas, filas, opciones de un reparto,
  elementos que no están en la lista.
- Una opción múltiple se guarda en el orden de la pregunta, con «Otro» al final.
- Una matriz obligatoria pide todas las filas; una opcional puede quedar a medias. Una obligatoria
  a medias da `incomplete` y, como toda respuesta inválida, no se guarda: `cleaned` no la trae, así
  que **volver a evaluar `cleaned` da `required`**, no `incomplete`. El evaluador de origen hace lo
  mismo, y guardar las filas sueltas sería guardar una respuesta inválida. Quien necesite el código
  original evalúa las respuestas tal como llegaron, no las limpias.
- Una sección repetida sin su lista, o con la lista vacía, no se muestra. Dentro de ella, una
  condición lee las respuestas del mismo elemento o las de una sección que no se repite.
- El resultado sale en el orden del cuestionario y no depende de ninguna mezcla.

### Unicode, igual que Go

Un backend en Go recorta con `strings.TrimSpace` y pasa a minúsculas con `strings.ToLower`. El
evaluador hace exactamente lo mismo, en los mismos lugares (al limpiar un texto y al comparar una
respuesta de texto con el `value` de una regla), porque JavaScript difiere en cuatro casos:

| Caso                             | Go, y este evaluador                 | `trim()` / `toLowerCase()`   |
| -------------------------------- | ------------------------------------ | ---------------------------- |
| U+0085 (salto de línea de C1)    | Es un espacio: se recorta.           | No lo recorta.               |
| U+FEFF (marca de orden de bytes) | No es un espacio: se conserva.       | Lo recorta.                  |
| `Σ` al final de una palabra      | `σ`: cada letra se pasa por separado | `ς`, la sigma final.         |
| `İ` (U+0130, I con punto)        | `i`                                  | `i` más un punto combinable. |

Los espacios son los de `unicode.IsSpace`: U+0009 a U+000D, U+0020, U+0085, U+00A0, U+1680, U+2000 a
U+200A, U+2028, U+2029, U+202F, U+205F y U+3000. Un backend en otro lenguaje tiene que usar esa
misma lista; los casos de `testdata/logic/unicode.json` lo fijan.

### Operadores

| Operador   | Sirve para                                  |
| ---------- | ------------------------------------------- |
| `is`       | texto, número, escala, fecha, sí/no, opción |
| `is_not`   | los mismos que `is`                         |
| `contains` | texto (una parte) y opción múltiple (un id) |
| `gte`      | número, escala y fecha                      |
| `lte`      | número, escala y fecha                      |
| `answered` | cualquier pregunta que se responde          |

La tabla exacta por tipo es `KAPI_FORM_OPERATORS_BY_TYPE`.

### Códigos de error

Los errores no traen texto: traen un código y, cuando hace falta, los números para completarlo. El
texto lo pone quien dibuja. La columna de la derecha es el código del evaluador de origen en el que
se basó este contrato, para quien tenga que adaptar un backend.

| Código       | Cuándo                                                                     | `params`     | Origen        |
| ------------ | -------------------------------------------------------------------------- | ------------ | ------------- |
| `required`   | Una pregunta obligatoria y visible quedó sin responder.                    | —            | `obligatoria` |
| `format`     | La respuesta no tiene la forma de su tipo.                                 | —            | `formato`     |
| `too_long`   | El texto supera el largo.                                                  | `max`        | `largo`       |
| `range`      | Número, escala o fecha fuera de sus límites; un monto negativo.            | `min`, `max` | `rango`       |
| `option`     | Una opción que no existe o está repetida.                                  | —            | `opcion`      |
| `other`      | Se eligió «Otro» sin escribir el texto.                                    | —            | `otro`        |
| `count`      | Cantidad de opciones, de ítems ordenados o de archivos fuera de lo pedido. | `min`, `max` | `cantidad`    |
| `incomplete` | Faltan filas de una matriz obligatoria o ítems por ordenar.                | —            | `incompleta`  |
| `sum`        | Los montos no suman el total.                                              | `total`      | (nuevo)       |
| `size`       | Un archivo supera el tamaño.                                               | `maxSizeMb`  | (nuevo)       |

`checkFormAnswer(pregunta, valor)` revisa una sola respuesta, sin mirar visibilidad ni
obligatoriedad: es lo que usa un campo para validarse al salir de él.

### Avance y pasos

- `getFormProgress(evaluacion)`: respondidas sobre las que se pueden responder, en total y por
  sección.
- `listFormSteps(evaluacion, "section" | "question")`: los pasos del recorrido. Una sección repetida
  da un paso por elemento; un elemento salteado conserva su paso, sin preguntas.

## Textos por idioma y plantillas

Todo texto que ve la persona es un `KapiFormText`: una cadena, o un mapa por idioma.
`resolveText(texto, locale, respaldo?)` elige: el locale exacto, su idioma, el de respaldo, y si no
hay ninguno, el primero.

Un texto puede nombrar una respuesta anterior con `{{id}}`. `pipeText(texto, respuestas,
cuestionario, opciones)` la reemplaza por lo que se lee: el texto de la opción, el número, la fecha
tal como vino, «Sí»/«No» con los textos que se le pasen. Si no hay respuesta queda vacío. Dentro de
una sección repetida se lee primero la respuesta del mismo elemento, y `{{element.label}}` es el
elemento actual. Lo que no nombra una pregunta queda escrito como estaba. No hay expresiones ni
HTML: el resultado es texto plano.

## Mezcla

`shuffleItems(items, semilla)` devuelve los ítems en otro orden, siempre el mismo para la misma
semilla: quien vuelve a un cuestionario a medias lo encuentra igual. «Otro» y las opciones con
`fixed: true` conservan su lugar. La semilla la arma la app, por ejemplo con el id de quien responde
y el de la pregunta.

`shuffleOptions` y `shuffleQuestions` son de presentación: el evaluador no los mira. Una sección con
`shuffleQuestions` no puede tener reglas ni plantillas entre sus propias preguntas, porque mezcladas
una podría salir antes que aquella de la que depende. Los bloques `info` de una sección mezclada
conservan su lugar: sólo las preguntas se reparten entre los lugares que quedan.

## Estructura y versiones

- `validateQuestionnaire(cuestionario, { draft? })` devuelve las reglas rotas como
  `{ path, code }` (`sections[0].questions[1].title`, `missing_title`). Una lista vacía quiere decir
  que se puede publicar. Con `draft: true` revisa sólo versión, ids, tipos, nombres de lista y que
  cada cosa sea un objeto. **No lanza nunca**: se le puede pasar un JSON recién leído, tenga la
  forma que tenga.
- `migrateQuestionnaire(valor)` recibe un cuestionario guardado y lo devuelve en la versión actual
  del esquema. Hoy hay una sola (`schemaVersion: 1`). Lanza `KapiFormSchemaError` con
  `unsupported_version` ante una versión que no entiende (dice cuál encontró y cuál soporta) y con
  `not_a_questionnaire` si el valor no es un objeto, no trae `schemaVersion` o no trae una lista
  `sections`.

Los ids llevan minúsculas, números y guion bajo, hasta 40 caracteres, y son permanentes: son la
clave de las respuestas.

### Códigos de problema

Lo que devuelve `validateQuestionnaire` en `code` (`KapiFormSchemaIssueCode`). Los marcados con
**B** también se revisan en un borrador.

| Código                     | Cuándo                                                                         |
| -------------------------- | ------------------------------------------------------------------------------ |
| `unsupported_version` B    | `schemaVersion` no es la que entiende este paquete.                            |
| `not_an_object` B          | Una sección, pregunta, opción, fila o condición no es un objeto (`null`, `7`). |
| `invalid_id` B             | Un id con algo más que minúsculas, números y guion bajo, o de más de 40.       |
| `duplicate_id` B           | Un id repetido: de sección, de pregunta, o de opción dentro de su pregunta.    |
| `reserved_id` B            | Una opción propia que se llama `other`.                                        |
| `invalid_list_name` B      | El nombre de la lista de `repeatFor` no tiene forma de id.                     |
| `unknown_type` B           | Un `type` de pregunta que no existe.                                           |
| `too_many_questions` B     | Más preguntas que `KAPI_FORM_MAX_QUESTIONS`.                                   |
| `missing_title`            | Falta el título del cuestionario, de una sección o de una pregunta.            |
| `missing_label`            | Una opción o fila sin texto, o sin texto en alguno de sus idiomas.             |
| `missing_statement`        | Un consentimiento sin lo que se acepta.                                        |
| `missing_image_src`        | Una imagen de opción sin dirección.                                            |
| `missing_image_alt`        | Una imagen de opción sin texto alternativo.                                    |
| `no_questions`             | Una sección sin preguntas.                                                     |
| `no_answerable_question`   | Ninguna pregunta para responder en todo el cuestionario.                       |
| `min_above_max`            | `min` mayor que `max`.                                                         |
| `too_few_options`          | Menos opciones de las que el tipo necesita.                                    |
| `invalid_count`            | Un `min`, `max` o `maxFiles` que no es una cantidad posible.                   |
| `invalid_scale`            | Una escala que no va de menor a mayor entre 0 y 10, o no es la de su `preset`. |
| `invalid_date`             | Un límite de fecha que no es `AAAA-MM-DD`.                                     |
| `invalid_total`            | El `total` de un reparto no es un número mayor que cero.                       |
| `invalid_limit`            | `maxSizeMb` no es un número mayor que cero.                                    |
| `no_rows`                  | Una matriz sin filas.                                                          |
| `scale_and_options`        | Una matriz con `scale` y con `options`.                                        |
| `multiple_needs_options`   | Una matriz `multiple` con `scale`.                                             |
| `invalid_combine`          | Una regla cuyo `combine` no es `all` ni `any`.                                 |
| `invalid_within`           | `repeatFor.within` nombra una sección que no se repite o no está justo antes.  |
| `no_conditions`            | Una regla sin condiciones.                                                     |
| `unknown_question`         | Una condición que mira una pregunta que no existe o que viene después.         |
| `other_repeated_section`   | Una condición que mira dentro de una sección repetida desde afuera.            |
| `invalid_operator`         | Un operador que no sirve para el tipo de la pregunta que mira.                 |
| `invalid_value`            | Un `value` que no es una respuesta posible de esa pregunta.                    |
| `pipe_forward`             | Una plantilla `{{id}}` que nombra una pregunta que todavía no se respondió.    |
| `unknown_pipe`             | Una plantilla `{{algo}}` que no nombra ninguna pregunta.                       |
| `element_outside_repeated` | `{{element.label}}` en una sección que no se repite.                           |
| `shuffle_breaks_order`     | Una sección mezclada con reglas o plantillas entre sus propias preguntas.      |
| `shuffle_sections`         | `shuffleSections: true`: las secciones no se mezclan.                          |

Las plantillas se revisan en el título y la ayuda de cada pregunta y en lo que se acepta de un
consentimiento, y en ningún otro texto. El recorrido también arma con plantillas el título y la
descripción de una sección y el texto de cada opción, pero `validateQuestionnaire` **no los
revisa**: ahí un `{{algo}}` que no nombra nada, o un `{{element.label}}` fuera de una sección
repetida, pasa la validación y la persona lo ve escrito tal cual. Lo que no tiene forma de plantilla
(`{{ dos palabras }}`, `{uno}`) es texto y no se revisa.

## El recorrido

`KapiQuestionnaireRunner` recorre y dibuja un cuestionario. Va dentro de la raíz `.kapi` de la app
(`KapiRoot` o `KapiShell`): no dibuja una propia. El paquete no trae hoja de estilos; todo lo que se
ve son controles y primitivas de `@kapiuara/ui`, así que alcanza con el CSS de esa librería.

```tsx
import { useState } from "react";
import { KapiRoot } from "@kapiuara/ui";
import "@kapiuara/ui/styles.css";
import { KapiQuestionnaireRunner, KapiQuestionnaireStatus, useQuestionnaireDraft } from "@kapiuara/forms";
import type { KapiFormAnswers, KapiFormLists, KapiQuestionnaire } from "@kapiuara/forms";

type Props = { cuestionario: KapiQuestionnaire; listas: KapiFormLists; personaId: string; version: string };

export const Encuesta = ({ cuestionario, listas, personaId, version }: Props) => {
  const [enviada, setEnviada] = useState(false);
  // El borrador vive en localStorage. Uno de otra versión del cuestionario se descarta solo.
  const [respuestas, setRespuestas, borrador] = useQuestionnaireDraft({
    key: `encuesta:${cuestionario.id}:${personaId}`,
    questionnaire: cuestionario,
    version,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  const enviar = async (limpias: KapiFormAnswers) => {
    await guardarRespuestas(cuestionario.id, limpias); // la app decide a dónde van
    borrador.clear();
    setEnviada(true);
  };

  return (
    <KapiRoot>
      <h1>Encuestas</h1>
      {enviada ? (
        <KapiQuestionnaireStatus status="submitted" />
      ) : (
        <KapiQuestionnaireRunner
          questionnaire={cuestionario}
          lists={listas}
          value={respuestas}
          onChange={setRespuestas}
          onSubmit={enviar}
          seed={personaId}
          cover={{ anonymous: true, estimatedMinutes: 5 }}
          saveStatus="saved"
          onUpload={(archivo, donde) => subirArchivo(archivo, donde)}
        />
      )}
    </KapiRoot>
  );
};
```

Las props están documentadas en sus tipos (`KapiQuestionnaireRunnerProps`), una línea por prop. Lo
que no se deduce de leerlas:

- **Quién decide.** El recorrido no decide nada: en cada cambio llama a `evaluateQuestionnaire` y
  dibuja lo que devuelve. Sólo se ven las preguntas visibles, la numeración es la del evaluador (un
  bloque informativo no lleva número y lo oculto no deja huecos) y `onSubmit` recibe `cleaned`, lo
  mismo que un backend obtiene al validar. `onChange`, en cambio, recibe las respuestas tal como las
  escribió la persona: son las que conviene guardar en el borrador, para no perder lo respondido en
  una sección que después se ocultó y vuelve a mostrarse.
- **Los dos modos.** `mode="section"` (el de siempre) da un paso por sección visible y
  `mode="question"` uno por pregunta; los pasos salen de `listFormSteps`. Una sección repetida da un
  paso por cada elemento de su lista, con el nombre del elemento en el encabezado; si la sección lo
  permite, una casilla deja saltearlo («No corresponde», o el `notApplicableLabel` de la sección) y
  el paso queda, sin preguntas, para poder arrepentirse.
- **Avanzar y volver.** «Siguiente» valida sólo el paso actual. Si hay algo mal, no avanza: muestra
  el error en cada campo y, arriba, un resumen que toma el foco, con un enlace por error que lleva
  al campo. El resumen es el único que lo anuncia: los campos muestran su error sin repetirlo en voz
  alta. «Anterior» está desde el segundo paso y nunca valida. Enter en un campo de texto avanza.
  Los dos botones se mueven **un paso exacto**, aunque un paso anterior haya quedado mal (un
  `value` que cambió desde afuera): eso se reclama al llegar a la revisión o al enviar, que
  necesitan todos los pasos bien y, si alguno no lo está, van al primero con su resumen de errores
  a la vista.
- **El foco.** Al cambiar de paso el foco va al encabezado del paso (un `<h2>`; el `<h1>` es de la
  página) y la página se desplaza hasta él, sin animación si la persona pidió movimiento reducido.
- **Si un paso desaparece** porque cambió una respuesta (o porque `value` cambió desde afuera), el
  recorrido queda en el paso anterior más cercano que siga existiendo.
- **El paso, desde afuera.** `step` / `defaultStep` / `onStepChange` dejan que la app lleve el paso,
  por ejemplo en la URL: ver [El paso en la URL](#el-paso-en-la-url).
- **Errores que no son del evaluador.** `errors` muestra los que devuelve una API: ver
  [Errores de la API](#errores-de-la-api).
- **El avance.** Una barra con «Paso N de M» o «Pregunta N de M», y para lectores de pantalla
  cuántas preguntas se respondieron sobre cuántas se pueden responder (`getFormProgress`).
- **Textos.** Cada texto del cuestionario pasa por `resolveText` (con `locale`, o el idioma del
  `KapiLocaleProvider`, o `es`) y después por `pipeText` con las respuestas limpias.
- **Mezclas.** `shuffleOptions` y `shuffleQuestions` se aplican con `seed`, que tiene que ser algo
  estable de la persona para que vea lo mismo cada vez que vuelve. **Sin `seed` no se mezcla nada.**
  En una sección con las preguntas mezcladas, los números se reparten en el orden en que se ven,
  y los bloques informativos no cambian de lugar.
- **La revisión.** Con `review` (activada de entrada) hay un paso más antes de enviar: cada sección
  con sus respuestas escritas para leer, «Sin respuesta» en las opcionales que quedaron vacías y un
  «Editar» por sección que vuelve a ella. Con `review={false}` el último paso envía.
- **Enviar.** Si `onSubmit` devuelve una promesa, los botones quedan deshabilitados y «Enviar»
  ocupado hasta que termine. Si la promesa falla, aparece un aviso y las respuestas quedan como
  estaban; qué dice ese aviso está en [Cuando el envío falla](#cuando-el-envío-falla).
  `submitting` hace lo mismo desde afuera. Un `onSubmit` que NO devuelve una promesa (un
  `mutate()` que vuelve enseguida) no bloquea nada: en ese caso pasa `submitting`, o un segundo
  clic lo llama otra vez.
- **Archivos.** La subida es de la app: `onUpload(file, { questionId, sectionId, elementId })`
  devuelve los datos del archivo (`KapiFormFile`), que es lo único que se guarda en la respuesta.
  La lista es una sola, debajo de la zona de carga: los archivos que ya estaban en la respuesta
  (un borrador), los que están subiendo y los que fallaron. Si `onUpload` rechaza, la fila queda
  marcada con el mensaje y un «Reintentar»; un archivo que falló, o que se quitó mientras subía, no
  llega a la respuesta. En una pregunta de un solo archivo, elegir otro reemplaza al anterior en el
  momento. Con `maxFiles`, si la persona elige más archivos de los que caben, entran los primeros
  hasta completar el máximo (cuentan los subidos, los que suben y los fallidos) y el resto no se
  sube. Sin `onUpload` la pregunta de archivo se ve deshabilitada, con una nota.
- **Un tipo dibujado a medida.** `renderQuestion` recibe la pregunta con todo resuelto (`id`,
  `label`, `help`, `error`, `value`, `onChange`…) y devuelve su dibujo, o `undefined` para dejar el
  de siempre. El control tiene que llevar el `id` que recibe: es a donde lleva el resumen de errores.
- **El título de la pregunta** va más grande que sus opciones y que su ayuda: es la etiqueta del
  control con `labelSize="xl"`, así el espacio hasta el control y la ayuda acompañan el tamaño. El
  encabezado del paso sigue siendo el más grande.
- **La pregunta numérica** va a la izquierda en un campo angosto (`align="start"`, `width="sm"`).
- **Matriz con escala.** Los textos de los extremos van en el encabezado de la primera y la última
  columna, y se leen con cada opción; la ayuda queda con lo que escribió quien armó la encuesta.
- **Borrar una respuesta.** Una pregunta opcional ya respondida de sí o no, opción única (también
  en desplegable), escala, matriz de una opción por fila u orden muestra «Borrar mi respuesta»
  (`labels.clearAnswer`), que la deja sin responder: `onChange` recibe las respuestas sin esa clave
  y el foco pasa al control. Ver [Borrar una respuesta](#borrar-una-respuesta).
- **Cada pregunta en su tarjeta.** `questionSurface="card"` dibuja cada pregunta del paso en una
  `KapiCard`, para ver dónde termina una cuando hay varias. Ver
  [Preguntas en tarjetas](#preguntas-en-tarjetas).
- **El `id` de cada control** es el prefijo del recorrido y el id de la pregunta; en una sección
  repetida suma el id del elemento **codificado**: las letras sin acento y los números quedan, y
  cada otro carácter va como `_` + su punto de código en hexadecimal + `_` (el elemento `C 1` da
  `…-puntaje-C_20_1`). Así un id de elemento que viene de otro sistema, con espacios, barras o
  comillas, no parte un `aria-labelledby` en dos ni rompe el enlace del resumen de errores, y dos
  elementos que sólo difieren en esos caracteres (`C 1`, `C_1`, `C-1`) no comparten `id`. La clave
  de la respuesta no cambia: sigue siendo el id del elemento tal como vino (`formItemKey`).
- **Donde no hay `scrollIntoView`** (jsdom, en las pruebas de la app) el cambio de paso mueve el
  foco y no intenta desplazar la página: no hace falta ningún polyfill para probar el recorrido.

### Borrar una respuesta

Hay controles que, una vez tocados, no vuelven solos a «sin responder»: un toque por error en un sí
o no quedaría como respuesta. En las preguntas **opcionales** y **ya respondidas** de esos tipos, el
recorrido agrega debajo del control un enlace (`KapiButton variant="link"`) con el texto de `labels.clearAnswer` («Borrar mi
respuesta»). Su nombre accesible suma el título de la pregunta («Borrar mi respuesta: 4. ¿Eres
socio?»), así en una lista de botones se sabe cuál es cuál.

| `type`                                      | Cómo se deja sin responder                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| `yes_no`, `scale`, `ranking`                | «Borrar mi respuesta»                                                      |
| `single_choice`                             | «Borrar mi respuesta», también en desplegable                              |
| `matrix`                                    | «Borrar mi respuesta» (borra todas las filas); con `multiple`, desmarcando |
| `short_text`, `long_text`, `number`, `date` | Borrando lo escrito                                                        |
| `multiple_choice`, `consent`                | Desmarcando                                                                |
| `constant_sum`                              | Dejando los campos en blanco                                               |
| `file`                                      | Quitando cada archivo de la lista                                          |

Al borrar, `onChange` recibe las respuestas sin la clave de esa pregunta (en una sección repetida,
sin la de ese elemento), el botón desaparece y el foco pasa al control de la pregunta. Una pregunta
obligatoria no lo ofrece, una sin responder tampoco, y mientras el recorrido envía queda
deshabilitado. En una pregunta dibujada con `renderQuestion` no aparece: ahí lo hace la app, con
`onChange(undefined)`.

### Preguntas en tarjetas

```tsx
<KapiQuestionnaireRunner questionSurface="card" {...resto} />
```

Con `"card"`, cada pregunta del paso va en su propia `KapiCard`, con su ayuda, su error y su «Borrar
mi respuesta» adentro; también las que dibuja la app con `renderQuestion`. Quedan fuera el
encabezado del paso, el resumen de errores, la casilla «No corresponde», los botones y los bloques
informativos (`info`), que ya son un recuadro. La tarjeta es un `<div>` sin rol ni encabezado: no
suma regiones ni niveles de título. Sin la prop (`"plain"`) las preguntas van sueltas, como siempre.

Con tarjetas, el recorrido va sobre el fondo de la página: dentro de otra `KapiCard` quedarían dos
sombras encimadas.

### El paso en la URL

Sin `step`, el recorrido lleva el paso por su cuenta, como siempre. Con `step` lo lleva la app: el
recorrido muestra el que recibe, y cuando la persona toca «Siguiente», «Anterior», «Comenzar» o
«Editar» **no se mueve**: llama a `onStepChange` y espera el `step` nuevo. `defaultStep` es el paso
inicial cuando lo lleva el recorrido.

El paso es un número, que se puede escribir tal cual en una URL:

| `step`                  | Qué se muestra                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `-1`                    | La portada (`KAPI_QUESTIONNAIRE_COVER_STEP`). Con `cover={false}`, el primer paso.           |
| `0` … `N - 1`           | Los pasos: secciones o preguntas según `mode`, un elemento por paso en una sección repetida. |
| `N` (o cualquier mayor) | La revisión. Con `review={false}`, el último paso.                                           |

**Un paso pedido más allá del primero incompleto se recorta a ese.** Incompleto es un paso con algo
que el evaluador marca como error con las respuestas que hay (una obligatoria sin responder, un
valor fuera de rango). Lo mismo con un número fuera de rango o que no es un número. El recorte se
avisa por `onStepChange`, para que la app corrija su URL, y no marca nada como error: los errores
se ven recién cuando la persona intenta seguir.

El recorte es para el paso que se pide **desde afuera** (`step`, `defaultStep`). El que piden los
botones del recorrido no se recorta: cuando la app devuelve por `step` el número que recibió en
`onStepChange`, se muestra ese paso.

**Un pedido se responde una sola vez.** Si la app todavía no aplicó la corrección (un router
asíncrono) o no la aplica nunca, `step` sigue con el número viejo y el recorrido se queda en el
paso que mostró: no lo vuelve a recortar en cada render, que con las respuestas ya completas lo
llevaría a otro paso y le sacaría el foco a la persona. Vuelve a ser un pedido cuando `step` cambia.

`onStepChange(step, change)` recibe el paso y un segundo argumento (`KapiQuestionnaireStepChange`):

- `key`: la clave estable del paso, que no cambia si aparecen o desaparecen pasos antes: `seccion`,
  o `seccion.pregunta` en modo `question`, con `@elemento` al final en una sección repetida
  (`por_area@ventas`, `por_area.atencion@ventas`). La portada es `@cover` y la revisión `@review`.
- `sectionId`, `elementId`, `questionId`: lo mismo, por separado (`null` donde no corresponde).
- `reason`: `"navigation"` (la persona tocó un botón), `"clamp"` (el paso pedido se recortó),
  `"shift"` (cambiaron las respuestas y el mismo paso quedó con otro número: se sigue viendo el
  mismo) o `"errors"` (había algo que corregir en otro paso).

Sólo `"navigation"` es un paso nuevo en el historial; los demás corrigen el que estaba:

```tsx
import { useSearchParams } from "react-router-dom"; // o el router que uses

const [params, setParams] = useSearchParams();
// `?paso=1` es el primer paso; sin `paso` se ve la portada.
const paso = Number(params.get("paso") ?? 0);

<KapiQuestionnaireRunner
  {...resto}
  step={paso - 1}
  onStepChange={(step, { reason }) =>
    setParams({ paso: String(step + 1) }, { replace: reason !== "navigation" })
  }
/>;
```

Así el botón Atrás del teléfono vuelve al paso anterior, y quien retoma un borrador con `?paso=5`
cae en el paso 5 si lo anterior está completo, o en el primero que le falta. Al cambiar de paso el
foco va al encabezado, también cuando el cambio llega por `step` (la portada incluida).
`onStepChange` se llama igual sin `step`, para una app que sólo quiere enterarse.

**Un borrador que llega después del primer render.** Si las respuestas se traen de un servidor, en
el primer render no hay ninguna: `?paso=5` se recorta al primer paso y el recorte se avisa. Con el
ejemplo de arriba la URL ya quedó en `?paso=1` y **el 5 se perdió**: cuando llegan las respuestas,
el recorrido no tiene de dónde saber que se había pedido otro paso. Por eso lo recomendado es **no
dibujar el recorrido hasta tener el borrador**:

```tsx
if (cargando) return <KapiSkeleton />; // o lo que muestre tu pantalla mientras carga
return <KapiQuestionnaireRunner {...resto} value={respuestas} step={paso - 1} onStepChange={alCambiarPaso} />;
```

Si prefieres dibujarlo antes, no apliques los recortes mientras carga (ignora `onStepChange` con
`reason: "clamp"` hasta tener las respuestas). Mientras `step` siga siendo el número pedido, el
recorrido lo resuelve de nuevo cuando `value` cambia desde afuera, y la persona cae en su paso. Sólo
vale para respuestas que llegan de afuera: las que escribe la persona no reabren un pedido
recortado.

### Errores de la API

El evaluador valida lo mismo que el backend, pero hay rechazos que sólo conoce el servidor (un dato
que ya existe, un plazo que venció). `errors` los recibe con la forma
`{ sectionId, elementId?, questionId, message }` (`KapiQuestionnaireError`; `elementId` sólo en una
sección repetida):

```tsx
const [errores, setErrores] = useState<KapiQuestionnaireError[]>([]);

const enviar = async (limpias: KapiFormAnswers) => {
  setErrores([]);
  const respuesta = await api.enviar(limpias);
  // Un 422 no es un envío caído: la promesa termina bien y los errores van por `errors`.
  if (respuesta.status === 422) setErrores(respuesta.errores);
  else setEnviada(true);
};

<KapiQuestionnaireRunner {...resto} onSubmit={enviar} errors={errores} onErrorsChange={setErrores} />;
```

Cuando llegan, el recorrido:

- **va al paso del primero** de la lista que pueda ubicar (y avisa con `reason: "errors"`);
- **muestra cada mensaje en su campo y en el resumen**, que toma el foco. Como siempre, el resumen
  es el único que lo anuncia. En cada paso se ven los de ese paso, sin haber tocado «Siguiente»;
- **lo quita cuando la persona cambia esa respuesta**: el mensaje se oculta en el momento y
  `onErrorsChange` recibe los que quedan. Conviene conectarlo, pero no hace falta: sin él, el
  mensaje queda oculto igual hasta que lleguen errores nuevos.

Lo que conviene saber:

- **Qué cuenta como «llegaron».** Una lista con algún error que la anterior no tenía, o cualquier
  lista con errores que llega después de que un envío **terminó** (aunque sea igual a la anterior:
  el servidor volvió a rechazar). La misma lista en un arreglo nuevo, o con alguno menos, no mueve
  nada ni roba el foco; tampoco mientras el envío está en curso, que es cuando todavía no respondió
  nadie. Si los validas sin pasar por `onSubmit`, vacía `errors` antes de cargar los nuevos.
- **Cuándo terminó un envío.** Cuando la promesa de `onSubmit` se resuelve o rechaza. Un `onSubmit`
  que no devuelve una promesa termina en el momento, salvo que pases `submitting`: entonces termina
  cuando vuelve a `false`.
- **Vacía `errors` al enviar**, como en el ejemplo. El recorrido no distingue un envío que salió bien
  de un segundo rechazo idéntico: si el envío termina, el recorrido sigue a la vista y `errors`
  todavía trae los viejos, la próxima lista que reciba los muestra de nuevo.
- **Una entrada que no es un error se ignora** (`null`, un número, un objeto sin `sectionId`,
  `questionId` o `message` de texto): no rompe nada y no llega a `onErrorsChange`.
- **Un error de una pregunta oculta o que no existe se ignora**: no se muestra, no se navega a él y
  no rompe nada. Sigue en tu lista (y en lo que recibe `onErrorsChange`), y aparece si la pregunta
  vuelve a mostrarse. Si el servidor puede rechazar algo que la persona no ve, muéstralo tú, por
  ejemplo con `submitError`.
- **No traban «Siguiente».** El recorrido no sabe si la respuesta nueva le va a servir al servidor;
  eso se sabe al enviar de nuevo. El mensaje de afuera le gana al del evaluador en el mismo campo.

### Cuando el envío falla

El aviso aparece junto a «Enviar» (en la revisión, o en el último paso con `review={false}`), con
el título `labels.submitErrorTitle`. Su texto sale, en este orden, de:

1. `submitError`, si la app pasa uno (un texto o cualquier nodo). Con un valor, el aviso se ve
   aunque `onSubmit` no haya rechazado: sirve para un `mutate()` que no devuelve una promesa. `""`,
   `false`, `null` y `undefined` son «sin valor»: no dibujan un aviso vacío.
2. El mensaje de un `KapiQuestionnaireSubmitError`, si `onSubmit` rechazó (o lanzó) con uno.
3. `labels.submitErrorDescription`, el de siempre, ante cualquier otro rechazo. Un `Error` común no
   muestra su `message`: suele ser técnico (`Failed to fetch`).

```tsx
import { KapiQuestionnaireSubmitError } from "@kapiuara/forms";

const enviar = async (limpias: KapiFormAnswers) => {
  if (!navigator.onLine) {
    throw new KapiQuestionnaireSubmitError(
      "No hay conexión. No se envió nada: puedes reintentar sin que tus respuestas se dupliquen."
    );
  }
  await api.enviar(limpias); // cualquier otro fallo deja el texto de siempre
};
```

Hay un solo anuncio a la vez. En el último paso con `review={false}`, si el paso muestra su resumen
de errores (por ejemplo los de `errors`), el aviso del envío no se dibuja mientras el resumen esté
a la vista: gana el resumen, que dice qué hay que corregir.

### Qué control dibuja cada tipo

| `type`            | Control de `@kapiuara/ui`                                             |
| ----------------- | --------------------------------------------------------------------- |
| `short_text`      | `KapiInput`                                                           |
| `long_text`       | `KapiTextarea`, que crece con el texto                                |
| `number`          | `KapiNumberInput`                                                     |
| `date`            | `KapiDatePicker`, con los días fuera de `min` y `max` apagados        |
| `yes_no`          | `KapiSegmented`, sin ninguno elegido de entrada                       |
| `single_choice`   | `KapiChoiceList`; con `presentation: "dropdown"`, `KapiSelect`        |
| `multiple_choice` | `KapiChoiceList` múltiple: al llegar a `max`, las demás se apagan     |
| `scale`           | `KapiScale`, con los textos del preset si la pregunta no trae propios |
| `matrix`          | `KapiMatrix`                                                          |
| `ranking`         | `KapiRankList`                                                        |
| `constant_sum`    | `KapiConstantSum`                                                     |
| `file`            | `KapiFileUpload`                                                      |
| `consent`         | `KapiCallout` con lo que se acepta y un `KapiCheckbox`                |
| `info`            | `KapiCallout`                                                         |

### La portada y los estados terminales

El recorrido muestra primero una portada: título, presentación, cuántas preguntas tiene (las que se
ven sin haber respondido nada) y «Comenzar», o «Continuar» si ya hay respuestas. Lo que el
cuestionario no sabe de sí mismo va en `cover`: `anonymous` (`true` y `false` muestran cada uno su
aviso; sin valor no se dice nada) y `estimatedMinutes`. Con `cover={false}` se saltea.
`KapiQuestionnaireCover` es la misma portada suelta, para una app que la tiene en su propia ruta.

`KapiQuestionnaireStatus` es lo que se muestra cuando no hay nada que responder. Es un `KapiEmpty`
con los textos de cada caso y una `action` opcional:

| `status`           | Cuándo                                   |
| ------------------ | ---------------------------------------- |
| `submitted`        | Las respuestas se enviaron.              |
| `closed`           | El plazo terminó.                        |
| `not_open`         | El plazo todavía no empezó.              |
| `already_answered` | Esta persona ya respondió.               |
| `not_found`        | El cuestionario no existe.               |
| `expired`          | El enlace con el que se entró ya venció. |

### El borrador

El recorrido no guarda nada por su cuenta. `useQuestionnaireDraft({ key, questionnaire, version?,
maxAge?, namespace? })` guarda las respuestas en `localStorage` (sobre `usePersistentState` de
`@kapiuara/ui`) y devuelve `[respuestas, setRespuestas, { clear, discarded }]`, listo para `value` y
`onChange`. Lo guardado se descarta si es de otra `version`, si venció (`maxAge`) o si no tiene forma
de respuestas, y `discarded` dice por qué (`"version"`, `"expired"`, `"invalid"`, `"parse"`) para
avisarle a la persona que empieza de cero. Sin `version` se usa el `id` del cuestionario, que no
cambia cuando se edita una pregunta: conviene pasar la versión publicada.

`saveStatus` dibuja un `KapiSaveStatus` junto a los botones con el estado que le pasa la app
(`"saving"`, `"saved"`, `"error"`, `"offline"`, o un objeto con `savedAt` y `onRetry`). Guardar en un
servidor, y saber si hay conexión, es de la app.

### Textos

Todos los textos del recorrido, la portada, la revisión, los estados y los errores están en
`DEFAULT_QUESTIONNAIRE_LABELS` (`KapiQuestionnaireLabels`), en español neutro. Los tres componentes
aceptan `labels` con las claves que se quieran cambiar; los que llevan números son funciones:

```tsx
<KapiQuestionnaireRunner
  labels={{ submit: "Enviar encuesta", errorTooLong: (max) => `Máximo ${max} caracteres.` }}
  {...resto}
/>
```

Los textos de los errores reciben **la pregunta como último argumento**, para decir algo distinto
según su tipo. Los que no llevan números (`errorRequired`, `errorFormat`, `errorOption`,
`errorOther`, `errorIncomplete`) aceptan un texto fijo o una función de la pregunta
(`KapiQuestionnaireErrorText`); los que llevan números (`errorTooLong`, `errorRange`, `errorCount`,
`errorSum`, `errorSize`) la reciben después de sus números. Un texto o una función escritos sin ese
argumento siguen andando igual:

```tsx
<KapiQuestionnaireRunner
  labels={{
    errorFormat: (question) => (question.type === "date" ? "Escribe una fecha válida" : "Escribe un número"),
    errorIncomplete: (question) =>
      question.type === "ranking" ? "Ordena todas las opciones" : "Responde todas las filas",
    errorRange: (min, max, question) =>
      question.type === "date"
        ? `Elige una fecha entre ${min} y ${max}.`
        : `Escribe un número entre ${min} y ${max}.`
  }}
  {...resto}
/>
```

En `DEFAULT_QUESTIONNAIRE_LABELS` esos cinco siguen siendo textos (`string`).

Los textos propios de cada control (`KapiRankList`, `KapiFileUpload`…) se cambian con el
`KapiLocaleProvider` de `@kapiuara/ui`, como en cualquier otra pantalla.

`fileRemove` tiene una restricción: `KapiFileUpload` arma el nombre del botón como «prefijo +
nombre del archivo» y no acepta una función por archivo, así que de `fileRemove(name)` se usa sólo
lo que va antes del nombre. **El nombre tiene que ir al final** (`` (name) => `Sacar ${name}` ``). Un
texto con el nombre en otro lugar (`` `Sacar ${name} de la lista` ``) no se puede respetar: el botón
lleva el texto del control («Quitar informe.pdf») en vez de uno partido.

### Verlo andar

`pnpm --filter @kapiuara/forms dev` abre un demo en `localhost:5176` con un cuestionario que usa
todos los tipos de pregunta, una sección condicional, una repetida y textos armados. El paso va en
la URL (`?paso=2`; el botón Atrás del navegador vuelve al anterior) y «Simular un 422» carga dos
errores como los de una API. La URL acepta además `?theme=dark`, `?mode=question`, `?status=closed`,
`?fail=1` (el envío falla), `?fail=red` (falla con un texto propio) y `?fail=422` (la «API» rechaza
dos respuestas al enviar). La pantalla de resultados está en `?vista=resultados`; suma `&sede=norte`
para ver un corte o `&edad=mayor` para uno que no llega al mínimo.

## Los resultados

`KapiQuestionnaireResults` dibuja la participación, los filtros y una tarjeta por pregunta, por
sección. No pide ni calcula nada: la app trae los resultados de cada filtro ya hechos.

```tsx
import { useState } from "react";
import { KapiButton } from "@kapiuara/ui";
import { KapiQuestionnaireResults, type KapiResultFilterValue } from "@kapiuara/forms";

const [filtro, setFiltro] = useState<KapiResultFilterValue>({});
const { data, isFetching } = useResultados(filtro); // la app los pide a su API

<KapiQuestionnaireResults
  results={data}
  filterValue={filtro}
  onFilterChange={setFiltro}
  loading={isFetching}
  actions={<KapiButton onClick={descargar}>Descargar</KapiButton>}
/>;
```

- **Porcentajes y promedios se muestran con el texto que llega** (`percentageText`, `averageText`),
  en el gráfico, el globo y la tabla. El número (`percentage`) sólo da el largo de la barra.
- **Total y corte.** Cada pregunta trae `total` y `cut` (`null` sin filtro). Con los dos, van en el
  mismo gráfico; un valor que un lado no trae dice «Sin respuestas». El corte se llama como los
  valores elegidos («Norte, Mañana») o como diga `cutLabel`. Con `answers` en cada lado, bajo el
  título va cuántas respuestas tuvo la pregunta. La pantalla
  las omite si son las que ya muestra la sección.
- **Encuesta abierta.** Con `participation.invited` en 0 se muestran sólo las respuestas.
- **Sin detalle.** `{ kind: "absent", reason, message }` es un caso aparte que no puede llevar cifras:
  se muestra el mensaje tal como llega, y un corte sin detalle no tapa al total. Con el
  mismo mensaje en los dos lados se escribe una vez. Las cantidades de una sección que no se pueden
  mostrar van en `"hidden"`; `cut: null` es sólo «sin filtro». **Lo que no se puede mostrar no se
  manda**: el navegador recibe todo lo que venga en `results`.
- **Filtros.** Un valor con `available: false` se ve, pero no se puede elegir. `onFilterChange`
  recibe el valor entero; un filtro sin elegir no tiene clave. `disabled` apaga un filtro entero (por
  ejemplo, si ya hay demasiados puestos).
- **Lo propio de la app.** `filterFields` suma campos a la barra (un rango de fechas), con
  `activeFilterFields` y `onClearFilters` para que «Limpiar filtros» los cuente y los vacíe.
  `cutSummary` va antes de las secciones: cuántas respuestas tiene el corte, desde y hasta cuándo.
- **Mientras carga** (`loading`) los filtros quedan con el foco y las preguntas pasan a esqueleto,
  para que las cifras de antes no aparezcan con el nombre del filtro nuevo. Pásalo en el mismo
  render en que cambia `filterValue`.

| `kind`    | Para                             | Cómo se dibuja                                                                                                            |
| --------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `options` | Sí o no, opción única y múltiple | Barras; lo escrito en «Otro» (`otherTexts`) va debajo                                                                     |
| `scale`   | Escala                           | Promedio y barras por punto                                                                                               |
| `number`  | Número                           | Promedio, mínimo, máximo y una barra por valor; más de 12, con «Mostrar más»                                              |
| `date`    | Fecha                            | Una barra por valor; más de 12, con «Mostrar más»                                                                         |
| `matrix`  | Matriz                           | Una barra partida por fila, con los colores en orden si trae promedio; con más de 8 columnas o varias por fila, una tabla |
| `ranking` | Orden                            | Tabla: la mejor posición es la más baja, y en barras parecería la peor                                                    |
| `text`    | Texto libre                      | Lista con «Mostrar más» y cuántas hay en total                                                                            |
| `absent`  | Sin detalle                      | El mensaje                                                                                                                |

`KapiQuestionResult` dibuja una sola pregunta, para armar otra pantalla. Los textos se cambian con
`labels` (`KapiQuestionnaireResultsLabels`, sobre `DEFAULT_QUESTIONNAIRE_RESULTS_LABELS`). Todos los
tipos de los datos son JSON puro, y su JSDoc dice a qué campo corresponde cada uno.

## El armador

`KapiQuestionnaireBuilder` es la pantalla donde se escribe un cuestionario: secciones, preguntas,
opciones, condiciones y vista previa. Es controlado: recibe el cuestionario y avisa cada cambio. No
guarda ni publica.

```tsx
import { useState } from "react";
import { KapiButton } from "@kapiuara/ui";
import { KapiQuestionnaireBuilder, type KapiQuestionnaireBuilderError } from "@kapiuara/forms/builder";

const [borrador, setBorrador] = useState(cuestionario);
const [errores, setErrores] = useState<KapiQuestionnaireBuilderError[]>([]);

const guardar = async () => {
  setErrores([]); // si vuelven los mismos, se muestran y toman el foco otra vez
  setErrores(await guardarEnLaApi(borrador));
};

<KapiQuestionnaireBuilder
  questionnaire={borrador}
  onChange={setBorrador}
  errors={errores}
  actions={<KapiButton onClick={guardar}>Guardar</KapiButton>}
/>;
```

- **Aplica cada cambio en el momento.** `onChange` va directo al estado, y guardar puede demorarse
  aparte. No hace falta `flushSync`. Si el valor nuevo llega tarde, el foco espera en el campo; pero
  lo que se escriba mientras tanto va sobre el valor anterior, y se puede perder.
- **El borrador puede estar incompleto.** Cada pregunta dice qué le falta, con las mismas reglas que
  `validateQuestionnaire`. Antes de publicar, la app llama a esa función.
- **Deshacer y rehacer** cubren todo, también quitar una sección. Si la app pasa un cuestionario que
  no salió de `onChange` (lo recargó), el historial empieza de nuevo.
- **Errores de la API** (`errors`): por pregunta o sección, y campo. Se abre la primera con error y
  su campo toma el foco; si en ese momento la persona está escribiendo en un campo, sólo se anuncia, con el lugar donde está, y se marca: «Ir al error», en la barra, lleva a cada uno. Cada uno se oculta cuando su campo cambia. Si el campo tiene varias partes,
  `part` dice cuál: `{ questionId, field: "scale", part: "to" }` en una matriz,
  `{ questionId, field: "visibleIf", index: 0, part: "value" }` en una condición (o `"operator"`).
- **Qué se ofrece.** `types` son los tipos disponibles, en orden. `hiddenProperties` esconde
  propiedades que tu backend no soporta (`"option.fixed"`, `"matrix.multiple"`); si el cuestionario ya
  trae una, se conserva mientras la pregunta la admita (una matriz con escala no lleva `multiple`). `lists` son las listas por las que se puede repetir una sección: sin
  ninguna, no se ofrece repetir. Con `allowCustomList` se puede escribir además el nombre de otra. Si una lista depende de otra, `within: { list, key }` en su ítem ofrece preguntarla dentro de aquella. `maxConditions` pone un tope a las condiciones de una regla.
- **Lo que ya no se puede cambiar** (`locks`): por pregunta, `{ fixes: ["type"], reason }` cuando ya
  tiene respuestas. El motivo se ve en la pantalla.
- **Sobre qué se apoya** (`surface`): `"page"`, tarjetas sobre el fondo de la página; `"panels"`, el
  índice en una tarjeta y el contenido en otra; `"nested"`, dentro de una tarjeta de tu app, sin
  sombras. En los tres, donde el índice no entra al lado se abre en un panel. La vista previa no cambia.
- **Saltear un elemento** (`defaultAllowNotApplicable`): con `true`, «Se puede saltear un elemento»
  empieza prendido al activar la repetición de una sección. No toca las que ya se repiten.
- **El título del cuestionario** se deja fijo con `readOnlyTitle`, o se esconde con
  `"questionnaire.title"` en `hiddenProperties` si tu app lo pide en otro lado.
- **Largo máximo** (`maxLengths`): por clase de texto, `{ "question.title": 300, "option.label": 120 }`.
  No corta lo que se escribe ni lo que se pega: cerca del máximo se ve cuánto va, y pasado, el campo
  muestra el error y suma a lo que hay que corregir. `onChange` recibe el texto entero, así que tu API
  lo sigue validando. Se cuenta en puntos de código, como el evaluador.
- **Ids** (`createId`): sin valor, `createBuilderIds()`. Recibe qué se crea y los ids en uso.
- **Idiomas** (`locales`): con dos o más se elige en cuál se escribe.
- **Vista previa** (`preview`): el recorrido de verdad, con las mismas opciones que usa tu app
  (`mode`, `questionSurface`, `renderQuestion`, y `cover: false` para saltear la portada). Se puede probar desde cualquier pregunta: si depende
  de otra respuesta, la completa y lo dice.
- **`readOnly`** deja recorrer y probar, sin cambiar nada.

| Tecla                                 | Dónde         | Qué hace             |
| ------------------------------------- | ------------- | -------------------- |
| Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z y Ctrl+Y | En el armador | Deshacer y rehacer   |
| Enter                                 | En una opción | Agrega otra debajo   |
| Alt+↑ y Alt+↓                         | En una opción | La mueve             |
| Retroceso                             | Opción vacía  | La quita             |
| Pegar varias líneas                   | En una opción | Agrega una por línea |

Los textos se cambian con `labels`, sobre `DEFAULT_QUESTIONNAIRE_BUILDER_LABELS`. En los que son una
tabla alcanza con lo que cambia: `{ types: { date: { name: "Día" } }, operators: { is: "es igual a" } }`. En la demo, `?vista=armador`.

## Casos de contrato

`testdata/logic/*.json` es la tabla de casos que fija todo lo de arriba: 155 casos con un
cuestionario, unas respuestas y el resultado esperado. Los 144 de la 0.1.0 no cambian nunca (el
test fija sus archivos byte por byte); la 0.2.0 sumó `unicode.json` (9) y `matrix.json` (2). Viajan en el paquete para que un backend en
cualquier lenguaje los corra contra su propio validador y no diverja del front. La forma de un caso
y las reglas que fijan están en [`testdata/logic/README.md`](./testdata/logic/README.md).

## Fuera de alcance

- Matriz de doble escala, campos calculados y cuotas.
- Un lenguaje de expresiones en las reglas o en las plantillas.
- Subir archivos, guardar respuestas, autenticar a quien responde: lo hace la app.
- En el armador: arrastrar preguntas, y guardar, publicar o resolver que dos personas editen a la vez.
- Calcular estadísticas: los [resultados](#los-resultados) llegan hechos y el paquete los dibuja.
- Cruzar dos preguntas, ver las respuestas de a una y descargar los resultados: lo hace la app.
- Revisar `accept` contra el archivo: el evaluador no recibe el tipo del archivo.
