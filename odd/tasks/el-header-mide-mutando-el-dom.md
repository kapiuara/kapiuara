# El header mide mutando el DOM, y el consumidor lo ve

**Estado:** cerrado el 2026-12-29. (1) arreglado; (2) se acepta: medir sigue escribiendo clases, pero sólo
en un cambio real (montaje, ancho, contenido, fuentes, densidad) y sin lazo, medido abajo. Rediseñar el
cálculo del alto colapsado arriesga la animación y el largo del documento sin que nadie vea una mejora. Se
reabre si un consumidor reporta un síntoma.

## El defecto, probado en jsdom (sin navegador)

Un `KapiPageHeader sticky` con `actions` escrito inline, dentro de un padre que renderiza una
vez, emite **4 mutaciones de atributo `class`** sobre el propio header. Medido con un
`MutationObserver` igual al que tenía un consumidor real
(`subtree: true, attributes: true, attributeFilter: ["class"]`).

Son las clases de medición y de colapso que `measureHeights` (`KapiPageHeader.tsx:190`) pone y
saca para medir los dos altos.

## El lazo completo

1. `measureHeights` agrega y saca clases en el header. **Es parte de cómo mide.**
2. Un `MutationObserver` del consumidor sobre ese subárbol las ve y hace `setState`.
3. El padre renderiza y baja props nuevas.
4. `actions`, `meta`, `subtitle`, `leading` y `chip` son `ReactNode`, y `breadcrumbs` un array:
   escritos inline son **objetos nuevos en cada render**. Son las dependencias del efecto de
   medición (`:345`), así que el efecto vuelve a correr → **paso 1**.

Lo único que hoy lo frena es el corte de React cuando el estado nuevo es igual al viejo, que
**no está garantizado**. Un lazo que no gira porque casualmente coincide un string es un lazo
abierto que todavía no se notó: por eso se veía «a veces» y en el umbral de colapso.

## Las dos cosas que están mal, las dos de la librería

1. **El efecto depende de la identidad de un `ReactNode`.** Cambia en cada render y el consumidor
   no tiene forma razonable de evitarlo: pedirle que memorice cada `actions` de cada pantalla no
   es una solución.
2. **Medir muta el DOM observable.** Toquetear clases para medir convierte una lectura en una
   escritura, y cualquiera que observe ese subárbol —un consumidor, una extensión, otro
   componente— se entera de un cambio que para el usuario nunca existió.

El (2) es el de fondo: aunque el efecto corriera poco, seguiría emitiendo mutaciones falsas.

## Lo que YA está bien y no hay que volver a proponer

- **No hay umbral de scroll:** el colapso sale de un `IntersectionObserver` sobre un centinela.
  Proponer histéresis no aplica, no hay dónde ponerla.
- **El salto de alto ya está resuelto:** `pageHeaderLogic.ts` mantiene
  `height + reserve === expanded` en los dos estados, animando ambos con la misma curva, para
  que el largo del documento no cambie nunca.
- `remeasure` se saltea durante una animación; el `ResizeObserver` filtra a cambios de **ancho**
  de border-box, porque el `padding` transiciona; y se vuelve a medir con `fonts.ready`, porque
  la primera medición cae con la tipografía de respaldo (medido: 6px).

Tres hipótesis previas murieron contra esta lista. Leerla primero ahorra el viaje.

## Tareas

- [x] T1 — El test de regresión. `KapiPageHeader.measureMutations.test.tsx` (jsdom). Evidencia:
      antes **4** mutaciones de `class` por render del padre (con atributos sin filtro: 4 `class` +
      2 `style` por click), después **0**; cubre `childList`/texto/atributos sin filtro y que un
      cambio real de contenido SIGUE midiendo.
- [x] T2 — El efecto de medición depende sólo de `[collapseOnScroll, responsive]`; el contenido lo
      vigila un efecto sin deps que LEE `header.innerHTML` y mide sólo si cambió. Evidencia: los 10
      archivos de `KapiPageHeader*` en verde (50 tests).
- [~] T3 — Medir sigue mutando en cambios reales (montaje, ancho, contenido, fuentes). Análisis:
      clon (insertar un nodo es mutación para quien observe un ancestro; hay que reproducir la
      container query) y derivación (copia en JS lo que decide el CSS) descartados; hace falta
      rediseñar el cálculo del alto colapsado. Criterio logrado: un render sin cambios reales no
      produce mutaciones. Detalle en el CHANGELOG 2.38.0.
- [x] T4 — Verificación: `pnpm check` (ver reporte), capturas y repro en el demo NO corridos
      (sin Chromium en esta sesión; no se tocó CSS).

## Filo aparte, confirmado y sin arreglar

`contentId` va a `.kapi-frame__content`, que tiene `overflow-y: auto` con `layout="flow"` (el
default) pero **`overflow-y: visible` con `layout="fixed"`**. Pasarle ese elemento como
`scrollRoot` en `fixed` da un root que no scrollea y **no produce ningún error**: el observer
acepta cualquier elemento y calcula mal, en silencio. No es lo que le pasaba al consumidor que
reportó, pero la combinación que la librería ofrece falla callada.

## Evidencia de T4 (medida por el dueño, en Chromium)

El riesgo que quedaba era que el arreglo creara un lazo nuevo en el caso de las acciones que
pasan al ⋯: el remedido muta clases, eso cambia el layout, y el observer de acciones podía
volver a disparar. Medido en `estructura/header-colapsable` a 1280x800, contando mutaciones de
atributo y de hijos sobre el contenedor del header:

| | atributos | hijos |
| --- | --- | --- |
| 3 s en reposo, sin tocar nada | **0** | **0** |
| barrido de ancho 1280→780→1280, cruzando el punto del ⋯ | 276 | 6 |
| 4 s en reposo DESPUÉS del barrido | **sigue en 276** | **sigue en 6** |

Las dos primeras filas son lo esperado: en reposo no pasa nada, y un cambio de ancho es un cambio
real que obliga a remedir. **La tercera es la que prueba que no hay lazo**: terminado el barrido,
los contadores se detienen. Si oscilara, seguirían subiendo solos.
