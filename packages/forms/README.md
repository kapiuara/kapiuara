# @kapiuara/forms

Motor de cuestionarios: un **modelo** que se guarda como JSON, un **evaluador puro** que decide qué se
muestra, qué está mal y qué se guarda, y una **tabla de casos** que cualquier backend puede correr
para validar igual. No conoce ningún negocio: no sabe quién responde ni dónde se guardan las
respuestas.

> **Estado: 0.1.0, sin publicar todavía.** Esta versión trae la lógica (`@kapiuara/forms/logic`).
> El recorrido en React que dibuja un cuestionario con los controles de `@kapiuara/ui` entra por la
> raíz del paquete y todavía no está; hasta entonces la raíz reexporta la lógica.

## Entradas

| Entrada                 | Qué trae                                            | Necesita                             |
| ----------------------- | --------------------------------------------------- | ------------------------------------ |
| `@kapiuara/forms/logic` | El modelo, el evaluador y sus ayudantes. Sin React. | Nada.                                |
| `@kapiuara/forms`       | Lo mismo y, cuando llegue, el recorrido en React.   | `react`, `react-dom`, `@kapiuara/ui` |

Los tres peers son opcionales para el gestor de paquetes porque `/logic` no usa ninguno: un script,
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
- Lo que no está en el cuestionario se descarta: preguntas, filas, opciones de un reparto,
  elementos que no están en la lista.
- Una opción múltiple se guarda en el orden de la pregunta, con «Otro» al final.
- Una matriz obligatoria pide todas las filas; una opcional puede quedar a medias.
- Una sección repetida sin su lista, o con la lista vacía, no se muestra. Dentro de ella, una
  condición lee las respuestas del mismo elemento o las de una sección que no se repite.
- El resultado sale en el orden del cuestionario y no depende de ninguna mezcla.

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
una podría salir antes que aquella de la que depende.

## Estructura y versiones

- `validateQuestionnaire(cuestionario, { draft? })` devuelve las reglas rotas como
  `{ path, code }` (`sections[0].questions[1].title`, `missing_title`). Una lista vacía quiere decir
  que se puede publicar. Con `draft: true` revisa sólo versión, ids, tipos y nombres de lista.
- `migrateQuestionnaire(valor)` recibe un cuestionario guardado y lo devuelve en la versión actual
  del esquema. Hoy hay una sola (`schemaVersion: 1`); con una versión que no entiende lanza
  `KapiFormSchemaError`, que dice cuál encontró y cuál soporta.

Los ids llevan minúsculas, números y guion bajo, hasta 40 caracteres, y son permanentes: son la
clave de las respuestas.

## Casos de contrato

`testdata/logic/*.json` es la tabla de casos que fija todo lo de arriba: 144 casos con un
cuestionario, unas respuestas y el resultado esperado. Viajan en el paquete para que un backend en
cualquier lenguaje los corra contra su propio validador y no diverja del front. La forma de un caso
y las reglas que fijan están en [`testdata/logic/README.md`](./testdata/logic/README.md).

## Fuera de alcance

- Matriz de doble escala, campos calculados y cuotas.
- Un lenguaje de expresiones en las reglas o en las plantillas.
- Subir archivos, guardar respuestas, autenticar a quien responde: lo hace la app.
- Estadísticas y resultados.
- Revisar `accept` contra el archivo: el evaluador no recibe el tipo del archivo.
