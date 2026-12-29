# tanda-3

Objective: the remaining gaps reported by the consumer sessions plus the radial link map, as @kapiuara/ui 2.52.0.
Branch `feat/tanda-3`, delivery `single-pr`, runner `pnpm exec vitest run <files>` from `packages/ui` (never the full suite).

## Specs

- S1 `KapiWizard`: «form with Enter, loading on the final button, steps that change through logic, an h1 plus focus on step change».
- S2 `usePersistentState`: «expiry, a version fingerprint and shape validation».
- S3 Unsaved changes when closing a modal: «Aviso de cambios sin guardar al cerrar un modal».
- S4 `KapiBarChart` horizontal: «labels wrapping, value labels clipped, two values per bar, text from the app, an inline table». Also the last tick label of a horizontal chart overflows its box by half its width.
- S5 `KapiHeatmap`: «labels and a value per row».
- S6 Radial link map (new), from the wiki home request: «un mapa radial de enlaces ("ecosistema")… todos los sistemas alrededor de un centro, cada uno con su símbolo y color, y que al hacer clic se entre a su documentación». Data: «centro (nodo libre) e items { id, title, description?, icon (nodo), color, href o render para el Link del router }. Nada propio de la UCU ni de wikis adentro». «Reparto automático en dos lados según la cantidad; probarlo con 4 a 14 items y con números impares». «Es una lista de enlaces real (nav con nombre + ul/li/a). Las líneas y los anillos son decorativos (aria-hidden). Foco de teclado visible». «Al pasar el mouse o enfocar un item se resalta su línea y su anillo, y el resto se atenúa. Sin animación con prefers-reduced-motion». «Responde al ancho del CONTENEDOR, no de la pantalla… Por debajo de unos 860 px pasa a lista de dos columnas y después de una, sin líneas». «Tema oscuro: los colores de marca oscuros (#0B3D91, #6B4226) se pierden como línea; en la muestra los aclaro mezclándolos con blanco. Los símbolos van sobre una ficha blanca». «Los nombres largos ("Preinscripción", "Notificaciones") no se pueden cortar ni montar sobre el ícono».
- S7 Remote select with a saved value: «Buscador remoto con valor ya guardado que no está en la primera página».
- S8 Repeatable rows with totals: «filas repetibles con totales (imputaciones)».
- S9 `errorAnnounce` reaches the controls that wrap themselves in a `KapiField` (`KapiInput error=` and the rest, through `ownField.tsx`).

## Tasks

- [x] H1 S1 wizard — delegated (parallel)
- [x] H2 S2–S3 persistent state and unsaved guard — delegated (parallel)
- [x] H3 S4–S5 charts — delegated (parallel)
- [~] H4 S6 radial link map — dropped until a new request defines the shape (see L3)
- [x] H5 S7–S9 remote select, repeater, own-field announce — delegated (parallel)
- [x] H6 integration, demo, baselines, release 2.52.0 — inline

## Log

- L1 (2026-12-22, user): «hace todo vos dale con todo» / «menos lo de t oken». Specs quote session ucu-9f: encuesta-controles.md L6 items 7, 9, 10, 11; its review answers (encuesta-controles-2.md L3); and its message of 2026-12-22 asking for the radial map, with a working sample outside the repo used only as a shape reference.
- L2: route: five parallel writers with disjoint edit surfaces (Writer trigger a). After this batch: `@kapiuara/forms` 0.1.
- L3 (2026-12-22, ucu-9f): «Frená el pedido del mapa radial de sistemas: no lo empieces todavía… la portada de la wiki queda para más adelante, con otra forma». S6 is paused and out of 2.52; the writer was stopped before writing any file. A new request will come when the shape is defined.
- L4: RDD on the 2.51 candidate (d8cb8565): consent granted, START refused with `lens_context_budget_exceeded`; no authority created. Delivery under ordinary policy (CI check + visual).
- L5 (2026-12-22, closure): H1, H2, H3, H5 by four parallel writers; H6 inline. S6 stays paused. Decisions: S3 is a hook (`useDiscardGuard`), not a `dirty` prop on the modal: `KapiConfirm` imports `KapiModal`, so the prop would create an import cycle, and a prop could not intercept the app own «Cancelar». `usePersistentState` already stored an envelope; without `maxAge` the stored string is byte-identical. `KapiRepeater` `classNames` reaches the cell and total parts through context. Size ceilings raised with the measurement (`kapi.css` 59.254, `index.js` 10.070). Checks: focused vitest 5278 passed after the `Stored.t` fix, tsc/eslint/prettier clean, visual 550 passed (chart screens moved: tick labels inside the box; new route `inputs/filas-repetibles`), check:package green on 2.52.0. Follow-ups: line/pie/scatter summaries under `view="both"` still mention switching to the table; `selectedOption` turns on the option cache through the `creatable` flag of `useSelectSource`.
