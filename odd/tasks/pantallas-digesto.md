# Las dos pantallas de Digesto en el demo

## Objetivo

Reproducir en el demo las dos pantallas de `digesto` —el buscador de normativa de la institución, hoy sobre
Mantine 9— compuestas enteramente con `@kapiuara/ui`. Es el caso real que motiva la migración, así
que sirve de prueba de que el design system la soporta.

## Problema

El demo tenía diez pantallas de ejemplo, y ninguna se parecía al sistema que de verdad hay que
migrar. Sin eso, «¿`@kapiuara/ui` soporta digesto?» se contesta leyendo código en vez de mirando.

## Por qué

Una pantalla de ejemplo es la única forma de descubrir qué falta **antes** de migrar. El tier de
radios de caja (`odd/tasks/radios-de-caja.md`) salió exactamente de este ejercicio: aplicar el tema
de digesto y mirar qué se rompía.

## Alcance autorizado

- `demo/views/screens/digesto/`: las dos vistas, el panel, los datos, la lógica pura, el CSS y los
  tests.
- Los dos enganches: `demo/views/screens/renderScreen.tsx` y `demo/catalog.tsx`.
- Las dos baselines nuevas.

Fuera de alcance: tocar `src/` (no hizo falta ningún componente ni token nuevo), y embeber un PDF
real.

## Decisiones

- **El PDF es una hoja simulada, no un PDF embebido.** `KapiFileViewer` existe y monta un PDF real
  en un `<object>`, pero el Chromium headless de la regresión visual no renderiza PDFs: la baseline
  terminaría fotografiando el aviso de «no se puede mostrar». El código dice en un comentario que
  una app real usa `KapiFileViewer` con la URL del PDF, para que nadie copie la hoja simulada.
- **El copy, las facetas y los datos salen del repo digesto**, no están inventados: las etiquetas
  literales, los textos de ayuda de cada estado de vigencia, y las normas del paquete canónico. Las
  otras siete son plausibles y reparten los tres tipos, los tres órganos y los seis estados, para
  que los contadores de las facetas —derivados de los datos, no escritos a mano— tengan sentido.
- **Los botones del visor van `aria-disabled`, no `disabled`.** `KapiPaginationFooter` ya había
  decidido lo contrario de lo obvio, y con razón: un botón que se deshabilita mientras lo tenés
  enfocado tira el foco al body. Una pantalla de ejemplo que contradice esa decisión enseña el
  patrón equivocado.

## Criterios de aceptación

1. Las dos pantallas se alcanzan **navegando**, no sólo escribiendo el hash (lo prueba
   `demo/screenReachability.test.tsx`, que las toma solas del catálogo).
2. El flujo real anda clic a clic: buscar, filtrar, «Más filtros», entrar a una norma, pasar de
   página, hacer zoom, citar.
3. Cero tokens nuevos y cero valores de color hardcodeados.
4. El gate de contraste pasa en las dos pantallas, en los dos temas.
5. `pnpm check` verde y la regresión visual con sus dos baselines nuevas.

## Tareas

- [x] T1 — Mapear digesto real: estructura, copy literal, facetas, metadatos y datos.
- [x] T2 — Datos y lógica pura (`mock.ts`, `digestoLogic.ts`) con sus tests.
- [x] T3 — Pantalla del buscador.
- [x] T4 — Pantalla del visor.
- [x] T5 — Enganche al catálogo y al `renderScreen`.
- [x] T6 — Tests DOM de las dos pantallas, con `axe`.
- [x] T7 — Verificación en Chromium, gate completo y baselines.
- [x] T8 — Pantalla de portada: buscador solo, ejemplos de búsqueda, chips de tipo y últimas
      publicadas, con su baseline.

## Ruta y delegación

T1: **delegado** a un explorador de sólo lectura sobre el repo `digesto` (mapping trigger: muchos
archivos). T2–T6: **delegado** a un writer (writer trigger). T7 y la decisión del `aria-disabled`:
del coordinador.

## Evidencia

- T1: el mapeo trajo el copy literal de las dos pantallas, los seis estados de vigencia con su
  texto de ayuda, las etiquetas de metadatos y relaciones, y las normas del paquete canónico.
- T2–T6: `ce7ce9e` (buscador) y `0fcd1a0` (visor). **68 tests nuevos**: 45 de lógica pura y 23 que
  recorren las dos pantallas clic a clic.
- T7 — `aria-disabled` (`f0df1ba`): los tests ahora prueban lo que cambió —que el click llegue y no
  haga nada, y que el botón siga enfocable—, no sólo que el atributo esté.
- T7 — `CI=true pnpm check` verde: tokens 3/25, access 5/40, ui **245/2660** (venía de 243/2590).
- T7 — `test:visual`: **225 verdes y sólo las dos rutas nuevas en rojo** por no tener baseline.
  Generadas dentro de la imagen fijada → **227 verdes**. Ninguna captura existente se movió.
- T7 — el **gate de contraste** (axe en Chromium real) pasa en las dos pantallas, en los dos temas.
- T7 — CI en verde en las tres ramas de la cadena, `check` y `visual`.
- T8 — portada (`99583fe`): `ultimasPublicadas`, `ejemplosDeBusqueda`, `paramBusqueda` y
  `busquedaDeParam` en `digestoLogic.ts`, con sus tests; la ruta `#/pantallas/digesto-inicio`.
- T8 — **bug encontrado mirando la captura, no el código**: la cita pisaba el título. El track
  estaba fijado en `150px` y el `<code>` va en `nowrap`, así que la cita más larga (173px medidos
  con `scrollWidth`) pintaba 23px fuera de su caja y entraba 7px dentro del título. Con
  `max-content` la caja pasa a 173,1px ≥ 173px de texto y el hueco de 16px vuelve a existir.
  Arreglado en `b641d64`, que además le da aire arriba a la portada.
- T8 — `CI=true pnpm --filter @kapiuara/ui check` verde en esta rama sola: **245 archivos / 2676
  tests**.
- T8 — `test:visual`: **229 verdes y una sola roja**, la portada por no tener baseline. Ninguna
  existente se movió. Generada dentro de la imagen fijada (`930×800`, o sea que la lista de
  últimas publicadas entra en la captura) → **230 verdes**, `cfb0fd2`.

## Estrategia de entrega

`ask-on-risk`, cadena `stacked-to-main`. **3571 líneas autoradas**, muy por encima de las ~400.
Pasada de corte: buscador / visor da **2467 / 589**, porque los datos y la lógica son compartidos y
el buscador no funciona sin ellos. No hay corte cohesivo que entre en presupuesto, así que va
entero con `size:exception` declarado. El hook `useWheelZoom`, que sí era separable porque es la
única superficie pública del lote, salió a su propia rama (`feat/hook-zoom-rueda`, apilada encima).
