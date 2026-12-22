# Changelog — @kapiuara/forms

## 0.1.0 — 2026-12-22

**Sin publicar todavía.** La versión tiene dos mitades: la lógica (`@kapiuara/forms/logic`) y el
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
