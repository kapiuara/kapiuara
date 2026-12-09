Objective: close the eight open library items listed on 2026-12-08, release them and adopt them in the apps.
Branch: `feat/backlog-diciembre` (from main `becea330`, ui 2.3.2). Delivery: work-unit commits, one release at the end (2.4.0), fast-forward to main.
Test runner: vitest (focused files only, never the full suite) + `sh visual/run.sh` once at the end + `check:package`.

## Specs

The user approved the whole list with: «hace todo compleot en orden la pc se apaga ahroa a las 3 am asi que segui con todo».
The list (assistant's wording, approved as is):

- **S1** «Poner al día `docs/pendientes.md`, que quedó viejo: todavía dice que las apps están en la 0.43 y la 0.50.»
- **S2** «Tabla que se apila en el celular, con cada fila como tarjeta. Es lo que más se nota en pantallas como «Personas» de ucugestion-v2.»
- **S3** «Las variables y opciones que las apps todavía escriben a mano: tono y borde en `KapiCard`, nivel del título en `KapiCard` y `KapiAlert`, `KapiStat` como link y una variante pill de `KapiNav`.»
- **S4** «`KapiPerson` con iniciales propias. Hoy las arma solo a partir del nombre.»
- **S5** «Altura táctil mínima en celulares angostos. Hoy solo se aplica con pantalla táctil, así que en algunos casos un botón chico queda difícil de tocar.»
- **S6** «Las sombras no siguen el color de la app. Está documentado como una contradicción con la regla de diseño, y hay una solución recomendada: derivarlas del color del texto.» (see `docs/pendientes.md` §7)
- **S7** «Las tipografías fallan sin aviso: si una app no carga su fuente, el navegador usa la del sistema y nadie se entera. Un chequeo en desarrollo lo resolvería.»
- **S8** «El panel lateral no deja a la app controlar sus botones: el de plegar se dibuja siempre y no hay forma de apagarlo.»

- **S9** (added 2026-12-08 22:31 under «hace todo compleot»): the items of `docs/pendientes.md` §9 still open after T5 — `KapiPinInput` alignment, `KapiAuthLayout` card title/subtitle, a password requirements checklist, `KapiAppFrame` `scrollbar-gutter`, and the `cssOrder.test.ts` gap (two modifiers of the same block).

Every unit: first verify the item is still open in the current code (the backlog doc predates 2.x); if it is already done, record the evidence and do nothing.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S2 | delegated (parallel writer, data/) | done: already existed (`mobileCards`), adoption in T7 | report 2026-12-08 |
| T2 | S3, S4 | delegated (parallel writer) | done (titleAs/Stat link/Nav pills already existed) | f1fec3be |
| T3 | S5, S6 | delegated (parallel writer) | done | fe1a4f81 |
| T4 | S7, S8 | delegated (parallel writer) | done | e50cdf1b |
| T5 | S1 | delegated (docs writer) | done | df4f2fff |
| T8 | S9 | delegated parallel: PinInput align + AuthLayout card title | done | 83989b54 |
| T9 | S9 | delegated parallel: password requirements checklist | done | 8226d9cf |
| T10 | S9 | delegated parallel: AppFrame scrollbar-gutter + cssOrder gate | done (KapiButton --full vs iconbtn xs/xl left in PENDING) | 8606e21f |
| T6 | all | inline: CHANGELOG, publicApi, visual, check:package, release 2.4.0 | done: ui 2.4.0 + tokens 1.6.0 on npm, tags at 2ce48f12 | 2ce48f12 |
| T7 | all | apps adopt 2.4.0 (portal, digesto, wiki via MR; ucugestion-v2 local) | done: MRs !106 !29 !40 merged; v2 ce451e2 | see L4 |

## Log

- **L1** (2026-12-08 22:22) User: «hace todo compleot en orden la pc se apaga ahroa a las 3 am asi que segui con todo». PC shuts down at 03:00; work is committed per unit so a cut loses nothing.
- **L2** Route: four parallel writers (writer trigger (a): independent units with disjoint edit surfaces, each heavier than starting a subagent). Parent owns git, CHANGELOG, `publicApi.test.ts`, visual baselines and the release.
- **L3** (22:31) T1-T5 closed. T5 found five §9 items still open; added as S9/T8-T10 under the user's «todo completo», to ship in the same 2.4.0.
- **L4** (23:25) Visual resealed (498 passed; diffs measured: demo cards moved content, props count 196, campo-error clip no longer cut at viewport edge). Pre-existing gate debt fixed on the way: README inventory missing 16 components, migrate map without 5xl. Review: assess medium, review_due=false (under_budget). Follow-ups: KapiButton iconOnly+fullWidth xs/xl width tie (cssOrder PENDING); v2 Personas `fill` table leaves a short card area under the filters on phones; dist/index.js 8962/9000 gzip near ceiling.
