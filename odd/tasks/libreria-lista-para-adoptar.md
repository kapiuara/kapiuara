# Dejar `@kapiuara/ui` lista para adoptar de verdad

Branch `feat/cerrar-huecos-api` (kapiuara), sobre una cadena de PRs ya mergeados (#164–#174). Release `ui-v0.15.0`. Runner: vitest + regresión visual en Docker.

## Specs

- S1 Coherencia interna de la API, por encima de la app: "no importa la app, no se usa, sólo es con demos. Quiero que la librería se vea bien sí o sí antes de que yo empiece a usarla de verdad. ¿Qué le falta?" y "más que la app enfocate en que la librería sea coherente entre sí". La app es una demo: no cuenta como consumidor.
- S2 Buenas prácticas y normalización: "analizá que deben quedar bien las cosas bien hechas así queda bien, buenas prácticas, normalización".
- S3 Comparar contra el estado del arte: "analizalo entre librerías similares, fijate si hay estándares o investigaciones que indiquen cosas que nos falten".
- S4 Props estándar y personalización: "¿las props y demás son estándar? ¿se entiende y es fácil de usar todos los componentes? ¿permitís style en línea personalizado o personalizaciones si se necesitara? ¿extra-props o algo así? analizalo bien, cosa de que se banque todo".
- S5 Hacer las mejoras en orden: "hacé las cosas en orden las mejoras".
- S6 Cerrar y publicar: "entonces hacelo completo, analizá qué falta, y hasta no publicar y dejar todo listo no termines, hacé todo completo".

## Tasks

- [x] T1 (S1 S2) Gate de convenciones de API sobre la referencia de props generada. inline. PR #166.
- [x] T2 (S2) Entradas que aceptaban de más y controles que no avisaban nada. inline. PR #167.
- [x] T3 (S2 S6) Release 0.14.0. inline. PR #168, tag `ui-v0.14.0`.
- [x] T4 (S1) Inventario de componentes en el README, con su gate. inline. PR #169.
- [x] T5 (S3 S4) `render` por slot, gate de dos criterios WCAG y techo de bytes sobre el tarball. inline. PR #172.
- [x] T6 (S3) `onClose` con la razón del cierre (lo que el campo ya resolvió: MUI, Fluent, Base UI). inline. PR #173.
- [x] T7 (S1 S4) Los cuatro huecos que quedaban: razón en los 12 overlays, `style` donde faltaba, `render` en `KapiIconButton`, contrato `data-*`. inline. Commits 475dece, dbabcd0, 63fdce0.
- [x] T8 (S1) Corrección de la revisión: `KapiCanvasForm` descartaba la razón. inline. Commit aff4423.
- [x] T9 (S1) Los tres avisos no bloqueantes: `KapiAccountMenu`, `KapiTour`, y una regla de gate que mira el cuerpo. inline. Commit 0b8d9f7.
- [x] T10 (S1 S2) El gate exige que `className` y `style` ESTÉN, no sólo que vayan juntos. inline. Commit 78c7794.
- [x] T11 (S1) Los avisos de la segunda revisión: `KapiContextMenu` reportaba un Tab como `escape`, y 7 de los 12 overlays no tenían ninguna aserción de razón. inline.
- [x] T12 (S6) Release 0.15.0: versión, CHANGELOG, tag y verificación en el registro. inline.

## Log

- L1 (2026-11-07) User: "no importa la app, no se usa, sólo es con demos. Quiero que la librería se vea bien sí o sí antes de que yo empiece a usarla de verdad. ¿Qué le falta?"
- L2 (2026-11-07) User: "más que la app enfocate en que la librería sea coherente entre sí". Corrección explícita: había estado poniendo "conseguir un consumidor real" como el hueco principal. Dejé de hacerlo.
- L3 (2026-11-07) Hallazgo que define el arco: TODOS los gates apuntan a `src`, nunca a `dist` — `vite.demo.config.ts` aliasea `@kapiuara/ui` a `./src/index.ts`. Por eso dos cosas que rompían la adopción pasaban en verde. Lo cierra `scripts/check-package.mjs`, que corre `publint --strict` + `attw` sobre el TARBALL. `attw` en modo `bundler` implica `allowSyntheticDefaultImports`, que es exactamente por qué verde-en-bundler tapaba rojo-en-node16.
- L4 (2026-11-07) Coherencia medida, no supuesta: 10 hipótesis de incoherencia, 10 disueltas. Los tamaños coinciden entre botón, input, inputbox, inputgroup y taginput (`sm`=32px, `md`=40px, `lg`=48px).
- L5 (2026-11-07) Disciplina del arco: cada gate y cada arreglo se verifica rompiéndolo y confirmando que su test se pone rojo. Un gate que no puede fallar es peor que no tener gate — y apareció de verdad: la regla de `onChange` nació muerta por un `\b` (`/\bEvent</` nunca matchea `ChangeEvent<…>`), y la cazaron dos lentes de la revisión.
- L6 (2026-11-07) La prueba de mutación destapó tests débiles tres veces por el mismo molde: dos botones X en ramas distintas con un solo test (KapiModal y KapiSplitModal), y el test del fallback de `render` mirando sólo la clase, que viaja igual con el bug puesto (KapiButton y KapiIconButton). El handler es lo que distingue.
- L7 (2026-11-07) Revisión del PR #174: un hallazgo CRÍTICO determinista. `KapiCanvasForm` recibía la razón y la tiraba. El gate no lo cazaba porque mira la FIRMA, no el cuerpo. Corregido en aff4423 y la revisión quedó aprobada con la autoridad quemada.
- L8 (2026-11-07) Tres avisos no bloqueantes de esa misma revisión, todos de la misma clase (el tipo promete una razón, el cuerpo pone otra), cerrados en 0b8d9f7. Una auditoría propia de los 12 overlays había encontrado el de `KapiAccountMenu` por separado, antes de leer los avisos.
- L9 (2026-11-07) Límite aceptado y escrito en el código: la regla nueva no caza un componente que emite varias razones y pone la equivocada en un camino. Eso lo cubre un test por camino, no un escáner. Medido: con el bug original puesto la regla sí lo caza; con `KapiAccountMenu` colapsado, no.
- L10 (2026-11-07) `pnpm check` verde en 4259 tests. CI verde en #174 (run 42430882668, `78c7794`).
- L11 (2026-11-07) Segunda revisión nativa sobre toda la rama (822 líneas, tier medium, lentes risk/readability/reliability): **aprobada sin bloqueos**, 15 avisos. Tres eran reales y se cerraron:
  - `KapiContextMenu` reportaba un **Tab** como `escape`. Lo marcaron las tres lentes en la misma línea. `MenuList` sólo pide cierre por Tab (`returnFocus: false` en `menuKeyboardLogic`); el Escape lo toma `useDismiss` por otro camino. Ahora dice `outside`.
  - **7 de los 12 overlays no tenían NINGUNA aserción sobre la razón** (medido: Offcanvas, Confirm, CommandPalette, ContextMenu, Popover, Wizard, Alert en 0). Por eso tres podían reportar la equivocada en verde. Los 12 tienen test por camino, y las 14 mutaciones nuevas las caza cada una su test.
  - La regla nueva del gate no tenía test puro propio; ahora cubre reenvío, alias, paso a un hijo, y que el destructuring NO cuente como reenvío.
- L12 (2026-11-07) Decisión de alcance: los avisos restantes son de estilo de comentario y no se tocaron. El de `KapiIconButton` (el fallback usa `aria-disabled` en vez del `disabled` nativo) se deja como está a propósito: `KapiButton` tiene la misma forma y su test la documenta; cambiar uno solo los haría divergir. Se cubrió el hueco real, que era que el camino apagado del fallback no tenía test.
- L13 (2026-11-07) `CLAUDE.md` decía que `@kapiuara/access` seguía `private: true`, y está publicado (`0.1.0`) desde que se preparó el paquete. Corregido: los tres paquetes están publicados.
