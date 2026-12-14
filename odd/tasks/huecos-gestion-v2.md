# huecos-gestion-v2

Objective: close the library gaps found auditing a management app (v2) on phone and desktop, and prepare `@kapiuara/ui` 2.29.0 (minor, additive, no breaking change).
Branch: `feat/huecos-gestion-v2` (from `origin/main` = 2.28.1). Delivery: one PR, one commit per task, release commit last (no tag, no publish). Runner: vitest (`pnpm check`), Playwright in Docker (`test:visual`).

## Specs

User's words (verbatim):

- S1 «los panel y acciones y dropdown deberían tener siempre un icono»
- S2 «los filtros están raros fijate que tienen distinto tamaño más que nada el selector de carrera aun alumno que no queda cómodo así idem tamaño y demás revisa eso. lo que hacía la v1 decile que era row y col para filtros acá en kapiuara no sé cómo mejorar las cosas para que se vea bien en celular y claro en pc tmb»
- S3 «el más acciones queda raro, no está tan a mano siendo que es algo importante, fijate cómo hacer el diseño correcto de las cosas, el más filtros está en el medio de las cosas, todo re desordenado»
- S4 «en mobile cuando elijo algo del rail se abre el panel para elegir una vista pero si hago clic sobre la misma vista, o sea la 1ra por defecto que se elige, no me cierra el panel»
- S5 «en Mesas: por qué hay un botón de más con otro botón de más que no hace nada, revisa por qué este tipo de cosas no deberían pasar»
- S6 «está bueno que el botón de volver atrás esté con el título o algo así. No podría haber algún componente en kapiuara que sea título, tipo como pasa en mobile que se mantiene el panel siempre fijo en pantalla, acá sea el título del módulo con el botón de volver atrás cuando sea necesario, que quede fijo aunque haga scroll? algo cómodo, lindo, que vaya con la librería?»
- S7 «el ingreso al portal en celular para la firma se ve chiquito, no se ve bien para mobile»
- S8 «el portal no tiene el color del sistema no? y veo que por defecto es negro, no podríamos ser light por defecto y ver cómo integrar o tener esto de claro oscuro y sistema?»

## Tasks

| ID | Specs | Gap | Route | Status | Commit |
| --- | --- | --- | --- | --- | --- |
| T1 | S4 | KapiNavPanel: tapping the active link closes the phone drawer | inline | done | see Log |
| T2 | S5 | OverflowActions flattens a KapiMenuButton into menu items | inline | pending | |
| T3 | S2, S3 | KapiFilterBar grid layout + phone one column + order | inline | pending | |
| T4 | — | KapiTable phone cards: a link button is data, not an action | inline | pending | |
| T5 | — | KapiCard actions shrink and wrap | inline | pending | |
| T6 | S1 | Menu icon column aligned when some items have icons | inline | pending | |
| T7 | S6 | KapiPageHeader sticky | inline | pending | |
| T8 | S7 | KapiAuthLayout on phone | inline | pending | |
| T9 | S8 | Theme default preference when nothing is stored | inline | pending | |
| T10 | — | Release 2.29.0 commit | inline | pending | |

## Log

- L1 (2026-12-14) Request: the eight library gaps of the consolidated audit report (see Specs S1-S7), later S8 (theme default) added by the coordinator.
