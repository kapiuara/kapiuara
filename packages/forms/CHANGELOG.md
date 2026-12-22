# Changelog — @kapiuara/forms

## 0.1.0 — 2026-12-22

**Sin publicar todavía.** Esta entrada describe la lógica del paquete; la `0.1.0` sale al registro
cuando entre el recorrido en React, que es la otra mitad de la versión.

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
- La entrada `@kapiuara/forms/logic` no importa React ni `@kapiuara/ui`. La raíz, por ahora,
  reexporta lo mismo.
