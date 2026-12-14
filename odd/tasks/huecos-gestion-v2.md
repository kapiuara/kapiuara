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
- S9 «si hay algo que oculte el panel en base a una pantalla, por ejemplo el acta tiene muchas cosas en pantalla, sería bueno que ahí el panel de navegación en un acta, sea de lo que sea, se pliegue automáticamente. Eso es posible? y que al salir se vuelva a desplegar»

## Tasks

| ID | Specs | Gap | Route | Status | Commit |
| --- | --- | --- | --- | --- | --- |
| T1 | S4 | KapiNavPanel: tapping the active link closes the phone drawer | inline | done | 9da90da7 |
| T2 | S5 | OverflowActions flattens a KapiMenuButton into menu items + dev warn | inline | done | 41d07d58 |
| T3 | S2, S3 | KapiFilterBar `layout="grid"` + phone one column + order | inline | done | 5feb3ffe |
| T4 | — | KapiTable phone cards: a link button is data, not an action | inline | done | 7c0d223b |
| T5 | — | KapiCard actions shrink and wrap | inline | done | 324f95f9 |
| T6 | S1 | Menu icon column (`iconGap`) + dev warn; rail «Más» icons | inline | done | cd17c574 |
| T7 | S6 | KapiPageHeader stuck on a phone is one row (sticky + back already existed) | inline | done | 3a3dabf1 |
| T8 | S7 | KapiAuthLayout on phone: wider form, large controls, 16px fields | inline | done | 1ee5700c |
| T9 | S8 | Theme default preference when nothing is stored | inline | done | a88e4c63 |
| T10 | S9 | `useKapiPanelCollapse`: a screen folds the nav panel while mounted | inline | done | ac8c192a |
| T11 | — | Release 2.29.0 commit | inline | done | see git log |

## Log

- L1 (2026-12-14) Request: the eight library gaps of the consolidated audit report (see Specs S1-S7), later S8 (theme default) added by the coordinator.
- L2 (2026-12-14) Coordinator added S8 (theme default) and S9 (panel fold per screen); gap 2 clarified as a safety net plus dev warning.
- L3 (2026-12-14) Browser check (demo build, chromium, 1280/390, light/dark): filter bar grid and row, page header stuck bar, auth layout. Screenshots in the scratchpad `kapi-gv2/`.
- L4 (2026-12-14) Gates: pnpm check green except the visual fingerprint before resealing; build, check:package (no ceiling raised), test:visual:update 501 passed; baselines moved only on the new demo cards (tabla-tools servidor p2-p4, header-colapsable p2-p3). A first run caught the stuck header bar hiding an avatar and squeezing a checkbox action; fixed in d9619077 and 1cd28fe0.
