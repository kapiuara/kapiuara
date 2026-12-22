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
| `lists`         | Las listas que da la app, por nombre: `{ id, label }`. Opcional.                |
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

El test `src/contract.test.ts` fija esas cantidades: un caso que desaparece lo pone en rojo.

## Reglas que los casos fijan

- Una condición mira sólo respuestas **válidas y visibles**. Sin respuesta, todo operador es falso,
  `is_not` incluido.
- Los textos se comparan sin espacios a los costados y sin distinguir mayúsculas. `value` siempre es
  texto: `"yes"`/`"no"`, `"8"`, `"2026-03-01"`, el id de una opción.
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
