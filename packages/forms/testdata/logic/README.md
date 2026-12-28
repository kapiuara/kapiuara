# Casos de contrato de la lógica

Estos archivos son el **contrato compartido** entre `@kapiuara/forms/logic` y cualquier backend que
valide los mismos cuestionarios, en el lenguaje que sea. Los dos corren todos los casos de todos los
`*.json` de esta carpeta y tienen que dar el mismo resultado. Cambiar la lógica es cambiar primero
un caso.

Viajan en el paquete publicado (`node_modules/@kapiuara/forms/testdata/logic`), así un backend los
toma de la misma versión que usa su front.

## Forma de un caso

Cada archivo es una lista de casos, uno por línea:

| Campo           | Qué es                                                                          |
| --------------- | ------------------------------------------------------------------------------- |
| `name`          | Lo que el caso prueba. No se repite dentro de un archivo.                       |
| `questionnaire` | Un cuestionario publicable (`KapiQuestionnaire`, `schemaVersion: 1`).           |
| `lists`         | Las listas que da la app, por nombre: `{ id, label, context }`. Opcional.       |
| `input`         | Lo que mandó la persona: `answers` y `repeated` (`KapiFormAnswers`).            |
| `visible`       | Cada pregunta visible, en orden: `p1`, o `p1@elemento` en una sección repetida. |
| `errors`        | Los errores esperados, en orden: `p1:required`, o `p1@elemento:required`.       |
| `cleaned`       | Lo que se guarda: sin lo oculto, lo desconocido ni lo inválido. Opcional.       |

`cleaned` se compara como JSON: una clave ausente y una clave con un objeto vacío **no** son lo
mismo. Un elemento de una sección repetida que no dejó ninguna respuesta válida queda como `{}`.

## Archivos

| Archivo             | Casos | Qué fija                                                                  |
| ------------------- | ----: | ------------------------------------------------------------------------- |
| `conditions.json`   |    36 | Los seis operadores, `all`/`any`, cadenas de reglas y secciones ocultas.  |
| `repeated.json`     |     8 | Secciones repetidas por una lista, y «no aplica».                         |
| `values.json`       |    49 | La validación y la limpieza de cada tipo de respuesta.                    |
| `constant_sum.json` |    14 | Repartir un total.                                                        |
| `file.json`         |    14 | Archivos adjuntos: cantidad, tamaño y qué datos se guardan.               |
| `consent.json`      |     7 | Consentimiento.                                                           |
| `extras.json`       |    16 | Ordenar con máximo, fechas con límites, matriz múltiple, mezcla y textos. |
| `unicode.json`      |     9 | Recortar y comparar textos como Go: espacios de Unicode y minúsculas.     |
| `matrix.json`       |     2 | Una matriz obligatoria a medias, y qué da volver a evaluar lo limpio.     |
| `nested.json`       |     7 | Una sección repetida dentro de otra (`repeatFor.within`).                 |

Son 162 casos. Los 144 de los primeros siete archivos son los de la 0.1.0 y no cambian nunca;
`unicode.json` y `matrix.json` llegaron en la 0.2.0, y `nested.json` en la 0.11.0.

El test `src/contract.test.ts` fija esas cantidades: un caso que desaparece lo pone en rojo.

## Reglas que los casos fijan

- Una condición mira sólo respuestas **válidas y visibles**. Sin respuesta, todo operador es falso,
  `is_not` incluido.
- Los textos se comparan sin espacios a los costados y sin distinguir mayúsculas. `value` siempre es
  texto: `"yes"`/`"no"`, `"8"`, `"2026-03-01"`, el id de una opción.
- **«Espacio» y «minúscula» son los de Go** (`strings.TrimSpace` y `strings.ToLower`), al limpiar un
  texto y al compararlo con el `value` de una regla. Los espacios son los de `unicode.IsSpace`:
  U+0009 a U+000D, U+0020, U+0085, U+00A0, U+1680, U+2000 a U+200A, U+2028, U+2029, U+202F, U+205F y
  U+3000. U+FEFF **no** es un espacio y se conserva. Las minúsculas se sacan letra por letra: una
  `Σ` al final de una palabra da `σ` (no `ς`) y `İ` (U+0130) da `i`, sin punto combinable. Un backend
  en otro lenguaje tiene que usar esa misma lista y no el recorte ni las minúsculas de su biblioteca
  estándar (`trim()` y `toLowerCase()` de JavaScript difieren en esos cuatro casos).
- Una matriz obligatoria con filas sin responder da `incomplete` y no se guarda, así que volver a
  evaluar `cleaned` da `required`.
- Un valor numérico de condición es un decimal con punto (`-2`, `7.5`, `1e3`). Con cualquier otra
  cosa la condición es falsa.
- Los largos se cuentan en puntos de código Unicode, no en unidades UTF-16: 500 para `short_text` y
  para el texto de «Otro», 5000 para `long_text`.
- Una sección repetida sin su lista, o con la lista vacía, no se muestra.
- Una condición dentro de una sección repetida lee las respuestas del mismo elemento, o las de una
  sección que no se repite.
- Una suma vale si se aleja del total en `1e-9` o menos (redondeo de punto flotante).
- El tamaño de un archivo se compara en bytes contra `maxSizeMb × 1 048 576`. Sin `size`, no se
  revisa. Sin `maxFiles`, se admite un archivo.
- El resultado sale siempre en el orden del cuestionario: `shuffleOptions` y `shuffleQuestions` son
  de presentación y no lo cambian.

Los errores llevan sólo un código estable. El texto que ve la persona lo pone quien dibuja.
